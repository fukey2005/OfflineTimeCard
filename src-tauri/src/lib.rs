mod commands;
mod db;
mod models;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            db::init_database(app.handle())
                .map_err(|error| std::io::Error::new(std::io::ErrorKind::Other, error))?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::initialize_database,
            commands::get_settings,
            commands::update_settings,
            commands::set_last_selected_type,
            commands::list_employees,
            commands::create_employee,
            commands::update_employee,
            commands::set_employee_active,
            commands::regenerate_employee_qr,
            commands::record_punch,
            commands::list_punches,
            commands::export_punches_csv,
            commands::backup_database,
            commands::restore_database,
            commands::get_database_info
        ])
        .run(tauri::generate_context!())
        .expect("failed to run QR打刻Box");
}
