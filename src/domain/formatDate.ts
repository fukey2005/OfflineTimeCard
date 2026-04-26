export function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function formatDateInput(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function formatTime(date: Date): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
}

export function formatDateTime(date: Date): string {
  return `${formatDateInput(date)} ${formatTime(date)}`;
}

export function formatMs(ms: number): string {
  return formatDateTime(new Date(ms));
}

export function monthStartInput(date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-01`;
}

export function fileTimestamp(date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}_${pad2(
    date.getHours(),
  )}${pad2(date.getMinutes())}${pad2(date.getSeconds())}`;
}
