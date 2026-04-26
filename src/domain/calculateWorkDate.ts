import { formatDateInput } from "./formatDate";

export function calculateWorkDate(nowMs: number, dayBoundaryHour: number): string {
  const date = new Date(nowMs);
  if (date.getHours() < dayBoundaryHour) {
    date.setDate(date.getDate() - 1);
  }
  return formatDateInput(date);
}
