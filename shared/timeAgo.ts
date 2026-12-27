// Viết tay thay cho Intl.RelativeTimeFormat vì Hermes (máy JS của app) không có.
/** "5 phút trước", "hôm qua"; quá một tuần thì ghi ngày cho rõ. */
export function timeAgo(value: string | number | Date | null | undefined): string {
    const time = new Date(value ?? NaN).getTime();
    if (!Number.isFinite(time)) return '';
    const minutes = Math.floor(Math.max(0, Date.now() - time) / 60_000);
    if (minutes < 1) return 'vừa xong';
    if (minutes < 60) return `${minutes} phút trước`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} giờ trước`;
    const days = Math.floor(hours / 24);
    if (days === 1) return 'hôm qua';
    return days < 7 ? `${days} ngày trước` : new Date(time).toLocaleDateString('vi-VN');
}
