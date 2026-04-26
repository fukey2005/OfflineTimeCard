import { useState } from "react";
import { punchTypes, type PunchType } from "../domain/punchTypes";
import { updateSettings, type AppSettings } from "../services/tauriApi";
import { StatusMessage } from "./EmployeesPage";

interface SettingsPageProps {
  settings: AppSettings;
  onSettingsChange: (settings: AppSettings) => void;
}

export function SettingsPage({ settings, onSettingsChange }: SettingsPageProps) {
  const [form, setForm] = useState<AppSettings>(settings);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");

    try {
      const saved = await updateSettings(form);
      onSettingsChange(saved);
      setForm(saved);
      setMessage("設定を保存しました");
    } catch (saveError) {
      setError(toErrorMessage(saveError));
    }
  }

  return (
    <div className="page-stack">
      <header className="section-header">
        <div>
          <p className="eyebrow">設定</p>
          <h2>基本設定</h2>
        </div>
      </header>

      <form className="panel settings-grid" onSubmit={handleSubmit}>
        <label>
          事業所名
          <input
            className="text-input"
            value={form.companyName}
            onChange={(event) => setForm({ ...form, companyName: event.target.value })}
            required
          />
        </label>
        <label>
          日付切り替え時刻
          <input
            className="text-input"
            type="number"
            min={0}
            max={23}
            value={form.dayBoundaryHour}
            onChange={(event) =>
              setForm({ ...form, dayBoundaryHour: Number(event.target.value) })
            }
          />
        </label>
        <label>
          連続打刻上書き秒数
          <input
            className="text-input"
            type="number"
            min={1}
            max={300}
            value={form.duplicateWindowSec}
            onChange={(event) =>
              setForm({ ...form, duplicateWindowSec: Number(event.target.value) })
            }
          />
        </label>
        <label>
          CSV文字コード
          <select
            className="text-input"
            value={form.defaultExportEncoding}
            onChange={(event) =>
              setForm({
                ...form,
                defaultExportEncoding: event.target.value as AppSettings["defaultExportEncoding"],
              })
            }
          >
            <option value="utf-8-sig">UTF-8 BOM付き</option>
            <option value="utf-8">UTF-8</option>
          </select>
        </label>
        <label>
          最後に選択した打刻種別
          <select
            className="text-input"
            value={form.lastSelectedType}
            onChange={(event) =>
              setForm({ ...form, lastSelectedType: event.target.value as PunchType })
            }
          >
            {punchTypes.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          管理PIN
          <input
            className="text-input"
            value={form.adminPin}
            inputMode="numeric"
            pattern="[0-9]{4,8}"
            onChange={(event) => setForm({ ...form, adminPin: event.target.value })}
          />
        </label>
        <label className="checkbox-line">
          <input
            type="checkbox"
            checked={form.keepLastSelectedType}
            onChange={(event) =>
              setForm({ ...form, keepLastSelectedType: event.target.checked })
            }
          />
          最後に選択した打刻種別を保持する
        </label>
        <button className="primary-button" type="submit">
          保存
        </button>
      </form>

      <StatusMessage message={message} error={error} />
    </div>
  );
}

function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
