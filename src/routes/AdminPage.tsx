import { useState } from "react";
import { AdminLayout, type AdminSection } from "../components/AdminLayout";
import type { AppSettings } from "../services/tauriApi";
import { BackupPage } from "./BackupPage";
import { EmployeesPage } from "./EmployeesPage";
import { ExportPage } from "./ExportPage";
import { PunchLogsPage } from "./PunchLogsPage";
import { QrDiagnosticsPage } from "./QrDiagnosticsPage";
import { QrPrintPage } from "./QrPrintPage";
import { SettingsPage } from "./SettingsPage";

interface AdminPageProps {
  settings: AppSettings;
  onSettingsChange: (settings: AppSettings) => void;
  onClose: () => void;
}

export function AdminPage({ settings, onSettingsChange, onClose }: AdminPageProps) {
  const [pin, setPin] = useState("");
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [section, setSection] = useState<AdminSection>("employees");
  const [error, setError] = useState("");

  if (!isUnlocked) {
    return (
      <main className="admin-gate">
        <section className="gate-card">
          <p className="eyebrow">管理画面</p>
          <h1>管理PINを入力</h1>
          <p className="muted">初期PINは 1234 です。運用前に設定画面で変更してください。</p>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (pin === settings.adminPin) {
                setIsUnlocked(true);
                setError("");
              } else {
                setError("管理PINが一致しません");
              }
            }}
          >
            <input
              className="text-input"
              value={pin}
              inputMode="numeric"
              type="password"
              placeholder="4〜8桁の数字"
              onChange={(event) => setPin(event.target.value)}
              autoFocus
            />
            {error && <p className="form-error">{error}</p>}
            <div className="button-row">
              <button className="primary-button" type="submit">
                開く
              </button>
              <button className="secondary-button" type="button" onClick={onClose}>
                戻る
              </button>
            </div>
          </form>
        </section>
      </main>
    );
  }

  return (
    <AdminLayout activeSection={section} onSectionChange={setSection} onClose={onClose}>
      {section === "employees" && <EmployeesPage />}
      {section === "qr" && <QrPrintPage />}
      {section === "diagnostics" && <QrDiagnosticsPage />}
      {section === "logs" && <PunchLogsPage />}
      {section === "export" && <ExportPage />}
      {section === "backup" && <BackupPage />}
      {section === "settings" && (
        <SettingsPage settings={settings} onSettingsChange={onSettingsChange} />
      )}
    </AdminLayout>
  );
}
