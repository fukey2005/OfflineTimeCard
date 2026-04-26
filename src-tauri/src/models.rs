use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Employee {
    pub id: i64,
    pub name: String,
    pub employee_code: Option<String>,
    pub qr_token: String,
    pub is_active: bool,
    pub created_at_ms: i64,
    pub updated_at_ms: i64,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateEmployeeInput {
    pub name: String,
    pub employee_code: Option<String>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateEmployeeInput {
    pub name: String,
    pub employee_code: Option<String>,
    pub is_active: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Punch {
    pub id: i64,
    pub employee_id: i64,
    pub punch_type: String,
    pub punched_at_ms: i64,
    pub work_date: String,
    pub created_at_ms: i64,
    pub updated_at_ms: i64,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PunchResult {
    pub employee: Employee,
    pub punch: Punch,
    pub mode: String,
    pub message: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PunchFilter {
    pub start_date: String,
    pub end_date: String,
    pub employee_id: Option<i64>,
    pub punch_type: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PunchLog {
    pub id: i64,
    pub employee_id: i64,
    pub employee_code: Option<String>,
    pub employee_name: String,
    pub punch_type: String,
    pub punch_type_label: String,
    pub punched_at_ms: i64,
    pub punched_at_text: String,
    pub work_date: String,
    pub created_at_ms: i64,
    pub updated_at_ms: i64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppSettings {
    pub company_name: String,
    pub day_boundary_hour: i64,
    pub duplicate_window_sec: i64,
    pub default_export_encoding: String,
    pub last_selected_type: String,
    pub keep_last_selected_type: bool,
    pub admin_pin: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateSettingsInput {
    pub company_name: String,
    pub day_boundary_hour: i64,
    pub duplicate_window_sec: i64,
    pub default_export_encoding: String,
    pub last_selected_type: String,
    pub keep_last_selected_type: bool,
    pub admin_pin: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ExportResult {
    pub path: String,
    pub count: usize,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DatabaseInfo {
    pub path: String,
    pub employee_count: i64,
    pub active_employee_count: i64,
    pub punch_count: i64,
}
