import { punchTypeLabel, type PunchType } from "../domain/punchTypes";
import { formatMs } from "../domain/formatDate";

export type PunchResultMessage =
  | {
      kind: "success";
      employeeName: string;
      punchType: PunchType;
      punchedAtMs: number;
      message: string;
    }
  | {
      kind: "error";
      message: string;
    }
  | null;

interface ResultToastProps {
  result: PunchResultMessage;
}

export function ResultToast({ result }: ResultToastProps) {
  if (!result) {
    return (
      <section className="result-card is-idle">
        <p className="eyebrow">打刻結果</p>
        <p>まだ打刻はありません</p>
      </section>
    );
  }

  if (result.kind === "error") {
    return (
      <section className="result-card is-error" role="alert">
        <p className="eyebrow">エラー</p>
        <p className="result-message">{result.message}</p>
      </section>
    );
  }

  return (
    <section className="result-card is-success" role="status">
      <p className="eyebrow">打刻完了</p>
      <h2>{result.employeeName}</h2>
      <div className="result-grid">
        <span>{punchTypeLabel(result.punchType)}</span>
        <strong>{formatMs(result.punchedAtMs).slice(11)}</strong>
      </div>
      <p className="result-message">{result.message}</p>
    </section>
  );
}
