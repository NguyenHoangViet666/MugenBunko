const relative = new Intl.RelativeTimeFormat('vi', { numeric: 'auto' });
const steps: Array<[Intl.RelativeTimeFormatUnit, number]> = [['minute', 60], ['hour', 3600], ['day', 86400]];

/** "5 phút trước", "hôm qua"; quá một tuần thì ghi ngày cho rõ. */
export function timeAgo(value: string | number | Date | null | undefined): string {
    const time = new Date(value ?? NaN).getTime();
    if (!Number.isFinite(time)) return '';
    const seconds = Math.max(0, (Date.now() - time) / 1000);
    if (seconds < 60) return 'vừa xong';
    if (seconds >= 7 * 86400) return new Date(time).toLocaleDateString('vi-VN');
    const [unit, size] = [...steps].reverse().find(([, length]) => seconds >= length)!;
    return relative.format(-Math.floor(seconds / size), unit);
}
