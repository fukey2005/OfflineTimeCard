import { useEffect, useRef, useState } from "react";
import { normalizeScannedQrValue, parseEmployeeQrPayload } from "../domain/qrToken";
import { listEmployees, type Employee } from "../services/tauriApi";

interface ScanAnalysis {
  raw: string;
  trimmed: string;
  decoded: string;
  exactMatch: Employee | null;
  rawExactMatch: Employee | null;
  normalizedMatch: Employee | null;
  caseInsensitiveMatch: Employee | null;
  payloadMatch: Employee | null;
  parsedEmployeeCode: string | null;
  parsedName: string | null;
}

export function QrDiagnosticsPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [rawValue, setRawValue] = useState("");
  const [analysis, setAnalysis] = useState<ScanAnalysis | null>(null);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    listEmployees(true)
      .then((loaded) => {
        setEmployees(loaded);
        setError("");
      })
      .catch((loadError) => setError(toErrorMessage(loadError)));
  }, []);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  function analyze(value: string) {
    const raw = value;
    const trimmed = raw.trim();
    const decoded = normalizeScannedQrValue(trimmed);
    const normalized = normalizeScannerValue(decoded);
    const exactMatch = employees.find((employee) => employee.qrToken === decoded) ?? null;
    const rawExactMatch = employees.find((employee) => employee.qrToken === raw) ?? null;
    const normalizedMatch =
      employees.find((employee) => normalizeScannerValue(employee.qrToken) === normalized) ?? null;
    const caseInsensitiveMatch =
      employees.find((employee) => employee.qrToken.toLowerCase() === decoded.toLowerCase()) ??
      null;
    const parsed = parseEmployeeQrPayload(decoded);
    const payloadMatch = parsed
      ? employees.find(
          (employee) =>
            employee.employeeCode === parsed.employeeCode && employee.name === parsed.name,
        ) ?? null
      : null;

    setAnalysis({
      raw,
      trimmed,
      decoded,
      exactMatch,
      rawExactMatch,
      normalizedMatch,
      caseInsensitiveMatch,
      payloadMatch,
      parsedEmployeeCode: parsed?.employeeCode ?? null,
      parsedName: parsed?.name ?? null,
    });
    setRawValue("");
  }

  return (
    <div className="page-stack">
      <header className="section-header">
        <div>
          <p className="eyebrow">QR診断</p>
          <h2>スキャナ入力と従業員情報の照合</h2>
        </div>
        <button
          className="secondary-button"
          type="button"
          onClick={() => {
            listEmployees(true).then(setEmployees).catch((loadError) => setError(String(loadError)));
            inputRef.current?.focus();
          }}
        >
          従業員情報を再読み込み
        </button>
      </header>

      <section className="panel page-stack">
        <div>
          <p className="muted">
            ここでQRを読み取っても打刻は保存されません。EnterまたはTabで読み取り完了として判定します。
          </p>
          <p className="muted">
            未登録エラーの原因が、未登録QR・無効化従業員・氏名/番号変更前の古いQR・スキャナ文字化けのどれかを確認できます。
          </p>
        </div>
        <div className="diagnostic-input-row">
          <input
            ref={inputRef}
            className="text-input diagnostic-input"
            value={rawValue}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="ここにフォーカスしてQRをスキャン"
            onChange={(event) => setRawValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" && event.key !== "Tab") {
                return;
              }
              event.preventDefault();
              analyze(event.currentTarget.value);
            }}
          />
          <button className="primary-button" type="button" onClick={() => analyze(rawValue)}>
            判定
          </button>
        </div>
      </section>

      {error && <p className="form-error">{error}</p>}

      {analysis && <AnalysisPanel analysis={analysis} />}
    </div>
  );
}

function AnalysisPanel({ analysis }: { analysis: ScanAnalysis }) {
  const backendValue = analysis.decoded;
  const match = analysis.exactMatch ?? analysis.payloadMatch;
  const normalizedOnly =
    !analysis.exactMatch && analysis.normalizedMatch && analysis.normalizedMatch.qrToken !== backendValue;
  const caseOnly =
    !analysis.exactMatch &&
    analysis.caseInsensitiveMatch &&
    analysis.caseInsensitiveMatch.qrToken !== backendValue;

  return (
    <section className="panel page-stack">
      <header className="diagnostic-result-header">
        <div>
          <p className="eyebrow">判定結果</p>
          <h3>{match ? "登録済みQRです" : "登録済みのQR内容と一致しません"}</h3>
        </div>
        <span className={`status-pill ${match?.isActive ? "is-active" : ""}`}>
          {match ? (match.isActive ? "打刻可能" : "無効化従業員") : "未登録"}
        </span>
      </header>

      {match && (
        <div className="diagnostic-match-card">
          <strong>{match.name}</strong>
          <span>{match.employeeCode || "番号なし"}</span>
          {!match.isActive && (
            <p className="form-error">
          QR内容は登録従業員と一致していますが、この従業員は無効化されています。打刻画面では無効化エラーになります。
            </p>
          )}
        </div>
      )}

      {!match && normalizedOnly && analysis.normalizedMatch && (
        <p className="form-error">
          制御文字や空白を除くと {analysis.normalizedMatch.name} のQRに近い値です。スキャナの接頭辞/接尾辞設定を確認してください。
        </p>
      )}

      {!match && caseOnly && analysis.caseInsensitiveMatch && (
        <p className="form-error">
          大文字/小文字を無視すると {analysis.caseInsensitiveMatch.name} のQRに近い値です。スキャナの大文字固定設定を確認してください。
        </p>
      )}

      {!match && !normalizedOnly && !caseOnly && (
        <p className="form-error">
          現在のDBには、このQR内容と一致する従業員がありません。別DBで発行したQR、氏名/番号変更前の古いカード、またはスキャナ文字化けの可能性があります。
        </p>
      )}

      <div className="diagnostic-grid">
        <DiagnosticValue label="読み取り値" value={displayValue(analysis.raw)} />
        <DiagnosticValue label="デコード後の値" value={displayValue(analysis.decoded)} />
        <DiagnosticValue label="打刻処理に渡す値" value={displayValue(backendValue)} />
        <DiagnosticValue label="QR内の従業員番号" value={analysis.parsedEmployeeCode ?? "解析不可"} />
        <DiagnosticValue label="QR内の従業員名" value={analysis.parsedName ?? "解析不可"} />
        <DiagnosticValue label="読み取り文字数" value={String(analysis.raw.length)} />
        <DiagnosticValue label="登録済み従業員数" value={String(analysis.rawExactMatch ? "完全一致あり" : "完全一致なし")} />
      </div>

      <div>
        <p className="eyebrow">文字コード</p>
        <div className="char-code-list">
          {Array.from(analysis.raw).map((char, index) => (
            <code key={`${char}-${index}`}>
              {index + 1}: {displayChar(char)} U+{char.codePointAt(0)?.toString(16).toUpperCase().padStart(4, "0")}
            </code>
          ))}
        </div>
      </div>
    </section>
  );
}

function DiagnosticValue({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function normalizeScannerValue(value: string): string {
  return value.replace(/[\u0000-\u001f\u007f\s]/g, "");
}

function displayValue(value: string): string {
  return value.length ? JSON.stringify(value) : "空";
}

function displayChar(char: string): string {
  if (char === " ") {
    return "SPACE";
  }
  if (char === "\t") {
    return "TAB";
  }
  if (char === "\n") {
    return "LF";
  }
  if (char === "\r") {
    return "CR";
  }
  return char;
}

function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
