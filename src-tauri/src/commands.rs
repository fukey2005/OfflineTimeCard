use crate::db;
use crate::models::{
    AppSettings, CreateEmployeeInput, DatabaseInfo, Employee, ExportResult, PunchFilter, PunchLog,
    PunchResult, UpdateEmployeeInput, UpdateSettingsInput,
};
use rusqlite::Connection;
use std::fs;
use std::path::PathBuf;
use tauri::AppHandle;

#[tauri::command]
pub fn initialize_database(app: AppHandle) -> Result<(), String> {
    db::init_database(&app)
}

#[tauri::command]
pub fn get_settings(app: AppHandle) -> Result<AppSettings, String> {
    let conn = db::open_connection(&app)?;
    db::fetch_settings(&conn)
}

#[tauri::command]
pub fn update_settings(app: AppHandle, input: UpdateSettingsInput) -> Result<AppSettings, String> {
    let conn = db::open_connection(&app)?;
    db::save_settings(&conn, &input)
}

#[tauri::command]
pub fn set_last_selected_type(app: AppHandle, punch_type: String) -> Result<AppSettings, String> {
    let conn = db::open_connection(&app)?;
    db::save_last_selected_type(&conn, &punch_type)
}

#[tauri::command]
pub fn list_employees(app: AppHandle, include_inactive: bool) -> Result<Vec<Employee>, String> {
    let conn = db::open_connection(&app)?;
    db::list_employees(&conn, include_inactive)
}

#[tauri::command]
pub fn create_employee(app: AppHandle, input: CreateEmployeeInput) -> Result<Employee, String> {
    let conn = db::open_connection(&app)?;
    db::create_employee(&conn, &input.name, input.employee_code)
}

#[tauri::command]
pub fn update_employee(
    app: AppHandle,
    id: i64,
    input: UpdateEmployeeInput,
) -> Result<Employee, String> {
    let conn = db::open_connection(&app)?;
    db::update_employee(&conn, id, &input.name, input.employee_code, input.is_active)
}

#[tauri::command]
pub fn set_employee_active(app: AppHandle, id: i64, is_active: bool) -> Result<Employee, String> {
    let conn = db::open_connection(&app)?;
    db::set_employee_active(&conn, id, is_active)
}

#[tauri::command]
pub fn regenerate_employee_qr(app: AppHandle, id: i64) -> Result<Employee, String> {
    let conn = db::open_connection(&app)?;
    db::regenerate_employee_qr(&conn, id)
}

#[tauri::command]
pub fn record_punch(
    app: AppHandle,
    qr_token: String,
    punch_type: String,
) -> Result<PunchResult, String> {
    db::validate_punch_type(&punch_type)?;
    let conn = db::open_connection(&app)?;
    let employee = db::find_employee_by_qr_token(&conn, &qr_token)?
        .ok_or_else(|| "未登録のQRコードです".to_string())?;

    if !employee.is_active {
        return Err("この従業員は無効化されています".to_string());
    }

    let settings = db::fetch_settings(&conn)?;
    let now_ms = db::now_ms();
    let work_date = db::calculate_work_date(now_ms, settings.day_boundary_hour);
    let latest_punch = db::find_latest_punch_by_employee_id(&conn, employee.id)?;

    if let Some(latest) = latest_punch {
        let diff_sec = (now_ms - latest.punched_at_ms) / 1000;
        if (0..=settings.duplicate_window_sec).contains(&diff_sec) {
            let punch = db::update_punch(&conn, latest.id, &punch_type, now_ms, &work_date)?;
            return Ok(PunchResult {
                employee,
                punch,
                mode: "updated".to_string(),
                message: "直前の打刻を更新しました".to_string(),
            });
        }
    }

    let punch = db::create_punch(&conn, employee.id, &punch_type, now_ms, &work_date)?;
    Ok(PunchResult {
        employee,
        punch,
        mode: "inserted".to_string(),
        message: "記録しました".to_string(),
    })
}

#[tauri::command]
pub fn list_punches(app: AppHandle, filter: PunchFilter) -> Result<Vec<PunchLog>, String> {
    let conn = db::open_connection(&app)?;
    db::list_punch_logs(&conn, &filter)
}

#[tauri::command]
pub fn export_punches_csv(
    app: AppHandle,
    start_date: String,
    end_date: String,
    path: String,
) -> Result<ExportResult, String> {
    let conn = db::open_connection(&app)?;
    let filter = PunchFilter {
        start_date,
        end_date,
        employee_id: None,
        punch_type: None,
    };
    let logs = db::list_punch_logs(&conn, &filter)?;
    let settings = db::fetch_settings(&conn)?;
    let mut csv = String::from("従業員番号,従業員名,勤務日,種別,打刻日時\n");

    for log in &logs {
        csv.push_str(&csv_row(&[
            log.employee_code.clone().unwrap_or_default(),
            log.employee_name.clone(),
            log.work_date.clone(),
            log.punch_type_label.clone(),
            log.punched_at_text.clone(),
        ]));
        csv.push('\n');
    }

    let mut bytes = Vec::new();
    if settings.default_export_encoding == "utf-8-sig" {
        bytes.extend_from_slice(&[0xEF, 0xBB, 0xBF]);
    }
    bytes.extend_from_slice(csv.as_bytes());

    let path_buf = normalize_output_path(&path)?;
    fs::write(&path_buf, bytes).map_err(|error| format!("CSV保存に失敗しました: {error}"))?;

    Ok(ExportResult {
        path: path_buf.to_string_lossy().to_string(),
        count: logs.len(),
    })
}

#[tauri::command]
pub fn backup_database(app: AppHandle, path: String) -> Result<String, String> {
    let source = db::database_path(&app)?;
    let destination = normalize_output_path(&path)?;
    if source == destination {
        return Err("バックアップ先に現在のDBファイルは指定できません".to_string());
    }
    fs::copy(&source, &destination)
        .map_err(|error| format!("DBバックアップに失敗しました: {error}"))?;
    Ok(destination.to_string_lossy().to_string())
}

#[tauri::command]
pub fn restore_database(app: AppHandle, path: String) -> Result<String, String> {
    let source = PathBuf::from(path);
    if !source.is_file() {
        return Err("復元元DBファイルが見つかりません".to_string());
    }
    validate_sqlite_database(&source)?;

    let destination = db::database_path(&app)?;
    if source == destination {
        return Err("現在使用中のDBファイルは復元元に指定できません".to_string());
    }
    fs::copy(&source, &destination).map_err(|error| format!("DB復元に失敗しました: {error}"))?;
    db::init_database(&app)?;
    Ok(destination.to_string_lossy().to_string())
}

#[tauri::command]
pub fn get_database_info(app: AppHandle) -> Result<DatabaseInfo, String> {
    let conn = db::open_connection(&app)?;
    db::database_info(&app, &conn)
}

fn normalize_output_path(path: &str) -> Result<PathBuf, String> {
    let trimmed = path.trim();
    if trimmed.is_empty() {
        return Err("保存先を指定してください".to_string());
    }
    let path_buf = PathBuf::from(trimmed);
    if let Some(parent) = path_buf.parent() {
        if !parent.as_os_str().is_empty() && !parent.exists() {
            return Err("保存先ディレクトリが存在しません".to_string());
        }
    }
    Ok(path_buf)
}

fn validate_sqlite_database(path: &PathBuf) -> Result<(), String> {
    let conn = Connection::open(path).map_err(|error| format!("復元元DBを開けません: {error}"))?;
    let result: String = conn
        .query_row("PRAGMA integrity_check", [], |row| row.get(0))
        .map_err(|error| format!("DB整合性確認に失敗しました: {error}"))?;

    if result == "ok" {
        Ok(())
    } else {
        Err(format!("DB整合性確認に失敗しました: {result}"))
    }
}

fn csv_row(values: &[String]) -> String {
    values
        .iter()
        .map(|value| csv_escape(value))
        .collect::<Vec<_>>()
        .join(",")
}

fn csv_escape(value: &str) -> String {
    if value.contains(',') || value.contains('"') || value.contains('\n') || value.contains('\r') {
        format!("\"{}\"", value.replace('"', "\"\""))
    } else {
        value.to_string()
    }
}
