export interface LevelInfo {
    level: number;
    tierName: string;
    currentXpInTier: number;
    /** Bằng 0 khi đã ở cấp cao nhất. */
    nextTierXpNeeded: number;
    progressPercentage: number;
    className: string;
}

const TIERS = [
    { from: 0, name: 'Tập sự', className: 'unranked' },
    { from: 500, name: 'C', className: 'c' },
    { from: 2500, name: 'UC', className: 'uc' },
    { from: 12500, name: 'R', className: 'r' },
    { from: 62500, name: 'SR', className: 'sr' },
    { from: 625000, name: 'SSR', className: 'ssr' },
];

export function calculateUserLevel(totalXp: number | string): LevelInfo {
    const xp = Number(totalXp) || 0;
    const index = Math.max(0, TIERS.filter(tier => xp >= tier.from).length - 1);
    const { from, name, className } = TIERS[index];
    const currentXpInTier = xp - from;
    const nextTierXpNeeded = TIERS[index + 1] ? TIERS[index + 1].from - from : 0;
    return {
        level: index + 1, tierName: name, className, currentXpInTier, nextTierXpNeeded,
        progressPercentage: nextTierXpNeeded ? (currentXpInTier / nextTierXpNeeded) * 100 : 100,
    };
}

export const getTierName = (level: number | string): string => (TIERS[(Number(level) || 1) - 1] || TIERS[0]).name;
