import { useState } from 'react';

const isImage = (seed: string) => /^(https?:|\/uploads|data:)/.test(seed);
const hue = (text: string) => [...text].reduce((sum, letter) => (sum * 31 + letter.codePointAt(0)!) % 360, 7);

interface AvatarProps { seed?: string | null; name?: string | null; size?: number; className?: string }

/** Ảnh đại diện: ảnh tải lên, hoặc hình vẽ theo mã; không tải được thì hiện chữ cái đầu. */
export function Avatar({ seed, name, size = 32, className = '' }: AvatarProps) {
    const value = seed || 'Default';
    const source = isImage(value) ? value : `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(value)}`;
    const [failed, setFailed] = useState('');
    const letter = (name || value).trim().charAt(0).toLocaleUpperCase('vi') || '?';
    if (failed === source) {
        return <span className={`avatar avatar-letter ${className}`} aria-hidden="true"
            style={{ width: size, height: size, fontSize: size * 0.44, '--avatar-hue': hue(name || value) } as React.CSSProperties}>{letter}</span>;
    }
    return <img className={`avatar ${className}`} src={source} alt="" width={size} height={size} loading="lazy" onError={() => setFailed(source)} />;
}
