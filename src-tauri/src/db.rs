use crate::models::{
    AppSettings, DatabaseInfo, Employee, Punch, PunchFilter, PunchLog, UpdateSettingsInput,
};
use chrono::{Local, TimeZone, Timelike};
use encoding_rs::SHIFT_JIS;
use rusqlite::{params, Connection, OptionalExtension, Row};
use std::collections::HashMap;
use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

const SCHEMA_SQL: &str = include_str!("../../src/db/schema.sql");

pub fn database_path(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|error| format!("アプリデータディレクトリを取得できません: {error}"))?;
    Ok(dir.join("attendance.db"))
}

pub fn init_database(app: &AppHandle) -> Result<(), String> {
    let path = database_path(app)?;
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)
            .map_err(|error| format!("DBディレクトリを作成できません: {error}"))?;
    }

    let conn = open_connection(app)?;
    conn.execute_batch(SCHEMA_SQL)
        .map_err(|error| format!("DB初期化SQLに失敗しました: {error}"))?;
    seed_default_settings(&conn)?;
    Ok(())
}

pub fn open_connection(app: &AppHandle) -> Result<Connection, String> {
    let path = database_path(app)?;
    let conn = Connection::open(path).map_err(|error| format!("DBを開けません: {error}"))?;
    conn.pragma_update(None, "foreign_keys", "ON")
        .map_err(|error| format!("外部キー制約を有効化できません: {error}"))?;
    Ok(conn)
}

fn seed_default_settings(conn: &Connection) -> Result<(), String> {
    let now = now_ms();
    let defaults = [
        ("company_name", "QR打刻Box"),
        ("day_boundary_hour", "5"),
        ("duplicate_window_sec", "10"),
        ("default_export_encoding", "utf-8-sig"),
        ("last_selected_type", "clock_in"),
        ("keep_last_selected_type", "true"),
        ("admin_pin", "1234"),
    ];

    for (key, value) in defaults {
        conn.execute(
            "INSERT OR IGNORE INTO settings (key, value, updated_at_ms) VALUES (?1, ?2, ?3)",
            params![key, value, now],
        )
        .map_err(|error| format!("初期設定の保存に失敗しました: {error}"))?;
    }

    Ok(())
}

pub fn fetch_settings(conn: &Connection) -> Result<AppSettings, String> {
    let map = fetch_settings_map(conn)?;

    Ok(AppSettings {
        company_name: setting_string(&map, "company_name", "QR打刻Box"),
        day_boundary_hour: setting_i64(&map, "day_boundary_hour", 5),
        duplicate_window_sec: setting_i64(&map, "duplicate_window_sec", 10),
        default_export_encoding: setting_string(&map, "default_export_encoding", "utf-8-sig"),
        last_selected_type: setting_string(&map, "last_selected_type", "clock_in"),
        keep_last_selected_type: setting_bool(&map, "keep_last_selected_type", true),
        admin_pin: setting_string(&map, "admin_pin", "1234"),
    })
}

pub fn save_settings(
    conn: &Connection,
    input: &UpdateSettingsInput,
) -> Result<AppSettings, String> {
    validate_settings(input)?;
    let now = now_ms();
    let values = [
        ("company_name", input.company_name.trim().to_string()),
        ("day_boundary_hour", input.day_boundary_hour.to_string()),
        (
            "duplicate_window_sec",
            input.duplicate_window_sec.to_string(),
        ),
        (
            "default_export_encoding",
            input.default_export_encoding.trim().to_string(),
        ),
        ("last_selected_type", input.last_selected_type.to_string()),
        (
            "keep_last_selected_type",
            bool_to_setting(input.keep_last_selected_type),
        ),
        ("admin_pin", input.admin_pin.trim().to_string()),
    ];

    for (key, value) in values {
        upsert_setting(conn, key, &value, now)?;
    }

    fetch_settings(conn)
}

pub fn save_last_selected_type(conn: &Connection, punch_type: &str) -> Result<AppSettings, String> {
    validate_punch_type(punch_type)?;
    upsert_setting(conn, "last_selected_type", punch_type, now_ms())?;
    fetch_settings(conn)
}

pub fn list_employees(conn: &Connection, include_inactive: bool) -> Result<Vec<Employee>, String> {
    let sql = if include_inactive {
        "SELECT id, name, employee_code, qr_token, is_active, created_at_ms, updated_at_ms
         FROM employees
         ORDER BY is_active DESC, employee_code IS NULL ASC, employee_code ASC, name ASC, id ASC"
    } else {
        "SELECT id, name, employee_code, qr_token, is_active, created_at_ms, updated_at_ms
         FROM employees
         WHERE is_active = 1
         ORDER BY employee_code IS NULL ASC, employee_code ASC, name ASC, id ASC"
    };

    let mut stmt = conn
        .prepare(sql)
        .map_err(|error| format!("従業員一覧の準備に失敗しました: {error}"))?;
    let rows = stmt
        .query_map([], employee_from_row)
        .map_err(|error| format!("従業員一覧の取得に失敗しました: {error}"))?;

    rows.collect::<Result<Vec<_>, _>>()
        .map_err(|error| format!("従業員一覧の読み込みに失敗しました: {error}"))
}

pub fn create_employee(
    conn: &Connection,
    name: &str,
    employee_code: Option<String>,
) -> Result<Employee, String> {
    let name = normalize_required(name, "従業員名")?;
    validate_qr_payload_part(&name, "従業員名")?;
    let employee_code = normalize_employee_code(employee_code)?;
    ensure_employee_code_available(conn, &employee_code, None)?;
    let now = now_ms();
    let qr_token = build_employee_qr_payload(&employee_code, &name);
    ensure_qr_payload_available(conn, &qr_token, None)?;

    conn.execute(
        "INSERT INTO employees (name, employee_code, qr_token, is_active, created_at_ms, updated_at_ms)
         VALUES (?1, ?2, ?3, 1, ?4, ?4)",
        params![name, employee_code, qr_token, now],
    )
    .map_err(|error| format!("従業員登録に失敗しました: {error}"))?;

    find_employee_by_id(conn, conn.last_insert_rowid())
}

pub fn update_employee(
    conn: &Connection,
    id: i64,
    name: &str,
    employee_code: Option<String>,
    is_active: bool,
) -> Result<Employee, String> {
    ensure_employee_exists(conn, id)?;
    let name = normalize_required(name, "従業員名")?;
    validate_qr_payload_part(&name, "従業員名")?;
    let employee_code = normalize_employee_code(employee_code)?;
    ensure_employee_code_available(conn, &employee_code, Some(id))?;
    let qr_token = build_employee_qr_payload(&employee_code, &name);
    ensure_qr_payload_available(conn, &qr_token, Some(id))?;
    let now = now_ms();

    conn.execute(
        "UPDATE employees
         SET name = ?1, employee_code = ?2, qr_token = ?3, is_active = ?4, updated_at_ms = ?5
         WHERE id = ?6",
        params![
            name,
            employee_code,
            qr_token,
            bool_to_i64(is_active),
            now,
            id
        ],
    )
    .map_err(|error| format!("従業員更新に失敗しました: {error}"))?;

    find_employee_by_id(conn, id)
}

pub fn set_employee_active(
    conn: &Connection,
    id: i64,
    is_active: bool,
) -> Result<Employee, String> {
    ensure_employee_exists(conn, id)?;
    conn.execute(
        "UPDATE employees SET is_active = ?1, updated_at_ms = ?2 WHERE id = ?3",
        params![bool_to_i64(is_active), now_ms(), id],
    )
    .map_err(|error| format!("従業員の有効状態更新に失敗しました: {error}"))?;
    find_employee_by_id(conn, id)
}

pub fn regenerate_employee_qr(conn: &Connection, id: i64) -> Result<Employee, String> {
    let employee = find_employee_by_id(conn, id)?;
    let employee_code = employee
        .employee_code
        .as_deref()
        .ok_or_else(|| "従業員番号が未登録のためQR内容を更新できません".to_string())?;
    let qr_token = build_employee_qr_payload(employee_code, &employee.name);
    ensure_qr_payload_available(conn, &qr_token, Some(id))?;
    conn.execute(
        "UPDATE employees SET qr_token = ?1, updated_at_ms = ?2 WHERE id = ?3",
        params![qr_token, now_ms(), id],
    )
    .map_err(|error| format!("QR内容更新に失敗しました: {error}"))?;
    find_employee_by_id(conn, id)
}

pub fn find_employee_by_qr_token(
    conn: &Connection,
    qr_token: &str,
) -> Result<Option<Employee>, String> {
    let scanned = normalize_scanned_qr_value(qr_token);
    let exact = conn
        .query_row(
            "SELECT id, name, employee_code, qr_token, is_active, created_at_ms, updated_at_ms
         FROM employees
         WHERE qr_token = ?1",
            params![scanned.as_str()],
            employee_from_row,
        )
        .optional()
        .map_err(|error| format!("従業員検索に失敗しました: {error}"))?;

    if exact.is_some() {
        return Ok(exact);
    }

    let Some(payload) = parse_employee_qr_payload(&scanned) else {
        return Ok(None);
    };

    conn.query_row(
        "SELECT id, name, employee_code, qr_token, is_active, created_at_ms, updated_at_ms
         FROM employees
         WHERE employee_code = ?1 AND name = ?2",
        params![payload.employee_code, payload.name],
        employee_from_row,
    )
    .optional()
    .map_err(|error| format!("QR内容による従業員検索に失敗しました: {error}"))
}

pub fn find_latest_punch_by_employee_id(
    conn: &Connection,
    employee_id: i64,
) -> Result<Option<Punch>, String> {
    conn.query_row(
        "SELECT id, employee_id, type, punched_at_ms, work_date, created_at_ms, updated_at_ms
         FROM punches
         WHERE employee_id = ?1
         ORDER BY punched_at_ms DESC
         LIMIT 1",
        params![employee_id],
        punch_from_row,
    )
    .optional()
    .map_err(|error| format!("最新打刻の取得に失敗しました: {error}"))
}

pub fn update_punch(
    conn: &Connection,
    id: i64,
    punch_type: &str,
    punched_at_ms: i64,
    work_date: &str,
) -> Result<Punch, String> {
    validate_punch_type(punch_type)?;
    conn.execute(
        "UPDATE punches
         SET type = ?1, punched_at_ms = ?2, work_date = ?3, updated_at_ms = ?4
         WHERE id = ?5",
        params![punch_type, punched_at_ms, work_date, now_ms(), id],
    )
    .map_err(|error| format!("打刻更新に失敗しました: {error}"))?;
    find_punch_by_id(conn, id)
}

pub fn create_punch(
    conn: &Connection,
    employee_id: i64,
    punch_type: &str,
    punched_at_ms: i64,
    work_date: &str,
) -> Result<Punch, String> {
    validate_punch_type(punch_type)?;
    let now = now_ms();
    conn.execute(
        "INSERT INTO punches (employee_id, type, punched_at_ms, work_date, created_at_ms, updated_at_ms)
         VALUES (?1, ?2, ?3, ?4, ?5, ?5)",
        params![employee_id, punch_type, punched_at_ms, work_date, now],
    )
    .map_err(|error| format!("打刻保存に失敗しました: {error}"))?;
    find_punch_by_id(conn, conn.last_insert_rowid())
}

pub fn list_punch_logs(conn: &Connection, filter: &PunchFilter) -> Result<Vec<PunchLog>, String> {
    validate_date(&filter.start_date, "開始日")?;
    validate_date(&filter.end_date, "終了日")?;
    if filter.start_date > filter.end_date {
        return Err("開始日は終了日以前にしてください".to_string());
    }
    if let Some(punch_type) = filter.punch_type.as_deref() {
        if !punch_type.trim().is_empty() {
            validate_punch_type(punch_type)?;
        }
    }

    let employee_clause = if filter.employee_id.is_some() {
        " AND punches.employee_id = ?3"
    } else {
        ""
    };
    let type_param_index = if filter.employee_id.is_some() {
        "?4"
    } else {
        "?3"
    };
    let type_clause = if filter
        .punch_type
        .as_deref()
        .map(|value| !value.trim().is_empty())
        .unwrap_or(false)
    {
        format!(" AND punches.type = {type_param_index}")
    } else {
        String::new()
    };
    let sql = format!(
        "SELECT
            punches.id,
            punches.employee_id,
            employees.employee_code,
            employees.name,
            punches.type,
            punches.punched_at_ms,
            punches.work_date,
            punches.created_at_ms,
            punches.updated_at_ms
         FROM punches
         JOIN employees ON employees.id = punches.employee_id
         WHERE punches.work_date BETWEEN ?1 AND ?2{employee_clause}{type_clause}
         ORDER BY punches.work_date ASC, employees.id ASC, punches.punched_at_ms ASC"
    );

    let mut stmt = conn
        .prepare(&sql)
        .map_err(|error| format!("打刻履歴の準備に失敗しました: {error}"))?;

    let map_row = |row: &Row<'_>| -> rusqlite::Result<PunchLog> {
        let punch_type: String = row.get(4)?;
        let punched_at_ms: i64 = row.get(5)?;
        Ok(PunchLog {
            id: row.get(0)?,
            employee_id: row.get(1)?,
            employee_code: row.get(2)?,
            employee_name: row.get(3)?,
            punch_type_label: punch_type_label(&punch_type).to_string(),
            punch_type,
            punched_at_ms,
            punched_at_text: format_local_datetime(punched_at_ms),
            work_date: row.get(6)?,
            created_at_ms: row.get(7)?,
            updated_at_ms: row.get(8)?,
        })
    };

    let rows = match (filter.employee_id, filter.punch_type.as_deref()) {
        (Some(employee_id), Some(punch_type)) if !punch_type.trim().is_empty() => stmt
            .query_map(
                params![filter.start_date, filter.end_date, employee_id, punch_type],
                map_row,
            )
            .map_err(|error| format!("打刻履歴の取得に失敗しました: {error}"))?
            .collect::<Result<Vec<_>, _>>(),
        (Some(employee_id), _) => stmt
            .query_map(
                params![filter.start_date, filter.end_date, employee_id],
                map_row,
            )
            .map_err(|error| format!("打刻履歴の取得に失敗しました: {error}"))?
            .collect::<Result<Vec<_>, _>>(),
        (None, Some(punch_type)) if !punch_type.trim().is_empty() => stmt
            .query_map(
                params![filter.start_date, filter.end_date, punch_type],
                map_row,
            )
            .map_err(|error| format!("打刻履歴の取得に失敗しました: {error}"))?
            .collect::<Result<Vec<_>, _>>(),
        _ => stmt
            .query_map(params![filter.start_date, filter.end_date], map_row)
            .map_err(|error| format!("打刻履歴の取得に失敗しました: {error}"))?
            .collect::<Result<Vec<_>, _>>(),
    };

    rows.map_err(|error| format!("打刻履歴の読み込みに失敗しました: {error}"))
}

pub fn database_info(app: &AppHandle, conn: &Connection) -> Result<DatabaseInfo, String> {
    let path = database_path(app)?;
    let employee_count = count_rows(conn, "SELECT COUNT(*) FROM employees")?;
    let active_employee_count =
        count_rows(conn, "SELECT COUNT(*) FROM employees WHERE is_active = 1")?;
    let punch_count = count_rows(conn, "SELECT COUNT(*) FROM punches")?;

    Ok(DatabaseInfo {
        path: path.to_string_lossy().to_string(),
        employee_count,
        active_employee_count,
        punch_count,
    })
}

pub fn now_ms() -> i64 {
    Local::now().timestamp_millis()
}

pub fn calculate_work_date(now_ms: i64, boundary_hour: i64) -> String {
    let dt = Local
        .timestamp_millis_opt(now_ms)
        .single()
        .unwrap_or_else(Local::now);
    let mut date = dt.date_naive();

    if dt.hour() < boundary_hour.clamp(0, 23) as u32 {
        if let Some(previous) = date.pred_opt() {
            date = previous;
        }
    }

    date.format("%Y-%m-%d").to_string()
}

pub fn punch_type_label(punch_type: &str) -> &'static str {
    match punch_type {
        "clock_in" => "出勤",
        "clock_out" => "退勤",
        "break_start" => "休憩開始",
        "break_end" => "休憩終了",
        _ => "不明",
    }
}

pub fn validate_punch_type(punch_type: &str) -> Result<(), String> {
    match punch_type {
        "clock_in" | "clock_out" | "break_start" | "break_end" => Ok(()),
        _ => Err("打刻種別が不正です".to_string()),
    }
}

pub fn format_local_datetime(ms: i64) -> String {
    Local
        .timestamp_millis_opt(ms)
        .single()
        .unwrap_or_else(Local::now)
        .format("%Y-%m-%d %H:%M:%S")
        .to_string()
}

fn find_employee_by_id(conn: &Connection, id: i64) -> Result<Employee, String> {
    conn.query_row(
        "SELECT id, name, employee_code, qr_token, is_active, created_at_ms, updated_at_ms
         FROM employees
         WHERE id = ?1",
        params![id],
        employee_from_row,
    )
    .map_err(|error| format!("従業員取得に失敗しました: {error}"))
}

fn ensure_employee_exists(conn: &Connection, id: i64) -> Result<(), String> {
    let exists: Option<i64> = conn
        .query_row(
            "SELECT id FROM employees WHERE id = ?1",
            params![id],
            |row| row.get(0),
        )
        .optional()
        .map_err(|error| format!("従業員確認に失敗しました: {error}"))?;

    if exists.is_some() {
        Ok(())
    } else {
        Err("指定された従業員が存在しません".to_string())
    }
}

fn find_punch_by_id(conn: &Connection, id: i64) -> Result<Punch, String> {
    conn.query_row(
        "SELECT id, employee_id, type, punched_at_ms, work_date, created_at_ms, updated_at_ms
         FROM punches
         WHERE id = ?1",
        params![id],
        punch_from_row,
    )
    .map_err(|error| format!("打刻取得に失敗しました: {error}"))
}

fn employee_from_row(row: &Row<'_>) -> rusqlite::Result<Employee> {
    let name: String = row.get(1)?;
    let employee_code: Option<String> = row.get(2)?;
    let stored_qr_token: String = row.get(3)?;
    let qr_token = employee_code
        .as_deref()
        .map(|code| build_employee_qr_payload(code, &name))
        .unwrap_or(stored_qr_token);

    Ok(Employee {
        id: row.get(0)?,
        name,
        employee_code,
        qr_token,
        is_active: row.get::<_, i64>(4)? == 1,
        created_at_ms: row.get(5)?,
        updated_at_ms: row.get(6)?,
    })
}

fn punch_from_row(row: &Row<'_>) -> rusqlite::Result<Punch> {
    Ok(Punch {
        id: row.get(0)?,
        employee_id: row.get(1)?,
        punch_type: row.get(2)?,
        punched_at_ms: row.get(3)?,
        work_date: row.get(4)?,
        created_at_ms: row.get(5)?,
        updated_at_ms: row.get(6)?,
    })
}

fn fetch_settings_map(conn: &Connection) -> Result<HashMap<String, String>, String> {
    let mut stmt = conn
        .prepare("SELECT key, value FROM settings")
        .map_err(|error| format!("設定取得の準備に失敗しました: {error}"))?;
    let rows = stmt
        .query_map([], |row| {
            Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?))
        })
        .map_err(|error| format!("設定取得に失敗しました: {error}"))?;

    rows.collect::<Result<HashMap<_, _>, _>>()
        .map_err(|error| format!("設定読み込みに失敗しました: {error}"))
}

fn setting_string(map: &HashMap<String, String>, key: &str, fallback: &str) -> String {
    map.get(key)
        .filter(|value| !value.trim().is_empty())
        .cloned()
        .unwrap_or_else(|| fallback.to_string())
}

fn setting_i64(map: &HashMap<String, String>, key: &str, fallback: i64) -> i64 {
    map.get(key)
        .and_then(|value| value.parse::<i64>().ok())
        .unwrap_or(fallback)
}

fn setting_bool(map: &HashMap<String, String>, key: &str, fallback: bool) -> bool {
    map.get(key)
        .map(|value| matches!(value.as_str(), "true" | "1" | "yes"))
        .unwrap_or(fallback)
}

fn upsert_setting(conn: &Connection, key: &str, value: &str, now: i64) -> Result<(), String> {
    conn.execute(
        "INSERT INTO settings (key, value, updated_at_ms)
         VALUES (?1, ?2, ?3)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at_ms = excluded.updated_at_ms",
        params![key, value, now],
    )
    .map_err(|error| format!("設定保存に失敗しました: {error}"))?;
    Ok(())
}

fn validate_settings(input: &UpdateSettingsInput) -> Result<(), String> {
    normalize_required(&input.company_name, "事業所名")?;
    if !(0..=23).contains(&input.day_boundary_hour) {
        return Err("日付切り替え時刻は0から23で指定してください".to_string());
    }
    if !(1..=300).contains(&input.duplicate_window_sec) {
        return Err("連続打刻上書き秒数は1から300で指定してください".to_string());
    }
    match input.default_export_encoding.as_str() {
        "utf-8-sig" | "utf-8" => {}
        _ => return Err("CSV文字コードは utf-8-sig または utf-8 を指定してください".to_string()),
    }
    validate_punch_type(&input.last_selected_type)?;
    let pin = input.admin_pin.trim();
    if !(4..=8).contains(&pin.len()) || !pin.chars().all(|ch| ch.is_ascii_digit()) {
        return Err("管理PINは4桁から8桁の数字で指定してください".to_string());
    }
    Ok(())
}

fn validate_date(value: &str, label: &str) -> Result<(), String> {
    if value.len() == 10
        && value.chars().enumerate().all(|(index, ch)| {
            matches!(index, 4 | 7) && ch == '-' || !matches!(index, 4 | 7) && ch.is_ascii_digit()
        })
    {
        Ok(())
    } else {
        Err(format!("{label}は YYYY-MM-DD 形式で指定してください"))
    }
}

fn normalize_required(value: &str, label: &str) -> Result<String, String> {
    let trimmed = value.trim();
    if trimmed.is_empty() {
        Err(format!("{label}を入力してください"))
    } else {
        Ok(trimmed.to_string())
    }
}

fn normalize_optional(value: Option<String>) -> Option<String> {
    value
        .map(|text| text.trim().to_string())
        .filter(|text| !text.is_empty())
}

fn normalize_employee_code(value: Option<String>) -> Result<String, String> {
    let Some(employee_code) = normalize_optional(value) else {
        return Err("従業員番号を入力してください".to_string());
    };
    validate_qr_payload_part(&employee_code, "従業員番号")?;
    Ok(employee_code)
}

fn ensure_employee_code_available(
    conn: &Connection,
    employee_code: &str,
    except_id: Option<i64>,
) -> Result<(), String> {
    let existing_id: Option<i64> = conn
        .query_row(
            "SELECT id FROM employees WHERE employee_code = ?1 AND (?2 IS NULL OR id != ?2) LIMIT 1",
            params![employee_code, except_id],
            |row| row.get(0),
        )
        .optional()
        .map_err(|error| format!("従業員番号の重複確認に失敗しました: {error}"))?;

    if existing_id.is_some() {
        Err("同じ従業員番号が既に登録されています".to_string())
    } else {
        Ok(())
    }
}

fn ensure_qr_payload_available(
    conn: &Connection,
    qr_payload: &str,
    except_id: Option<i64>,
) -> Result<(), String> {
    let existing_id: Option<i64> = conn
        .query_row(
            "SELECT id FROM employees WHERE qr_token = ?1 AND (?2 IS NULL OR id != ?2) LIMIT 1",
            params![qr_payload, except_id],
            |row| row.get(0),
        )
        .optional()
        .map_err(|error| format!("QR内容の重複確認に失敗しました: {error}"))?;

    if existing_id.is_some() {
        Err("同じQR内容の従業員が既に登録されています".to_string())
    } else {
        Ok(())
    }
}

fn validate_qr_payload_part(value: &str, label: &str) -> Result<(), String> {
    if value.contains(';') || value.contains('\n') || value.contains('\r') {
        return Err(format!("{label}にはセミコロンまたは改行を含められません"));
    }
    Ok(())
}

pub fn build_employee_qr_payload(employee_code: &str, name: &str) -> String {
    format!(
        "EMPLOYEE_CODE={};EMPLOYEE_NAME={}",
        employee_code.trim(),
        name.trim()
    )
}

pub fn normalize_scanned_qr_value(value: &str) -> String {
    let trimmed = value.trim();
    decode_decimal_scanner_output(trimmed).unwrap_or_else(|| trimmed.to_string())
}

struct EmployeeQrPayload {
    employee_code: String,
    name: String,
}

fn parse_employee_qr_payload(value: &str) -> Option<EmployeeQrPayload> {
    let rest = value.strip_prefix("EMPLOYEE_CODE=")?;
    let (employee_code, name) = rest.split_once(";EMPLOYEE_NAME=")?;
    let employee_code = employee_code.trim();
    let name = name.trim();

    if employee_code.is_empty() || name.is_empty() {
        return None;
    }

    Some(EmployeeQrPayload {
        employee_code: employee_code.to_string(),
        name: name.to_string(),
    })
}

fn decode_decimal_scanner_output(value: &str) -> Option<String> {
    if value.is_empty() || !value.bytes().all(|byte| byte.is_ascii_digit()) {
        return None;
    }

    let mut index = 0;
    let mut decoded = String::new();

    while index < value.len() {
        if index + 3 <= value.len() {
            let number = value[index..index + 3].parse::<u16>().ok()?;
            if matches!(number, 9 | 10 | 13) || (32..=126).contains(&number) {
                decoded.push(char::from(number as u8));
                index += 3;
                continue;
            }
        }

        if index + 5 <= value.len() {
            let number = value[index..index + 5].parse::<u16>().ok()?;
            let bytes = [(number >> 8) as u8, (number & 0xff) as u8];
            let (text, _, had_errors) = SHIFT_JIS.decode(&bytes);
            if !had_errors {
                decoded.push_str(&text);
                index += 5;
                continue;
            }
        }

        return None;
    }

    if decoded.starts_with("EMPLOYEE_CODE=") {
        Some(decoded)
    } else {
        None
    }
}

fn bool_to_i64(value: bool) -> i64 {
    if value {
        1
    } else {
        0
    }
}

fn bool_to_setting(value: bool) -> String {
    if value {
        "true".to_string()
    } else {
        "false".to_string()
    }
}

fn count_rows(conn: &Connection, sql: &str) -> Result<i64, String> {
    conn.query_row(sql, [], |row| row.get(0))
        .map_err(|error| format!("件数取得に失敗しました: {error}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn work_date_uses_previous_day_before_boundary() {
        let ms = Local
            .with_ymd_and_hms(2026, 4, 27, 4, 30, 0)
            .single()
            .expect("valid local time")
            .timestamp_millis();

        assert_eq!(calculate_work_date(ms, 5), "2026-04-26");
    }

    #[test]
    fn work_date_uses_current_day_after_boundary() {
        let ms = Local
            .with_ymd_and_hms(2026, 4, 27, 5, 0, 0)
            .single()
            .expect("valid local time")
            .timestamp_millis();

        assert_eq!(calculate_work_date(ms, 5), "2026-04-27");
    }

    #[test]
    fn punch_type_validation_accepts_only_specified_values() {
        assert!(validate_punch_type("clock_in").is_ok());
        assert!(validate_punch_type("clock_out").is_ok());
        assert!(validate_punch_type("break_start").is_ok());
        assert!(validate_punch_type("break_end").is_ok());
        assert!(validate_punch_type("start").is_err());
    }

    #[test]
    fn employee_qr_payload_contains_employee_code_and_name() {
        let payload = build_employee_qr_payload("A001", "山田 太郎");

        assert_eq!(payload, "EMPLOYEE_CODE=A001;EMPLOYEE_NAME=山田 太郎");
    }

    #[test]
    fn employee_qr_payload_can_be_parsed() {
        let payload =
            parse_employee_qr_payload("EMPLOYEE_CODE=A001;EMPLOYEE_NAME=山田 太郎").unwrap();

        assert_eq!(payload.employee_code, "A001");
        assert_eq!(payload.name, "山田 太郎");
    }

    #[test]
    fn employee_qr_payload_rejects_unknown_format() {
        assert!(parse_employee_qr_payload("OLD_RANDOM_TOKEN").is_none());
        assert!(parse_employee_qr_payload("EMPLOYEE_CODE=A001").is_none());
    }

    #[test]
    fn decimal_scanner_output_is_normalized_to_qr_payload() {
        let scanned = "06907708007607908906906909506707906806906105005206505204904904904905304905906907708007607908906906909507806507706906136993374500323771838724";

        assert_eq!(
            normalize_scanned_qr_value(scanned),
            "EMPLOYEE_CODE=24A4111151;EMPLOYEE_NAME=吹谷 天優"
        );
    }
}
