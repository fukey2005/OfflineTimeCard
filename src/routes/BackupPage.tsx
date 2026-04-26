import { open, save } from "@tauri-apps/plugin-dialog";
import { useEffect, useState } from "react";
import { fileTimestamp } from "../domain/formatDate";
import {
  backupDatabase,
  getDatabaseInfo,
  restoreDatabase,
  type DatabaseInfo,
} from "../services/tauriApi";
import { StatusMessage } from "./EmployeesPage";

export function BackupPage() {
  const [info, setInfo] = useState<DatabaseInfo | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void loadInfo();
  }, []);

  async function loadInfo() {
    try {
      setInfo(await getDatabaseInfo());
      setError("");
    } catch (infoError) {
      setError(toErrorMessage(infoError));
    }
  }

  async function handleBackup() {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const path = await save({
        title: "DBバックアップ先を選択",
        defaultPath: `attendance_backup_${fileTimestamp()}.db`,
        filters: [{ name: "SQLite DB", extensions: ["db"] }],
      });
      if (!path) {
        return;
      }
      const savedPath = await backupDatabase(path);
      setMessage(`バックアップを保存しました: ${savedPath}`);
    } catch (backupError) {
      setError(toErrorMessage(backupError));
    } finally {
      setBusy(false);
    }
  }

  async function handleRestore() {
    const ok = window.confirm(
      "選択したDBで現在のDBを上書きします。現在のDBを先にバックアップしてから実行してください。",
    );
    if (!ok) {
      return;
    }

    setBusy(true);
    setMessage("");
    setError("");
    try {
      const selected = await open({
        title: "復元するDBファイルを選択",
        multiple: false,
        directory: false,
        filters: [{ name: "SQLite DB", extensions: ["db"] }],
      });
      const path = Array.isArray(selected) ? selected[0] : selected;
      if (!path) {
        return;
      }
      await restoreDatabase(path);
      setMessage("DBを復元しました。画面を再読み込みします。");
      window.setTimeout(() => window.location.reload(), 800);
    } catch (restoreError) {
      setError(toErrorMessage(restoreError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page-stack">
      <header className="section-header">
        <div>
          <p className="eyebrow">バックアップ</p>
          <h2>SQLite DBの保存・復元</h2>
        </div>
        <button className="secondary-button" type="button" onClick={() => void loadInfo()}>
          情報更新
        </button>
      </header>

      <section className="panel info-grid">
        <div>
          <span>DBファイル</span>
          <strong>{info?.path ?? "読み込み中..."}</strong>
        </div>
        <div>
          <span>有効従業員</span>
          <strong>{info?.activeEmployeeCount ?? "-"}</strong>
        </div>
        <div>
          <span>総打刻数</span>
          <strong>{info?.punchCount ?? "-"}</strong>
        </div>
      </section>

      <div className="button-row">
        <button className="primary-button" type="button" onClick={() => void handleBackup()} disabled={busy}>
          DBバックアップ
        </button>
        <button className="danger-button" type="button" onClick={() => void handleRestore()} disabled={busy}>
          DB復元
        </button>
      </div>

      <StatusMessage message={message} error={error} />
      <p className="muted">完全オフライン運用では、PC故障に備えた定期バックアップが必須です。</p>
    </div>
  );
}

function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
