import { save } from "@tauri-apps/plugin-dialog";
import { useState } from "react";
import { fileTimestamp, formatDateInput, monthStartInput } from "../domain/formatDate";
import { exportPunchesCsv } from "../services/tauriApi";
import { StatusMessage } from "./EmployeesPage";

export function ExportPage() {
  const [startDate, setStartDate] = useState(monthStartInput());
  const [endDate, setEndDate] = useState(formatDateInput(new Date()));
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleExport() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const path = await save({
        title: "CSV出力先を選択",
        defaultPath: `punch_logs_${startDate}_${endDate}_${fileTimestamp()}.csv`,
        filters: [{ name: "CSV", extensions: ["csv"] }],
      });
      if (!path) {
        return;
      }
      const result = await exportPunchesCsv(startDate, endDate, path);
      setMessage(`${result.count} 件の打刻ログを出力しました: ${result.path}`);
    } catch (exportError) {
      setError(toErrorMessage(exportError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page-stack">
      <header className="section-header">
        <div>
          <p className="eyebrow">CSV出力</p>
          <h2>期間内の生ログを出力</h2>
        </div>
      </header>

      <section className="panel form-grid">
        <label>
          開始日
          <input
            className="text-input"
            type="date"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
          />
        </label>
        <label>
          終了日
          <input
            className="text-input"
            type="date"
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
          />
        </label>
        <button className="primary-button" type="button" onClick={() => void handleExport()} disabled={busy}>
          {busy ? "出力中..." : "CSV保存先を選択"}
        </button>
      </section>

      <StatusMessage message={message} error={error} />
      <p className="muted">CSVは仕様書通り、集計済みではなく打刻生ログとして出力します。</p>
    </div>
  );
}

function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
