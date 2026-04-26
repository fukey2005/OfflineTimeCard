import { useEffect, useState } from "react";
import { maskQrToken } from "../domain/qrToken";
import {
  createEmployee,
  listEmployees,
  regenerateEmployeeQr,
  setEmployeeActive,
  updateEmployee,
  type Employee,
} from "../services/tauriApi";

interface EmployeeFormState {
  name: string;
  employeeCode: string;
}

export function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [form, setForm] = useState<EmployeeFormState>({ name: "", employeeCode: "" });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingForm, setEditingForm] = useState<EmployeeFormState>({
    name: "",
    employeeCode: "",
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void loadEmployees();
  }, []);

  async function loadEmployees() {
    setLoading(true);
    try {
      setEmployees(await listEmployees(true));
      setError("");
    } catch (loadError) {
      setError(toErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const employee = await createEmployee({
        name: form.name,
        employeeCode: form.employeeCode || null,
      });
      setMessage(`${employee.name} を登録しました`);
      setForm({ name: "", employeeCode: "" });
      await loadEmployees();
    } catch (createError) {
      setError(toErrorMessage(createError));
    }
  }

  function startEdit(employee: Employee) {
    setEditingId(employee.id);
    setEditingForm({
      name: employee.name,
      employeeCode: employee.employeeCode ?? "",
    });
  }

  async function saveEdit(employee: Employee) {
    try {
      await updateEmployee(employee.id, {
        name: editingForm.name,
        employeeCode: editingForm.employeeCode || null,
        isActive: employee.isActive,
      });
      setEditingId(null);
      setMessage("従業員情報を更新しました");
      await loadEmployees();
    } catch (updateError) {
      setError(toErrorMessage(updateError));
    }
  }

  async function toggleActive(employee: Employee) {
    try {
      await setEmployeeActive(employee.id, !employee.isActive);
      setMessage(employee.isActive ? "従業員を無効化しました" : "従業員を有効化しました");
      await loadEmployees();
    } catch (toggleError) {
      setError(toErrorMessage(toggleError));
    }
  }

  async function regenerateQr(employee: Employee) {
    const ok = window.confirm(
      `${employee.name} のQR内容を現在の従業員番号・従業員名で更新します。`,
    );
    if (!ok) {
      return;
    }

    try {
      await regenerateEmployeeQr(employee.id);
      setMessage("QR内容を更新しました");
      await loadEmployees();
    } catch (regenError) {
      setError(toErrorMessage(regenError));
    }
  }

  return (
    <div className="page-stack">
      <header className="section-header">
        <div>
          <p className="eyebrow">従業員管理</p>
          <h2>従業員登録・編集</h2>
        </div>
        <button className="secondary-button" type="button" onClick={() => void loadEmployees()}>
          再読み込み
        </button>
      </header>

      <form className="panel form-grid" onSubmit={handleCreate}>
        <label>
          従業員名
          <input
            className="text-input"
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
            required
          />
        </label>
        <label>
          従業員番号
          <input
            className="text-input"
            value={form.employeeCode}
            onChange={(event) => setForm({ ...form, employeeCode: event.target.value })}
            placeholder="A001"
            required
          />
        </label>
        <button className="primary-button" type="submit">
          新規登録
        </button>
      </form>

      <StatusMessage message={message} error={error} />

      <div className="panel">
        {loading ? (
          <p className="muted">読み込み中...</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>従業員番号</th>
                <th>従業員名</th>
                <th>状態</th>
                <th>QR内容</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((employee) => (
                <tr key={employee.id} className={!employee.isActive ? "is-muted-row" : ""}>
                  <td>
                    {editingId === employee.id ? (
                      <input
                        className="table-input"
                        value={editingForm.employeeCode}
                        onChange={(event) =>
                          setEditingForm({ ...editingForm, employeeCode: event.target.value })
                        }
                      />
                    ) : (
                      employee.employeeCode || "-"
                    )}
                  </td>
                  <td>
                    {editingId === employee.id ? (
                      <input
                        className="table-input"
                        value={editingForm.name}
                        onChange={(event) =>
                          setEditingForm({ ...editingForm, name: event.target.value })
                        }
                      />
                    ) : (
                      employee.name
                    )}
                  </td>
                  <td>
                    <span className={`status-pill ${employee.isActive ? "is-active" : ""}`}>
                      {employee.isActive ? "有効" : "無効"}
                    </span>
                  </td>
                  <td title={employee.qrToken}>{maskQrToken(employee.qrToken)}</td>
                  <td>
                    <div className="table-actions">
                      {editingId === employee.id ? (
                        <>
                          <button
                            className="small-button"
                            type="button"
                            onClick={() => void saveEdit(employee)}
                          >
                            保存
                          </button>
                          <button
                            className="small-button is-ghost"
                            type="button"
                            onClick={() => setEditingId(null)}
                          >
                            取消
                          </button>
                        </>
                      ) : (
                        <>
                          <button className="small-button" type="button" onClick={() => startEdit(employee)}>
                            編集
                          </button>
                          <button
                            className="small-button is-ghost"
                            type="button"
                            onClick={() => void regenerateQr(employee)}
                          >
                            QR更新
                          </button>
                          <button
                            className="small-button is-danger"
                            type="button"
                            onClick={() => void toggleActive(employee)}
                          >
                            {employee.isActive ? "無効化" : "有効化"}
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export function StatusMessage({ message, error }: { message: string; error: string }) {
  if (error) {
    return <p className="form-error">{error}</p>;
  }
  if (message) {
    return <p className="form-success">{message}</p>;
  }
  return null;
}

function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
