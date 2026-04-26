import type { PunchType } from "../domain/punchTypes";

interface PunchTypeButtonProps {
  value: PunchType;
  label: string;
  active: boolean;
  onSelect: (value: PunchType) => void;
}

export function PunchTypeButton({ value, label, active, onSelect }: PunchTypeButtonProps) {
  return (
    <button
      className={`punch-type-button ${active ? "is-active" : ""}`}
      type="button"
      onClick={() => onSelect(value)}
      aria-pressed={active}
    >
      {label}
    </button>
  );
}
