# 実装差異チェック

基準文書: `offline_qr_timecard_technical_spec.md`

## 一致している主要項目

| 仕様項目 | 実装 |
|---|---|
| Tauri + React + TypeScript + SQLite | `package.json`, `src-tauri/Cargo.toml` |
| 完全オフライン | ネットワーク/API連携なし。SQLiteをローカル保存 |
| employees/punches/settings の3テーブル | `src/db/schema.sql` |
| 打刻種別のDB値 | `clock_in`, `clock_out`, `break_start`, `break_end` |
| 打刻種別は手動選択 | `src/routes/PunchPage.tsx` |
| QR入力はEnterで確定 | `src/components/QrInput.tsx` |
| 10秒以内の連続打刻はUPDATE | `src-tauri/src/commands.rs` の `record_punch` |
| 勤務日計算 | `src-tauri/src/db.rs` の `calculate_work_date` |
| 従業員削除ではなく無効化 | `src/routes/EmployeesPage.tsx`, `set_employee_active` |
| QRコードには従業員番号・従業員名を直接含める | `src/routes/QrPrintPage.tsx`, `src-tauri/src/db.rs` |
| QR読み取りの切り分け | `src/routes/QrDiagnosticsPage.tsx` |
| CSVは集計ではなく生ログ | `export_punches_csv` |
| DBバックアップ/復元 | `backup_database`, `restore_database` |
| 管理画面PIN | 初期PIN `1234`、設定画面で変更可能 |

## 意図的な実装判断

| 項目 | 判断 |
|---|---|
| SQLite接続方式 | 仕様書では Tauri SQLite Plugin が初期実装で十分とされているが、バックアップ/復元/CSV出力の制御性を優先して Rust + rusqlite で実装 |
| QR印刷形式 | 初期実装としてブラウザ印刷用HTMLを採用 |
| 管理PIN設定 | 仕様書のセキュリティ方針に合わせ、settings に `admin_pin` を追加 |
| 最後の打刻種別保持 | `keep_last_selected_type` を追加し、保持する/しないを設定可能にした |

## 未対応または実機確認が必要な項目

| 項目 | 状態 |
|---|---|
| 実機QRスキャナ確認 | 未実施。USBスキャナ側の末尾キーをEnterに設定して確認が必要 |
| Windowsインストーラー生成 | macOS環境では未実施。Windows環境で `npm run tauri:build` が必要 |
| コード署名/notarization | 未実施。Apple Developer証明書が必要 |
