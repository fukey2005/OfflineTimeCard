import { useEffect, useRef, useState } from "react";

interface QrInputProps {
  disabled?: boolean;
  onScan: (qrToken: string) => void;
}

export function QrInput({ disabled = false, onScan }: QrInputProps) {
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!disabled) {
      inputRef.current?.focus();
    }
  }, [disabled]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!disabled && document.activeElement !== inputRef.current) {
        inputRef.current?.focus();
      }
    }, 1500);

    return () => window.clearInterval(timer);
  }, [disabled]);

  return (
    <div className="qr-input-panel" onClick={() => inputRef.current?.focus()}>
      <div>
        <p className="eyebrow">QRスキャン待機中</p>
        <p className="qr-input-message">QRコードをかざしてください</p>
      </div>
      <input
        ref={inputRef}
        className="qr-input"
        value={value}
        disabled={disabled}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        placeholder="スキャナ入力欄"
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter") {
            return;
          }

          event.preventDefault();
          const token = event.currentTarget.value.trim();
          setValue("");
          if (token) {
            onScan(token);
          }
        }}
      />
    </div>
  );
}
