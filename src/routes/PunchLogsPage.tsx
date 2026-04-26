import { useEffect, useState } from "react";
import { formatDateInput, monthStartInput } from "../domain/formatDate";
import { punchTypes, type PunchType } from "../domain/punchTypes";
import { listEmployees, listPunches, type Employee, type PunchLog } from "../services/tauriApi";

export function PunchLogsPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [logs, setLogs] = useState<PunchLog[]>([]);
  const [startDate, setStartDate] = useState(monthStartInput());
  const [endDate, setEndDate] = useState(formatDateInput(new Date()));
  const [employeeId, setEmployeeId] = useState("");
  const [punchType, setPunchType] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    listEmployees(true).then(setEmployees).catch((loadError) => setError(String(loadError)));
  }, []);

  useEffect(() => {
    void loadLogs();
  }, []);

  async function loadLogs() {
    setLoading(true);
    try {
      setLogs(
        await listPunches({
          startDate,
          endDate,
          employeeId: employeeId ? Number(employeeId) : null,
          punchType: punchType as PunchType | "",
        }),
      );
      setError("");
    } catch (loadError) {
      setError(toErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page-stack">
      <header className="section-header">
        <div>
          <p className="eyebrow">打刻履歴</p>
          <h2>生ログ一覧</h2>
        </div>
        <button className="secondary-button" type="button" onClick={() => void loadLogs()}>
          再読み込み
        </button>
      </header>

      <div className="panel filter-grid">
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
        <label>
          従業員
          <select
            className="text-input"
            value={employeeId}
            onChange={(event) => setEmployeeId(event.target.value)}
          >
            <option value="">すべて</option>
            {employees.map((employee) => (
              <option key={employee.id} value={employee.id}>
                {employee.employeeCode ? `${employee.employeeCode} ` : ""}
                {employee.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          種別
          <select
            className="text-input"
            value={punchType}
            onChange={(event) => setPunchType(event.target.value)}
          >
            <option value="">すべて</option>
            {punchTypes.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </label>
        <button className="primary-button" type="button" onClick={() => void loadLogs()}>
          検索
        </button>
      </div>

      {error && <p className="form-error">{error}</p>}

      <div className="panel">
        <div className="table-summary">{loading ? "読み込み中..." : `${logs.length} 件`}</div>
        <table className="data-table">
          <thead>
            <tr>
              <th>打刻日時</th>
              <th>勤務日</th>
              <th>従業員番号</th>
              <th>従業員名</th>
              <th>種別</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id}>
                <td>{log.punchedAtText}</td>
                <td>{log.workDate}</td>
                <td>{log.employeeCode || "-"}</td>
                <td>{log.employeeName}</td>
                <td>{log.punchTypeLabel}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
