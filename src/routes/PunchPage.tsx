import { useEffect, useState } from "react";
import { PunchTypeButton } from "../components/PunchTypeButton";
import { QrInput } from "../components/QrInput";
import { ResultToast, type PunchResultMessage } from "../components/ResultToast";
import { formatDateTime } from "../domain/formatDate";
import { punchTypeLabel, punchTypes, type PunchType } from "../domain/punchTypes";
import { recordPunch, setLastSelectedType, type AppSettings } from "../services/tauriApi";

interface PunchPageProps {
  settings: AppSettings;
  onSettingsChange: (settings: AppSettings) => void;
  onOpenAdmin: () => void;
}

export function PunchPage({ settings, onSettingsChange, onOpenAdmin }: PunchPageProps) {
  const [now, setNow] = useState(() => new Date());
  const [selectedType, setSelectedType] = useState<PunchType>(settings.lastSelectedType);
  const [result, setResult] = useState<PunchResultMessage>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setSelectedType(settings.lastSelectedType);
  }, [settings.lastSelectedType]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  async function handleSelect(type: PunchType) {
    setSelectedType(type);
    if (!settings.keepLastSelectedType) {
      return;
    }

    try {
      const nextSettings = await setLastSelectedType(type);
      onSettingsChange(nextSettings);
    } catch (error) {
      setResult({ kind: "error", message: toErrorMessage(error) });
    }
  }

  async function handleScan(qrToken: string) {
    if (busy) {
      return;
    }

    setBusy(true);
    try {
      const response = await recordPunch(qrToken, selectedType);
      setResult({
        kind: "success",
        employeeName: response.employee.name,
        punchType: response.punch.punchType,
        punchedAtMs: response.punch.punchedAtMs,
        message: response.message,
      });
    } catch (error) {
      setResult({ kind: "error", message: toErrorMessage(error) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="punch-page">
      <header className="punch-header">
        <div>
          <p className="eyebrow">完全オフラインQR打刻</p>
          <h1>{settings.companyName}</h1>
        </div>
        <button className="secondary-button" type="button" onClick={onOpenAdmin}>
          管理画面
        </button>
      </header>

      <section className="time-hero" aria-live="polite">
        <p>現在時刻</p>
        <strong>{formatDateTime(now)}</strong>
      </section>

      <section className="punch-grid">
        <div className="punch-controls">
          <p className="eyebrow">打刻種別を選択してください</p>
          <div className="punch-type-grid">
            {punchTypes.map((type) => (
              <PunchTypeButton
                key={type.value}
                value={type.value}
                label={type.label}
                active={selectedType === type.value}
                onSelect={handleSelect}
              />
            ))}
          </div>
          <div className="selected-type">
            現在選択中: <strong>{punchTypeLabel(selectedType)}</strong>
          </div>
          <QrInput disabled={busy} onScan={handleScan} />
        </div>

        <ResultToast result={result} />
      </section>
    </main>
  );
}

function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
