export type PunchType = "clock_in" | "clock_out" | "break_start" | "break_end";

export const punchTypes: Array<{ value: PunchType; label: string; shortLabel: string }> = [
  { value: "clock_in", label: "出勤", shortLabel: "出勤" },
  { value: "clock_out", label: "退勤", shortLabel: "退勤" },
  { value: "break_start", label: "休憩開始", shortLabel: "休始" },
  { value: "break_end", label: "休憩終了", shortLabel: "休終" },
];

export function punchTypeLabel(value: PunchType | string): string {
  return punchTypes.find((type) => type.value === value)?.label ?? "不明";
}
