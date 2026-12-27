const pad = (part: number) => String(part).padStart(2, '0');

/** Ngày giờ theo giờ máy, dạng người Việt hay viết: 25/12/2026 20:00. */
export function formatDateInput(value: Date | number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') return '';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Đọc lại chuỗi trên. Trả về null khi viết sai dạng hoặc ngày không có thật, như 31/02. */
export function parseDateInput(text: string): Date | null {
  const parts = text.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})$/);
  if (!parts) return null;
  const [day, month, year, hour, minute] = parts.slice(1).map(Number);
  const date = new Date(year, month - 1, day, hour, minute);
  return date.getDate() === day && date.getMonth() === month - 1 && date.getHours() === hour && date.getMinutes() === minute ? date : null;
}
