import React from 'react';
import { Novel, User, ForumPost, SystemEvent, HomeFeed } from '../types';
import { calculateUserLevel } from '../utils/levelHelper';
import { getReadingProgress } from '../utils/readingProgress';
import '../styles/hero-motion.css';
import '../styles/home.css';
import { publishedChapterCount } from '../utils/novelSummary';

// ================= MONOCHROME PROFESSIONAL SVG ICONS =================
const Icons = {
    Tag: () => (
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path>
            <line x1="7" y1="7" x2="7.01" y2="7"></line>
        </svg>
    ),
    History: () => (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <polyline points="12 6 12 12 16 14"></polyline>
        </svg>
    ),
    Sparkles: () => (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3l1.912 5.813a2 2 0 001.275 1.275L21 12l-5.813 1.912a2 2 0 00-1.275 1.275L12 21l-1.912-5.813a2 2 0 00-1.275-1.275L3 12l5.813-1.912a2 2 0 001.275-1.275L12 3z"></path>
        </svg>
    ),
    Flame: () => (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8.5 14.5A2.5 2.5 0 0011 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 11-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 002.5 2.5z"></path>
        </svg>
    ),
    Book: () => (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
        </svg>
    ),
    Star: ({ filled }: { filled?: boolean }) => (
        <svg viewBox="0 0 24 24" width="13" height="13" fill={filled !== false ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
        </svg>
    ),
    Eye: () => (
        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
            <circle cx="12" cy="12" r="3"></circle>
        </svg>
    ),
    User: () => (
        <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
            <circle cx="12" cy="7" r="4"></circle>
        </svg>
    ),
    Trophy: () => (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path>
            <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path>
            <path d="M4 22h16"></path>
            <path d="M10 14.66V17c0 .55-.45 1-1 1H7v4h10v-4h-2c-.55 0-1-.45-1-1v-2.34"></path>
            <path d="M18 4H6v7a6 6 0 0 0 12 0V4z"></path>
        </svg>
    ),
    Crown: () => (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 4l3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14"></path>
        </svg>
    ),
    Comment: () => (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
        </svg>
    ),
    Bookmark: ({ filled }: { filled?: boolean }) => (
        <svg viewBox="0 0 24 24" width="12" height="12" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
        </svg>
    ),
    ArrowRight: () => (
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="5" y1="12" x2="19" y2="12"></line>
            <polyline points="12 5 19 12 12 19"></polyline>
        </svg>
    ),
    Close: () => (
        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
    ),
    Clock: () => (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <polyline points="12 6 12 12 16 14"></polyline>
        </svg>
    ),
    ChevronLeft: () => (
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6"></polyline>
        </svg>
    ),
    ChevronRight: () => (
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="9 18 15 12 9 6"></polyline>
        </svg>
    ),
    TrendingUp: () => (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
            <polyline points="17 6 23 6 23 12"></polyline>
        </svg>
    ),
    Feather: () => (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"></path>
            <line x1="16" y1="8" x2="2" y2="22"></line>
            <line x1="17.5" y1="15" x2="9" y2="15"></line>
        </svg>
    ),
    Quote: () => (
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"></path>
            <path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z"></path>
        </svg>
    ),
    Zap: () => (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
        </svg>
    ),
    CheckCircle: () => (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
            <polyline points="22 4 12 14.01 9 11.01"></polyline>
        </svg>
    ),
    Compass: () => (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"></polygon>
        </svg>
    ),
    MessageSquare: () => (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
        </svg>
    ),
    Layers: () => (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
            <polyline points="2 17 12 22 22 17"></polyline>
            <polyline points="2 12 12 17 22 12"></polyline>
        </svg>
    ),
    Activity: () => (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
        </svg>
    ),
    PenTool: () => (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 19l7-7 3 3-7 7-3-3z"></path>
            <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"></path>
            <path d="M2 2l7.586 7.586"></path>
            <circle cx="11" cy="11" r="2"></circle>
        </svg>
    ),
    Shield: () => (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
        </svg>
    ),
    BarChart: () => (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="20" x2="12" y2="10"></line>
            <line x1="18" y1="20" x2="18" y2="4"></line>
            <line x1="6" y1="20" x2="6" y2="16"></line>
        </svg>
    ),
    Grid: () => (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7" height="7"></rect>
            <rect x="14" y="3" width="7" height="7"></rect>
            <rect x="14" y="14" width="7" height="7"></rect>
            <rect x="3" y="14" width="7" height="7"></rect>
        </svg>
    ),
    FolderPlus: () => (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
            <line x1="12" y1="11" x2="12" y2="17"></line>
            <line x1="9" y1="14" x2="15" y2="14"></line>
        </svg>
    ),
    Heart: () => (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
        </svg>
    ),
    Sword: () => (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14.5 17.5L3 6V3h3l11.5 11.5"></path>
            <path d="M13 19l6-6"></path>
            <path d="M16 16l4 4"></path>
            <path d="M19 21l2-2"></path>
        </svg>
    ),
    RefreshCw: () => (
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="23 4 23 10 17 10"></polyline>
            <polyline points="1 20 1 14 7 14"></polyline>
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
        </svg>
    ),
    Coffee: () => (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 8h1a4 4 0 0 1 0 8h-1"></path>
            <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"></path>
            <line x1="6" y1="1" x2="6" y2="4"></line>
            <line x1="10" y1="1" x2="10" y2="4"></line>
            <line x1="14" y1="1" x2="14" y2="4"></line>
        </svg>
    ),
    Pause: () => (
        <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true">
            <rect x="6" y="4" width="4" height="16" rx="1" />
            <rect x="14" y="4" width="4" height="16" rx="1" />
        </svg>
    ),
    Play: () => (
        <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" stroke="none">
            <polygon points="5 3 19 12 5 21 5 3"></polygon>
        </svg>
    )
};

interface ReadingHistoryItem {
    novelId: number;
    novelTitle: string;
    novelCover: string;
    chapterIndex: number;
    chapterTitle: string;
}

interface HomeProps {
    feed?: HomeFeed | null;
    progressRevision?: number;
    novels: Novel[];
    currentUser: User | null;
    activeNovelId: number | null;
    setActiveNovelId: (id: number | null) => void;
    currentView: string;
    setCurrentView: (view: string) => void;
    filterGenre: string;
    setFilterGenre: (genre: string) => void;
    filterType: string;
    setFilterType: (type: string) => void;
    selectedTags: string[];
    setSelectedTags: (tags: string[]) => void;
    filterStatus: string;
    setFilterStatus: (status: string) => void;
    filterSort: string;
    setFilterSort: (sort: string) => void;
    searchQuery: string;
    setSearchQuery: (query: string) => void;
    activeBannerId: number | null;
    setActiveBannerId: (id: number | null) => void;
    genres: string[];
    setLoginModalOpen: (open: boolean) => void;
    startReading: (novelId: number, chapterIndex: number) => void;
    toggleBookmark: (id: number) => void;
    computeAverageStars: (id: number) => string;
    announcements: any[];
    openNovelDetail: (id: number) => void;
    filterDrawerOpen: boolean;
    setFilterDrawerOpen: (open: boolean) => void;
    handleGenreClick: (genre: string) => void;
    handleTagClick: (tag: string) => void;
    forumPosts: ForumPost[];
    setActiveForumPostId: (id: number | null) => void;
    latestComments: any[];
    latestReviews: any[];
    events: SystemEvent[];
    setActiveEventId: (id: number | null) => void;
    wibuRanking: any[];
}

export default function Home({
    feed,
    progressRevision,
    novels,
    currentUser,
    setActiveNovelId,
    setCurrentView,
    filterGenre,
    setFilterGenre,
    filterType,
    setFilterType,
    selectedTags,
    setSelectedTags,
    filterStatus,
    setFilterStatus,
    filterSort,
    setFilterSort,
    searchQuery,
    setSearchQuery,
    activeBannerId,
    genres,
    setLoginModalOpen,
    startReading,
    toggleBookmark,
    computeAverageStars,
    announcements,
    openNovelDetail,
    filterDrawerOpen,
    setFilterDrawerOpen,
    handleGenreClick,
    handleTagClick,
    forumPosts,
    setActiveForumPostId,
    latestComments,
    latestReviews,
    events,
    setActiveEventId,
    wibuRanking
}: HomeProps) {
    const [readingHistory, setReadingHistory] = React.useState<ReadingHistoryItem[]>([]);
    
    const activeEvents = React.useMemo(() => {
        return events ? events.filter(ev => ev.status === 'active') : [];
    }, [events]);
    const [currentEventIdx, setCurrentEventIdx] = React.useState(0);

    React.useEffect(() => {
        setCurrentEventIdx(0);
    }, [activeEvents.length]);

    React.useEffect(() => {
        if (activeEvents.length <= 1) return;
        const interval = setInterval(() => {
            setCurrentEventIdx(prev => (prev + 1) % activeEvents.length);
        }, 5000);
        return () => clearInterval(interval);
    }, [activeEvents]);

    const heroNovels = React.useMemo(() => {
        const publishedNovels = novels.filter(n => (n.chapters || []).some(ch => ch.status === 'published'));
        if (publishedNovels.length === 0) return [];

        let list: Novel[] = [];
        if (activeBannerId) {
            const pinned = publishedNovels.find(n => n.id === activeBannerId);
            if (pinned) list.push(pinned);
        }

        const topByReads = [...publishedNovels]
            .filter(n => !list.some(x => x.id === n.id))
            .sort((a, b) => (parseInt(String(b.reads)) || 0) - (parseInt(String(a.reads)) || 0));

        list = [...list, ...topByReads].slice(0, 5);
        return list;
    }, [novels, activeBannerId]);

    const [heroIdx, setHeroIdx] = React.useState(0);
    const [isHeroHovered, setIsHeroHovered] = React.useState(false);
    const [isHeroFocused, setIsHeroFocused] = React.useState(false);
    const [isHeroMotionPaused, setIsHeroMotionPaused] = React.useState(false);
    const [prefersReducedMotion, setPrefersReducedMotion] = React.useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const [isDocumentVisible, setIsDocumentVisible] = React.useState(() => !document.hidden);
    const [isHeroInView, setIsHeroInView] = React.useState(true);
    const heroRef = React.useRef<HTMLDivElement>(null);
    const isHeroPaused = isHeroHovered || isHeroFocused || isHeroMotionPaused || prefersReducedMotion || !isDocumentVisible || !isHeroInView;

    React.useEffect(() => {
        const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
        const updateMotion = () => setPrefersReducedMotion(motion.matches);
        const updateVisibility = () => setIsDocumentVisible(!document.hidden);
        motion.addEventListener('change', updateMotion);
        document.addEventListener('visibilitychange', updateVisibility);
        return () => {
            motion.removeEventListener('change', updateMotion);
            document.removeEventListener('visibilitychange', updateVisibility);
        };
    }, []);

    React.useEffect(() => {
        if (!heroRef.current) return;
        const observer = new IntersectionObserver(([entry]) => setIsHeroInView(entry.isIntersecting), { threshold: 0 });
        observer.observe(heroRef.current);
        return () => observer.disconnect();
    }, [heroNovels.length]);

    React.useEffect(() => {
        setHeroIdx(index => index < heroNovels.length ? index : 0);
    }, [heroNovels.length]);

    React.useEffect(() => {
        const historyKey = currentUser ? `mugen_reading_history_${currentUser.username}` : 'mugen_reading_history_guest';
        try {
            const raw = localStorage.getItem(historyKey);
            const history = raw ? JSON.parse(raw) : [];
            setReadingHistory(Array.isArray(history) ? history : []);
        } catch (err) {
            console.error("Load reading history error:", err);
        }
    }, [currentUser, progressRevision, novels]);

    const deleteHistoryItem = (e: React.MouseEvent, novelId: number) => {
        e.stopPropagation();
        const historyKey = currentUser ? `mugen_reading_history_${currentUser.username}` : 'mugen_reading_history_guest';
        try {
            const updatedHistory = readingHistory.filter(item => item.novelId !== novelId);
            setReadingHistory(updatedHistory);
            localStorage.setItem(historyKey, JSON.stringify(updatedHistory));
        } catch (err) {
            console.error("Delete reading history error:", err);
        }
    };

    const oneshotNovels = React.useMemo(() => {
        const published = novels.filter(n => n.type === 'oneshot' && (n.chapters || []).some(ch => ch.status === 'published'));
        return [...published].sort((a, b) => (parseInt(String(b.reads)) || 0) - (parseInt(String(a.reads)) || 0)).slice(0, 5);
    }, [novels]);

    const recommendedNovels = React.useMemo(() => {
        const published = novels.filter(n => (n.chapters || []).some(ch => ch.status === 'published'));
        if (published.length === 0) return [];

        const interestedGenres = new Set<string>();
        const interestedTags = new Set<string>();
        const interactedNovelIds = new Set<number>();

        if (currentUser && currentUser.bookmarks) {
            currentUser.bookmarks.forEach(id => {
                interactedNovelIds.add(id);
                const n = novels.find(x => x.id === id);
                if (n) {
                    if (n.genre) interestedGenres.add(n.genre);
                    n.tags?.forEach(t => interestedTags.add(t));
                }
            });
        }

        readingHistory.forEach(item => {
            interactedNovelIds.add(item.novelId);
            const n = novels.find(x => x.id === item.novelId);
            if (n) {
                if (n.genre) interestedGenres.add(n.genre);
                n.tags?.forEach(t => interestedTags.add(t));
            }
        });

        if (interestedGenres.size === 0 && interestedTags.size === 0) {
            // General discovery already has a shelf; personalize only with real reading signals.
            return [];
        }

        const scored = published
            .filter(n => !interactedNovelIds.has(n.id))
            .map(n => {
                let score = 0;
                if (n.genre && interestedGenres.has(n.genre)) {
                    score += 3;
                }
                n.tags?.forEach(t => {
                    if (interestedTags.has(t)) score += 1;
                });
                const stars = parseFloat(computeAverageStars(n.id)) || 0;
                score += stars * 0.5;

                return { novel: n, score };
            });

        const sorted = scored.sort((a, b) => b.score - a.score).map(x => x.novel);

        if (sorted.length < 5) {
            const remainder = published.filter(n => !interactedNovelIds.has(n.id) && !sorted.some(x => x.id === n.id));
            const filled = [...sorted, ...remainder.sort((a, b) => (parseInt(String(b.reads)) || 0) - (parseInt(String(a.reads)) || 0))];
            return filled.slice(0, 5);
        }

        return sorted.slice(0, 5);
    }, [novels, currentUser, readingHistory, computeAverageStars]);

    // Tab state for Interactive Discovery Hub and Sidebar Rankings
    const [activeDiscoveryTab, setActiveDiscoveryTab] = React.useState<'trending' | 'newest' | 'top-rated' | 'oneshot' | 'completed'>('trending');
    const [showAllDiscovery, setShowAllDiscovery] = React.useState<boolean>(false);
    const [activeRankingTab, setActiveRankingTab] = React.useState<'reads' | 'stars' | 'bookmarks'>('reads');
    const [activeFeedbackTab, setActiveFeedbackTab] = React.useState<'comments' | 'reviews'>('comments');

    const scrollToDiscoveryHub = () => {
        const el = document.getElementById('interactive-discovery-hub');
        if (el) {
            el.scrollIntoView({ behavior: prefersReducedMotion ? 'instant' : 'smooth', block: 'start' });
        }
    };

    const filteredPublishedNovels = React.useMemo(() => {
        const publishedNovels = novels.filter(novel => (novel.chapters || []).some(ch => ch.status === 'published'));
        return publishedNovels.filter(novel => {
            if (filterGenre && filterGenre !== 'Tất cả') {
                const novelGenres = (novel.genre || '').split(',').map(g => g.trim().toLowerCase());
                const novelTags = (novel.tags || []).map(t => t.toLowerCase());
                const targetGenre = filterGenre.toLowerCase();
                if (!novelGenres.includes(targetGenre) && !novelTags.includes(targetGenre)) return false;
            }
            if (filterType && filterType !== 'all' && novel.type !== filterType) {
                return false;
            }
            if (filterStatus && filterStatus !== 'all') {
                if (filterStatus === 'completed' && novel.status !== 'completed') return false;
                if (filterStatus === 'ongoing' && novel.status === 'completed') return false;
            }
            if (selectedTags && selectedTags.length > 0) {
                const novelTagsLower = (novel.tags || []).map(t => t.toLowerCase());
                const genreLower = (novel.genre || '').toLowerCase();
                const hasMatchingTag = selectedTags.some(tag => {
                    const tl = tag.toLowerCase();
                    return novelTagsLower.includes(tl) || genreLower.includes(tl);
                });
                if (!hasMatchingTag) return false;
            }
            return true;
        });
    }, [novels, filterGenre, filterType, filterStatus, selectedTags]);

    const trendingNovels = React.useMemo(() => {
        if (feed) return feed.sections["trending"].map(id => novels.find(novel => novel.id === id)).filter((novel): novel is Novel => Boolean(novel));
        return [...filteredPublishedNovels].sort((a, b) => (parseInt(String(b.reads)) || 0) - (parseInt(String(a.reads)) || 0)).slice(0, 10);
    }, [filteredPublishedNovels, feed]);

    const newestNovels = React.useMemo(() => {
        if (feed) return feed.sections["newest"].map(id => novels.find(novel => novel.id === id)).filter((novel): novel is Novel => Boolean(novel));
        return [...filteredPublishedNovels].sort((a, b) => b.id - a.id).slice(0, 10);
    }, [filteredPublishedNovels, feed]);

    const topRatedNovels = React.useMemo(() => {
        if (feed) return feed.sections["top-rated"].map(id => novels.find(novel => novel.id === id)).filter((novel): novel is Novel => Boolean(novel));
        return [...filteredPublishedNovels].sort((a, b) => {
            const starsA = parseFloat(computeAverageStars(a.id)) || 0;
            const starsB = parseFloat(computeAverageStars(b.id)) || 0;
            if (starsB !== starsA) return starsB - starsA;
            return (parseInt(String(b.reads)) || 0) - (parseInt(String(a.reads)) || 0);
        }).slice(0, 10);
    }, [filteredPublishedNovels, computeAverageStars, feed]);

    const completedNovels = React.useMemo(() => {
        if (feed) return feed.sections["completed"].map(id => novels.find(novel => novel.id === id)).filter((novel): novel is Novel => Boolean(novel));
        return [...filteredPublishedNovels]
            .filter(novel => novel.status === 'completed')
            .sort((a, b) => (parseInt(String(b.reads)) || 0) - (parseInt(String(a.reads)) || 0))
            .slice(0, 10);
    }, [filteredPublishedNovels, feed]);

    const oneshotFilteredNovels = React.useMemo(() => {
        if (feed) return feed.sections["oneshot"].map(id => novels.find(novel => novel.id === id)).filter((novel): novel is Novel => Boolean(novel));
        return [...filteredPublishedNovels]
            .filter(novel => novel.type === 'oneshot')
            .sort((a, b) => (parseInt(String(b.reads)) || 0) - (parseInt(String(a.reads)) || 0))
            .slice(0, 10);
    }, [filteredPublishedNovels, feed]);

    const discoveryNovels = {
        trending: trendingNovels,
        newest: newestNovels,
        'top-rated': topRatedNovels,
        oneshot: oneshotFilteredNovels,
        completed: completedNovels,
    }[activeDiscoveryTab];
    const visibleDiscoveryCount = Math.min(discoveryNovels.length, showAllDiscovery ? 10 : 5);

    // Live Chapter Feed: newly published chapters across novels
    const latestChapters = React.useMemo(() => {
        if (feed) return feed.recent.flatMap(chapter => { const novel = novels.find(item => item.id === chapter.novel_id); return novel ? [{novel, chapter, chapterIndex: chapter.publishedIndex || 0, timeAgo: chapter.date || 'Gần đây'}] : []; });
        const items: Array<{
            novel: Novel;
            chapter: any;
            chapterIndex: number;
            timeAgo: string;
        }> = [];

        novels.forEach(novel => {
            const pubChs = (novel.chapters || []).map((ch, idx) => ({ ch, idx })).filter(x => x.ch.status === 'published');
            if (pubChs.length > 0) {
                const last = pubChs[pubChs.length - 1];
                items.push({
                    novel,
                    chapter: last.ch,
                    chapterIndex: last.idx,
                    timeAgo: last.ch.date || (last.ch.created_at ? last.ch.created_at.split('T')[0] : 'Gần đây')
                });
            }
        });

        items.sort((a, b) => (b.chapter.id || 0) - (a.chapter.id || 0));
        return items.slice(0, 6);
    }, [novels, feed]);

    // Spotlight Novel for Literary Bento
    const spotlightNovel = React.useMemo(() => {
        const published = novels.filter(n => (n.chapters || []).some(ch => ch.status === 'published') && n.summary && n.summary.length > 40);
        if (published.length === 0) return novels[0] || null;
        return published.length > 1 ? published[1] : published[0];
    }, [novels]);

    // Active author spotlight
    const authorSpotlight = React.useMemo(() => {
        if (!wibuRanking || wibuRanking.length === 0) return null;
        const author = wibuRanking.find(u => (u.roles || []).includes('author')) || wibuRanking[0];
        return author;
    }, [wibuRanking]);

    // Hot forum topics
    const hotForumPosts = React.useMemo(() => {
        if (!forumPosts || forumPosts.length === 0) return [];
        return [...forumPosts]
            .sort((a, b) => ((b.comments_count || 0) + (b.likes_count || 0)) - ((a.comments_count || 0) + (a.likes_count || 0)))
            .slice(0, 3);
    }, [forumPosts]);

    // Dynamic Daily Refreshed Themed Collections
    const [themeRotationOffset, setThemeRotationOffset] = React.useState(0);

    const todayDateString = React.useMemo(() => {
        const d = new Date();
        const day = String(d.getDate()).padStart(2, '0');
        const month = String(d.getMonth() + 1).padStart(2, '0');
        return `${day}/${month}`;
    }, []);

    const dailyThemedCollections = React.useMemo(() => {
        const d = new Date();
        const dayOfYear = Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / (1000 * 60 * 60 * 24));
        const baseSeed = (dayOfYear + themeRotationOffset) % 8;

        const allThemes = [
            {
                id: 'isekai-fantasy',
                title: 'Dị giới khởi nguyên',
                badge: 'Isekai • Fantasy',
                desc: 'Hành trình chuyển sinh, khai phá thế giới ma pháp kỳ bí và xây dựng huyền thoại từ con số 0.',
                iconName: 'Sword' as const,
                filterGenre: 'Isekai',
                filterType: 'all',
                filterStatus: 'all',
                matcher: (n: Novel) => n.genre === 'Isekai' || n.genre === 'Fantasy' || (n.tags && n.tags.some(t => ['isekai', 'fantasy', 'dị giới', 'chuyển sinh'].includes(t.toLowerCase())))
            },
            {
                id: 'romance-sliceoflife',
                title: 'Thanh xuân & ngọt ngào',
                badge: 'Romance • Đời thường',
                desc: 'Những rung động tinh khôi dưới mái trường và mẩu chuyện thường nhật ấm áp xoa dịu tâm hồn.',
                iconName: 'Heart' as const,
                filterGenre: 'Romance',
                filterType: 'all',
                filterStatus: 'all',
                matcher: (n: Novel) => n.genre === 'Romance' || n.genre === 'Slice of Life' || (n.tags && n.tags.some(t => ['romance', 'slice of life', 'học đường', 'hài hước'].includes(t.toLowerCase())))
            },
            {
                id: 'completed-masterpieces',
                title: 'Đại kết cục hoàn hảo',
                badge: 'Đã hoàn thành',
                desc: 'Thưởng thức trọn vẹn từ mở đầu đến kết thúc hoàn mỹ, không lo drop hay mòn mỏi chờ chương.',
                iconName: 'Crown' as const,
                filterGenre: 'Tất cả',
                filterType: 'all',
                filterStatus: 'completed',
                matcher: (n: Novel) => n.status === 'completed'
            },
            {
                id: 'oneshot-spotlight',
                title: 'Siêu phẩm oneshot',
                badge: 'Truyện ngắn',
                desc: 'Những áng văn tinh túy, giàu cảm xúc cô đọng trọn vẹn trong một chương duy nhất.',
                iconName: 'Zap' as const,
                filterGenre: 'Tất cả',
                filterType: 'oneshot',
                filterStatus: 'all',
                matcher: (n: Novel) => n.type === 'oneshot' || publishedChapterCount(n) === 1
            },
            {
                id: 'adventure-action',
                title: 'Hành trình vô tận',
                badge: 'Phiêu lưu • Hành động',
                desc: 'Vượt qua hiểm nguy, thám hiểm di tích cổ đại và đối đầu những quái thú huyền thoại.',
                iconName: 'Compass' as const,
                filterGenre: 'Phiêu lưu',
                filterType: 'all',
                filterStatus: 'all',
                matcher: (n: Novel) => n.genre === 'Phiêu lưu' || n.genre === 'Sci-Fi' || (n.tags && n.tags.some(t => ['phiêu lưu', 'action', 'hành động', 'sci-fi', 'thám hiểm'].includes(t.toLowerCase())))
            },
            {
                id: 'mystery-investigation',
                title: 'Mê cung trí tuệ',
                badge: 'Trinh thám • Bí ẩn',
                desc: 'Những vụ án hóc búa, suy luận sắc bén và những nút thắt cốt truyện không thể đoán trước.',
                iconName: 'Shield' as const,
                filterGenre: 'Trinh thám',
                filterType: 'all',
                filterStatus: 'all',
                matcher: (n: Novel) => n.genre === 'Trinh thám' || (n.tags && n.tags.some(t => ['trinh thám', 'mystery', 'bí ẩn', 'drama', 'suy luận'].includes(t.toLowerCase())))
            },
            {
                id: 'healing-gourmet',
                title: 'Trạm dừng chữa lành',
                badge: 'Ẩm thực • Thư giãn',
                desc: 'Hương vị ẩm thực mê hoặc và những câu chuyện nhẹ nhàng giúp xua tan mọi âu lo mệt mỏi.',
                iconName: 'Coffee' as const,
                filterGenre: 'Cooking',
                filterType: 'all',
                filterStatus: 'all',
                matcher: (n: Novel) => n.genre === 'Cooking' || n.genre === 'Slice of Life' || (n.tags && n.tags.some(t => ['cooking', 'ẩm thực', 'đời thường', 'hài hước', 'chữa lành'].includes(t.toLowerCase())))
            },
            {
                id: 'hot-sensations',
                title: 'Tâm điểm thịnh hành',
                badge: 'Xu hướng độc giả',
                desc: 'Các bộ truyện được cộng đồng đón đọc và bàn luận sôi nổi nhất những ngày qua.',
                iconName: 'Flame' as const,
                filterGenre: 'Tất cả',
                filterType: 'all',
                filterStatus: 'all',
                matcher: (n: Novel) => (parseInt(String(n.reads)) || 0) > 0
            }
        ];

        // Rotate themes deterministically for today
        const orderedThemes = [];
        for (let i = 0; i < allThemes.length; i++) {
            orderedThemes.push(allThemes[(baseSeed + i) % allThemes.length]);
        }

        // Attach matching novels to each theme
        const themesWithNovels = orderedThemes.map(theme => {
            const matched = novels.filter(theme.matcher);
            // Rotate preview covers deterministically by today's date
            const rotatedNovels = [...matched].sort((a, b) => {
                const seedA = (a.id * 17 + dayOfYear) % 100;
                const seedB = (b.id * 17 + dayOfYear) % 100;
                return seedB - seedA;
            });
            return {
                ...theme,
                novels: rotatedNovels,
                count: matched.length
            };
        });

        const validThemes = themesWithNovels.filter(t => t.count > 0);
        if (validThemes.length >= 4) {
            return validThemes.slice(0, 4);
        }

        return themesWithNovels.slice(0, 4);
    }, [novels, themeRotationOffset]);

    const renderThemeIcon = (name: string) => {
        switch (name) {
            case 'Sword': return <Icons.Sword />;
            case 'Heart': return <Icons.Heart />;
            case 'Crown': return <Icons.Crown />;
            case 'Zap': return <Icons.Zap />;
            case 'Compass': return <Icons.Compass />;
            case 'Shield': return <Icons.Shield />;
            case 'Coffee': return <Icons.Coffee />;
            case 'Flame': return <Icons.Flame />;
            default: return <Icons.Book />;
        }
    };

    // Rising Gems (Tân binh triển vọng)
    const risingGems = React.useMemo(() => {
        const published = novels.filter(n => (n.chapters || []).some(ch => ch.status === 'published'));
        return [...published]
            .filter(n => n.id !== spotlightNovel?.id)
            .sort((a, b) => {
                const starsA = parseFloat(computeAverageStars(a.id)) || 0;
                const starsB = parseFloat(computeAverageStars(b.id)) || 0;
                if (starsB !== starsA) return starsB - starsA;
                return (b.id || 0) - (a.id || 0);
            })
            .slice(0, 4);
    }, [novels, spotlightNovel, computeAverageStars]);

    // Genre & Tag Discovery Counts
    const genreDiscoveryCounts = React.useMemo(() => {
        if (feed) return feed.genres.map(item => ({ name: item.genre, count: Number(item.count) })).filter(item => item.count > 0).slice(0, 12);
        const standardList = ['Isekai', 'Fantasy', 'Romance', 'Slice of Life', 'Sci-Fi', 'Hài hước', 'Học đường', 'Trinh thám', 'Phiêu lưu', 'Cooking', 'Mecha', 'Drama'];
        const allList = Array.from(new Set([...standardList, ...(genres || [])]));
        return allList.map(g => {
            const count = novels.filter(n => n.genre === g || (n.tags && n.tags.some(t => t.toLowerCase() === g.toLowerCase()))).length;
            return { name: g, count };
        }).filter(item => item.count > 0).slice(0, 12);
    }, [genres, novels, feed]);

    // Multi-criteria sidebar rankings
    const sidebarRankings = React.useMemo(() => {
        if (feed?.rankings) return (feed.rankings[activeRankingTab] || []).map(id => novels.find(n => n.id === id)).filter((novel): novel is Novel => Boolean(novel));
        const published = novels.filter(n => (n.chapters || []).some(ch => ch.status === 'published'));
        if (activeRankingTab === 'stars') {
            return [...published].sort((a, b) => {
                const sA = parseFloat(computeAverageStars(a.id)) || 0;
                const sB = parseFloat(computeAverageStars(b.id)) || 0;
                if (sB !== sA) return sB - sA;
                return (parseInt(String(b.reads)) || 0) - (parseInt(String(a.reads)) || 0);
            }).slice(0, 5);
        }
        if (activeRankingTab === 'bookmarks') {
            return [...published].sort((a, b) => (b.bookmarksCount || b.bookmarks_count || 0) - (a.bookmarksCount || a.bookmarks_count || 0)).slice(0, 5);
        }
        // default: reads
        return [...published].sort((a, b) => (parseInt(String(b.reads)) || 0) - (parseInt(String(a.reads)) || 0)).slice(0, 5);
    }, [novels, activeRankingTab, computeAverageStars, feed]);

    // Platform Pulse stats
    const platformStats = React.useMemo(() => {
        if (feed) return feed.stats;
        const totalNovels = novels.length;
        let totalChapters = 0;
        let totalReads = 0;
        novels.forEach(n => {
            totalChapters += (n.chapters || []).filter(c => c.status === 'published').length;
            totalReads += parseInt(String(n.reads)) || 0;
        });
        return { totalNovels, totalChapters, totalReads };
    }, [novels, feed]);

    // Render helper for Novel Card 2.5
    const renderNovelCard = (novel: Novel) => {
        const isSaved = currentUser && currentUser.bookmarks && currentUser.bookmarks.includes(novel.id);
        const stars = computeAverageStars(novel.id);
        const historyItem = readingHistory.find(h => h.novelId === novel.id);
        const publishedChapters = (novel.chapters || []).filter(c => c.status === 'published');
        const hasChapters = publishedChapters.length > 0;
        const targetChapterIdx = historyItem ? historyItem.chapterIndex : 0;

        return (
            <article key={novel.id} className="novel-card-v2">
                <div className="novel-cover-wrapper-v2">
                    <a className="home-novel-cover-link" href={`#/novel/${novel.id}`} aria-label={`Chi tiết: ${novel.title}`}>
                        <img
                            src={novel.cover || '/assets/default_novel_cover.png'}
                            alt=""
                            className="novel-cover-img-v2"
                            loading="lazy"
                            onError={event => {
                                if (event.currentTarget.getAttribute('src') !== '/assets/default_novel_cover.png') {
                                    event.currentTarget.src = '/assets/default_novel_cover.png';
                                }
                            }}
                        />
                        <div className="novel-badges-overlay">
                            <span className="novel-badge-status">
                                {novel.status === 'completed' ? 'Hoàn thành' : novel.status === 'paused' ? 'Tạm ngưng' : novel.status === 'suspended' ? 'Đã khóa' : 'Đang ra'}
                            </span>
                            <span className="novel-badge-format">
                                {novel.type === 'oneshot' ? 'Oneshot' : 'Series'}
                            </span>
                        </div>

                        <span className="novel-badge-chapters">
                            <Icons.Book /> {publishedChapterCount(novel)} ch
                        </span>
                    </a>

                    {hasChapters && (
                        <div className="novel-card-quick-read-overlay">
                            <button
                                className="quick-read-btn-pill"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    startReading(novel.id, targetChapterIdx);
                                }}
                                title={historyItem ? `Đọc tiếp: ${historyItem.chapterTitle || `Chương ${targetChapterIdx + 1}`}` : 'Bắt đầu đọc'}
                                aria-label={`${historyItem ? 'Đọc tiếp' : 'Đọc ngay'}: ${novel.title}`}
                            >
                                <Icons.Play />
                                <span>{historyItem ? `Đọc tiếp C.${targetChapterIdx + 1}` : 'Đọc ngay'}</span>
                            </button>
                        </div>
                    )}
                </div>

                <div className="novel-info-block-v2">
                    <h4 className="novel-card-title-v2" title={novel.title}>
                        <a href={`#/novel/${novel.id}`}>{novel.title}</a>
                    </h4>
                    
                    <div className="novel-card-author-v2">
                        <Icons.User />
                        <span>{novel.author || novel.author_name || "Ẩn danh"}</span>
                    </div>

                    <div className="novel-card-tags-v2">
                        {(novel.tags || []).slice(0, 2).map(t => {
                            const isTagSelected = selectedTags.includes(t);
                            return (
                                <button
                                    type="button"
                                    key={t}
                                    className={`novel-tag-pill-v2 ${isTagSelected ? 'active' : ''}`}
                                    aria-pressed={isTagSelected}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleTagClick(t);
                                        scrollToDiscoveryHub();
                                    }}
                                    title={`Lọc theo thẻ #${t}`}
                                    style={{ cursor: 'pointer' }}
                                >
                                    #{t}
                                </button>
                            );
                        })}
                    </div>

                    <div className="novel-card-meta-v2">
                        <div className="novel-card-stats-group">
                            <span className="novel-card-rating-v2">
                                <Icons.Star /> {stars === 'N/A' ? 'N/A' : stars}
                            </span>
                            <span className="novel-card-reads-v2">
                                <Icons.Eye /> {Number(novel.reads).toLocaleString()}
                            </span>
                        </div>

                        {currentUser && (
                            <button
                                className={`novel-bookmark-btn-v2 ${isSaved ? 'saved' : ''}`}
                                onClick={(e) => { e.stopPropagation(); toggleBookmark(novel.id); }}
                                title={isSaved ? 'Xóa khỏi tủ sách' : 'Lưu vào tủ sách'}
                                aria-label={`${isSaved ? 'Xóa khỏi tủ sách' : 'Lưu vào tủ sách'}: ${novel.title}`}
                                aria-pressed={Boolean(isSaved)}
                            >
                                <Icons.Bookmark filled={Boolean(isSaved)} />
                                <span>{isSaved ? 'Đã lưu' : 'Lưu tủ'}</span>
                            </button>
                        )}
                    </div>
                </div>
            </article>
        );
    };

    const hasActiveHomeFilter = (filterGenre && filterGenre !== 'Tất cả') || (filterType && filterType !== 'all') || (filterStatus && filterStatus !== 'all') || (selectedTags && selectedTags.length > 0);

    const clearAllHomeFilters = () => {
        setFilterGenre('Tất cả');
        setFilterType('all');
        setFilterStatus('all');
        setSelectedTags([]);
        setActiveDiscoveryTab('trending');
        setShowAllDiscovery(false);
    };

    return (
        <div className="page-view active home-page">
            
            {/* Full-width featured banner, with quieter decoration and the original carousel */}
            {heroNovels.length > 0 && (() => {
                const currentHero = heroNovels[heroIdx] || heroNovels[0];
                const isHeroSaved = currentUser && currentUser.bookmarks && currentUser.bookmarks.includes(currentHero.id);
                const heroPublishedChapters = (currentHero.chapters || []).filter(ch => ch.status === 'published');
                const firstChapter = heroPublishedChapters[0];
                const heroHistoryItem = readingHistory.find(h => h.novelId === currentHero.id);
                const heroSavedProgress = getReadingProgress(currentUser?.username, currentHero);
                const heroResumeIdx = heroSavedProgress?.chapterIndex ?? heroHistoryItem?.chapterIndex ?? 0;
                const hasHeroProgress = Boolean(heroSavedProgress || heroHistoryItem);

                return (
                    <div 
                        ref={heroRef}
                        className={`featured-banner ${isHeroPaused ? 'hero-motion-paused' : ''}`}
                        role="region"
                        aria-label="Tác phẩm đề cử"
                        onPointerEnter={event => { if (event.pointerType === 'mouse') setIsHeroHovered(true); }}
                        onPointerLeave={event => { if (event.pointerType === 'mouse') setIsHeroHovered(false); }}
                        onFocusCapture={() => setIsHeroFocused(true)}
                        onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setIsHeroFocused(false); }}
                    >
                        <div key={`scene-${currentHero.id}`} className="featured-bg-cover hero-motion-loop" style={{ backgroundImage: `url(${currentHero.cover})` }} aria-hidden="true" />
                        <div className="featured-overlay-ambient" aria-hidden="true" />
                        <div className="featured-banner-content" key={currentHero.id}>
                            <div className="featured-info">
                                <div className="featured-badges-row">
                                    <span className="hero-editorial-badge">
                                        <Icons.Sparkles /> Đề cử #{heroIdx + 1}
                                    </span>
                                    {(currentHero.genre || '').split(',').map(genre => genre.trim()).filter(Boolean).map(genre => (
                                        <button
                                            key={genre}
                                            type="button"
                                            className="hero-pill-tag clickable"
                                            onClick={() => {
                                                setFilterGenre(genre);
                                                scrollToDiscoveryHub();
                                            }}
                                            title={`Lọc thể loại ${genre}`}
                                        >
                                            {genre}
                                        </button>
                                    ))}
                                </div>

                                <h1 title={currentHero.title}>
                                    <a href={`#/novel/${currentHero.id}`}>{currentHero.title}</a>
                                </h1>

                                <p className="featured-desc">
                                    {currentHero.summary || "Một tác phẩm hấp dẫn đang được cộng đồng độc giả MugenBunko quan tâm theo dõi."}
                                </p>

                                <div className="featured-meta">
                                    <span className="featured-meta-item">
                                        <Icons.User /> <strong>{currentHero.author || currentHero.author_name || "Ẩn danh"}</strong>
                                    </span>
                                    <span className="meta-sep">•</span>
                                    <span className="featured-meta-item">
                                        <Icons.Book /> {publishedChapterCount(currentHero)} chương
                                    </span>
                                </div>

                                <div className="featured-actions-row">
                                    <button 
                                        className="hero-primary-cta-btn" 
                                        onClick={() => {
                                            if (firstChapter) {
                                                startReading(currentHero.id, heroResumeIdx);
                                            } else {
                                                openNovelDetail(currentHero.id);
                                            }
                                        }}
                                    >
                                        <Icons.Play /> {hasHeroProgress ? `Đọc tiếp C.${heroResumeIdx + 1}` : 'Đọc ngay'}
                                    </button>

                                    <button 
                                        className="hero-secondary-cta-btn" 
                                        onClick={() => openNovelDetail(currentHero.id)}
                                    >
                                        <Icons.ArrowRight /> Chi tiết tác phẩm
                                    </button>

                                    {currentUser && (
                                        <button 
                                            className={`hero-bookmark-cta-btn ${isHeroSaved ? 'saved' : ''}`}
                                            onClick={(e) => { e.stopPropagation(); toggleBookmark(currentHero.id); }}
                                            aria-pressed={Boolean(isHeroSaved)}
                                            aria-label={isHeroSaved ? "Xóa khỏi tủ sách" : "Lưu vào tủ sách"}
                                            title={isHeroSaved ? "Xóa khỏi tủ sách" : "Lưu vào tủ sách"}
                                        >
                                            <Icons.Bookmark filled={Boolean(isHeroSaved)} />
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Original cover showcase, without the extra glow and ribbon */}
                            <a className="featured-cover-showcase" href={`#/novel/${currentHero.id}`} aria-label={`Chi tiết tác phẩm ${currentHero.title}`}>
                                <div className="hero-book-float hero-motion-loop">
                                  <div className="hero-book-wrapper">
                                    <div className="hero-book-cover">
                                        <img src={currentHero.cover || '/assets/default_novel_cover.png'} alt={currentHero.title} onError={event => {
                                            if (!event.currentTarget.src.endsWith('/assets/default_novel_cover.png')) event.currentTarget.src = '/assets/default_novel_cover.png';
                                        }} />
                                    </div>
                                  </div>
                                </div>
                            </a>
                        </div>

                        {/* Interactive Thumbnail Strip & Carousel Controls */}
                        <div className="hero-bottom-bar">
                                {heroNovels.length > 1 && <div className="hero-thumb-strip">
                                    {heroNovels.map((n, idx) => (
                                        <button
                                            key={n.id}
                                            className={`hero-thumb-item ${idx === heroIdx ? 'active' : ''}`}
                                            onClick={() => setHeroIdx(idx)}
                                            aria-pressed={idx === heroIdx}
                                            title={n.title}
                                        >
                                            <img src={n.cover} alt={n.title} className="hero-thumb-img" />
                                            <div className="hero-thumb-meta">
                                                <span className="hero-thumb-title">{n.title}</span>
                                            </div>
                                        </button>
                                    ))}
                                </div>}

                                <div className="hero-carousel-controls">
                                    {heroNovels.length > 1 && !prefersReducedMotion && <button
                                        type="button"
                                        className="hero-arrow-btn hero-motion-toggle"
                                        onClick={() => setIsHeroMotionPaused(paused => !paused)}
                                        aria-pressed={isHeroMotionPaused}
                                        aria-label={isHeroMotionPaused ? 'Tiếp tục chuyển động banner' : 'Tạm dừng chuyển động banner'}
                                        title={isHeroMotionPaused ? 'Tiếp tục chuyển động' : 'Tạm dừng chuyển động'}
                                    >{isHeroMotionPaused ? <Icons.Play /> : <Icons.Pause />}</button>}
                                    {heroNovels.length > 1 && <>
                                    <button 
                                        className="hero-arrow-btn" 
                                        onClick={() => setHeroIdx(prev => (prev - 1 + heroNovels.length) % heroNovels.length)}
                                        title="Tác phẩm trước"
                                    >
                                        <Icons.ChevronLeft />
                                    </button>
                                    <div className="hero-carousel-dots">
                                        {heroNovels.map((n, idx) => (
                                            <button 
                                                key={n.id}
                                                className={`hero-dot-btn ${idx === heroIdx ? 'active' : ''}`}
                                                onClick={() => setHeroIdx(idx)}
                                                aria-label={`Xem đề cử ${idx + 1}: ${n.title}`}
                                                aria-pressed={idx === heroIdx}
                                                title={n.title}
                                            />
                                        ))}
                                    </div>
                                    <button 
                                        className="hero-arrow-btn" 
                                        onClick={() => setHeroIdx(prev => (prev + 1) % heroNovels.length)}
                                        title="Tác phẩm tiếp theo"
                                    >
                                        <Icons.ChevronRight />
                                    </button>
                                    </>}
                                </div>
                        </div>

                        {/* Auto-advance visual progress bar */}
                        {heroNovels.length > 1 && (
                            <div className="hero-progress-bar-track" aria-hidden="true">
                                <div
                                    key={currentHero.id}
                                    className={`hero-progress-bar-fill ${isHeroPaused ? 'paused' : ''}`}
                                    onAnimationEnd={event => {
                                        if (event.animationName === 'heroSlideProgress') setHeroIdx(index => (index + 1) % heroNovels.length);
                                    }}
                                />
                            </div>
                        )}
                    </div>
                );
            })()}

            {/* 2. QUICK DISCOVERY & TRENDING BAR (MONOCHROME REFINED + LIVE FILTER) */}
            <div className="home-discovery-bar">
                <div className="discovery-genres-row" role="group" aria-label="Lọc theo thể loại">
                    <button
                        className={`discovery-genre-pill ${!filterGenre || filterGenre === 'Tất cả' ? 'active' : ''}`}
                        aria-pressed={!filterGenre || filterGenre === 'Tất cả'}
                        onClick={() => {
                            setFilterGenre('Tất cả');
                            scrollToDiscoveryHub();
                        }}
                    >
                        <Icons.Compass /> Tất cả
                    </button>
                    {genres.slice(0, 10).map(genre => (
                        <button
                            key={genre}
                            className={`discovery-genre-pill ${filterGenre === genre ? 'active' : ''}`}
                            aria-pressed={filterGenre === genre}
                            onClick={() => {
                                setFilterGenre(filterGenre === genre ? 'Tất cả' : genre);
                                scrollToDiscoveryHub();
                            }}
                        >
                            {genre}
                        </button>
                    ))}
                </div>

                <div className="discovery-tags-row">
                    <div className="discovery-tags-list">
                        <span className="discovery-tags-label">
                            <Icons.Tag /> Xu hướng:
                        </span>
                        {['Isekai', 'Chuyển sinh', 'Romance', 'Hài hước', 'Slice of Life', 'Học đường', 'Trinh thám'].map(tag => {
                            const isSelected = selectedTags.includes(tag);
                            return (
                                <button
                                    key={tag}
                                    className={`discovery-tag-item ${isSelected ? 'active' : ''}`}
                                    aria-pressed={isSelected}
                                    onClick={() => {
                                        handleTagClick(tag);
                                        scrollToDiscoveryHub();
                                    }}
                                >
                                    #{tag}
                                </button>
                            );
                        })}
                        {hasActiveHomeFilter && (
                            <button
                                className="discovery-clear-filter-btn"
                                onClick={clearAllHomeFilters}
                                title="Xóa toàn bộ bộ lọc đang chọn"
                            >
                                <Icons.Close /> Xóa lọc
                            </button>
                        )}
                    </div>

                    <a
                        className="discovery-all-link"
                        href="#/explore"
                    >
                        <span>Khám phá toàn bộ thư viện</span>
                        <Icons.ArrowRight />
                    </a>
                </div>
            </div>

            {/* 3. MAIN DISCOVERY 2-COLUMN LAYOUT */}
            <div className="discovery-layout">
                
                {/* LEFT MAIN COLUMN */}
                <div className="main-column" style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
                    
                    {/* BENTO READING HUB ("Tiếp tục đọc dở & góc thống kê") */}
                    <div className={`reading-hub-bento-grid ${readingHistory.length > 0 ? 'has-split' : ''}`}>
                        {readingHistory.length > 0 ? (
                            <div className="reading-history-card-bento">
                                <div className="reading-history-header-v2" style={{ justifyContent: 'space-between' }}>
                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                                        <Icons.History />
                                        <span>Tiếp tục đọc dở</span>
                                    </span>
                                    <span style={{ fontSize: '0.72rem', fontWeight: 500, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                                        Chạm để mở chương đang đọc
                                    </span>
                                </div>
                                <div className="reading-history-grid-v2">
                                    {readingHistory.slice(0, 4).map((item, idx) => {
                                        const n = novels.find(x => x.id === item.novelId);
                                        const pubChs = n?.chapters?.filter(ch => ch.status === 'published') || [];
                                        const total = n ? publishedChapterCount(n) || 1 : pubChs.length || 1;
                                        const saved = n ? getReadingProgress(currentUser?.username, n) : null;
                                        const resumeIndex = saved?.chapterIndex ?? item.chapterIndex;
                                        const readCount = saved?.completedChapterIds.length || 0;
                                        const pct = Math.max(5, Math.min(100, Math.round(((readCount || (resumeIndex + 1)) / total) * 100)));

                                        return (
                                            <div
                                                key={idx}
                                                className="reading-history-item-v2"
                                                onClick={() => startReading(item.novelId, resumeIndex)}
                                            >
                                                <img
                                                    src={item.novelCover}
                                                    alt={item.novelTitle}
                                                    className="reading-history-cover-v2"
                                                />
                                                <div className="reading-history-info-v2">
                                                    <h4 className="reading-history-title-v2" title={item.novelTitle}>
                                                        {item.novelTitle}
                                                    </h4>
                                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                                                        <span className="reading-history-chapter-v2" title={item.chapterTitle}>
                                                            {item.chapterTitle || `Chương ${resumeIndex + 1}`}
                                                        </span>
                                                        <span style={{ fontSize: '0.66rem', fontWeight: 700, color: 'var(--text-main)', flexShrink: 0 }}>
                                                            {pct}%
                                                        </span>
                                                    </div>
                                                    <div style={{ width: '100%', height: '4px', background: 'var(--border-color)', borderRadius: '2px', marginTop: '3px', overflow: 'hidden' }}>
                                                        <div style={{ width: `${pct}%`, height: '100%', background: 'var(--sakura-fill)', transition: 'width 0.3s ease' }} title={`Đã đọc ${pct}%`}></div>
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={(e) => deleteHistoryItem(e, item.novelId)}
                                                    title="Xóa khỏi lịch sử đọc"
                                                    className="reading-history-del-btn"
                                                >
                                                    <Icons.Close />
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        ) : (
                            <div className="reading-history-card-bento" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', background: 'var(--bg-card)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                    <div style={{ display: 'inline-flex', padding: '10px', background: 'var(--bg-base)', borderRadius: '8px', border: '1px solid var(--border-color)', color: 'var(--text-main)', flexShrink: 0 }}>
                                        <Icons.Book />
                                    </div>
                                    <div>
                                        <h4 style={{ fontSize: '0.92rem', fontWeight: 700, margin: '0 0 3px 0', color: 'var(--text-main)' }}>Bắt đầu hành trình đọc sách</h4>
                                        <p style={{ fontSize: '0.78rem', margin: 0, color: 'var(--text-muted)' }}>Khám phá tác phẩm yêu thích và hệ thống sẽ tự động lưu lại vị trí chương đọc dở của bạn.</p>
                                    </div>
                                </div>
                                <button
                                    className="reading-glance-cta-btn"
                                    onClick={() => setCurrentView('explore')}
                                    style={{ flexShrink: 0, padding: '7px 16px', fontSize: '0.78rem', whiteSpace: 'nowrap' }}
                                >
                                    <Icons.Compass /> Khám phá ngay
                                </button>
                            </div>
                        )}

                        {/* Reading Glance Mini Widget */}
                        {readingHistory.length > 0 && (
                            <div className="reading-glance-card">
                                <div className="reading-glance-watermark">読書</div>
                                <div>
                                    <div className="reading-glance-header">
                                        <Icons.Bookmark filled={true} />
                                        <span>Góc đọc của bạn</span>
                                    </div>
                                    <div className="reading-glance-stats">
                                        <div className="reading-glance-stat-item">
                                            <span className="reading-glance-stat-num">{currentUser?.bookmarks?.length || 0}</span>
                                            <span className="reading-glance-stat-label">Truyện trong tủ</span>
                                        </div>
                                        <div className="reading-glance-stat-item">
                                            <span className="reading-glance-stat-num">{readingHistory.length}</span>
                                            <span className="reading-glance-stat-label">Bộ đang theo dõi</span>
                                        </div>
                                    </div>
                                </div>
                                {currentUser ? (
                                    <button
                                        className="reading-glance-cta-btn"
                                        onClick={() => setCurrentView('library')}
                                    >
                                        <Icons.Book /> Vào tủ sách cá nhân
                                    </button>
                                ) : (
                                    <button
                                        className="reading-glance-cta-btn"
                                        onClick={() => setLoginModalOpen(true)}
                                    >
                                        <Icons.User /> Đăng nhập để đồng bộ tủ sách
                                    </button>
                                )}
                            </div>
                        )}
                    </div>

                    {/* ACTIVE SYSTEM EVENT BANNER */}
                    {activeEvents.length > 0 && (() => {
                        const activeEv = activeEvents[currentEventIdx] || activeEvents[0];
                        if (!activeEv) return null;
                        return (
                            <div
                                className="home-event-banner-v2"
                                onClick={() => {
                                    setActiveEventId(activeEv.id);
                                    setCurrentView('event-detail');
                                }}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '36px', height: '36px', borderRadius: '8px', background: 'var(--bg-base)', color: 'var(--text-main)', border: '1px solid var(--border-color)' }}>
                                        <Icons.Sparkles />
                                    </div>
                                    <div key={activeEv.id} style={{ animation: 'fadeSlideIn 0.3s ease-out' }}>
                                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '2px' }}>
                                            <span style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                                Sự kiện {activeEvents.length > 1 && `(${currentEventIdx + 1}/${activeEvents.length})`}
                                            </span>
                                        </div>
                                        <h4 style={{ fontSize: '0.92rem', fontWeight: 700, margin: '0 0 2px 0', color: 'var(--text-main)' }}>
                                            {activeEv.title}
                                        </h4>
                                        <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', margin: 0 }}>
                                            {activeEv.description || activeEv.content || ""}
                                        </p>
                                    </div>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexShrink: 0 }}>
                                    {activeEvents.length > 1 && (
                                        <div className="home-event-dots" onClick={(e) => e.stopPropagation()} style={{ display: 'flex', gap: '5px' }}>
                                            {activeEvents.map((_, dotIdx) => (
                                                <span
                                                    key={dotIdx}
                                                    onClick={() => setCurrentEventIdx(dotIdx)}
                                                    className={`home-event-dot ${currentEventIdx === dotIdx ? 'active' : ''}`}
                                                    style={{ width: '6px', height: '6px', borderRadius: '50%', background: currentEventIdx === dotIdx ? 'var(--text-main)' : 'var(--border-color)', cursor: 'pointer', transition: 'all 0.2s' }}
                                                />
                                            ))}
                                        </div>
                                    )}
                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-main)' }}>
                                        Chi tiết <Icons.ArrowRight />
                                    </span>
                                </div>
                            </div>
                        );
                    })()}

                    {/* SECTION: LIVE CHAPTER FEED ("Chương mới cập nhật") */}
                    {latestChapters.length > 0 && (
                        <div className="live-chapters-card">
                            <div className="live-chapters-header">
                                <h3 className="live-chapters-title">
                                    <span className="live-pulse-dot" />
                                    <Icons.Zap />
                                    <span>Chương mới cập nhật</span>
                                </h3>
                                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                                    Cập nhật liên tục từ các tác giả
                                </span>
                            </div>

                            <div className="live-chapters-grid">
                                {latestChapters.map((item, idx) => (
                                    <div
                                        key={idx}
                                        className="live-chapter-item"
                                        onClick={() => startReading(item.novel.id, item.chapterIndex)}
                                        title={`Đọc ${item.chapter.title}`}
                                    >
                                        <div className="live-chapter-cover-wrap" onClick={(e) => { e.stopPropagation(); openNovelDetail(item.novel.id); }}>
                                            <img
                                                src={item.novel.cover}
                                                alt={item.novel.title}
                                                className="live-chapter-cover"
                                            />
                                            <span className="live-chapter-num-pill">C.{item.chapterIndex + 1}</span>
                                        </div>
                                        <div className="live-chapter-info">
                                            <div className="live-chapter-novel-title">{item.novel.title}</div>
                                            <div className="live-chapter-name">{item.chapter.title || `Chương ${item.chapterIndex + 1}`}</div>
                                            <div className="live-chapter-meta">
                                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                                    <Icons.User /> {item.novel.author || item.novel.author_name || "Ẩn danh"}
                                                </span>
                                                <span className="live-chapter-time">{item.timeAgo}</span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* SECTION: PERSONALIZED RECOMMENDATIONS (IF AVAILABLE) */}
                    {recommendedNovels.length > 0 && (
                        <div>
                            <div className="home-section-header">
                                <h2 className="home-section-title">
                                    <span className="section-icon-mono"><Icons.Sparkles /></span>
                                    <span>Dành riêng cho bạn</span>
                                </h2>
                                <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                                    Dựa trên sở thích đọc của bạn
                                </span>
                            </div>
                            <div className="novel-grid home-novel-grid">
                                {recommendedNovels.slice(0, 5).map(renderNovelCard)}
                            </div>
                        </div>
                    )}

                    {/* SECTION: INTERACTIVE DISCOVERY HUB (TABBED SHOWCASE + LIVE FILTERING) */}
                    <section id="interactive-discovery-hub" className="interactive-discovery-hub" aria-labelledby="home-discovery-title">
                        <div className="home-section-header">
                            <h2 id="home-discovery-title" className="home-section-title">
                                <span className="section-icon-mono"><Icons.Compass /></span>
                                Khám phá truyện
                            </h2>
                            <span className="home-discovery-count" role="status" aria-live="polite" aria-atomic="true">
                                {visibleDiscoveryCount > 0 ? `Đang xem ${visibleDiscoveryCount} tác phẩm` : 'Chưa có tác phẩm phù hợp'}
                            </span>
                        </div>
                        <div className="discovery-tabs-header">
                            <div className="discovery-tabs-nav" role="group" aria-label="Chọn danh mục truyện">
                                <button
                                    className={`discovery-tab-btn ${activeDiscoveryTab === 'trending' ? 'active' : ''}`}
                                    aria-pressed={activeDiscoveryTab === 'trending'}
                                    onClick={() => setActiveDiscoveryTab('trending')}
                                >
                                    <Icons.Flame /> Thịnh hành
                                </button>
                                <button
                                    className={`discovery-tab-btn ${activeDiscoveryTab === 'newest' ? 'active' : ''}`}
                                    aria-pressed={activeDiscoveryTab === 'newest'}
                                    onClick={() => setActiveDiscoveryTab('newest')}
                                >
                                    <Icons.Clock /> Mới nhất
                                </button>
                                <button
                                    className={`discovery-tab-btn ${activeDiscoveryTab === 'top-rated' ? 'active' : ''}`}
                                    aria-pressed={activeDiscoveryTab === 'top-rated'}
                                    onClick={() => setActiveDiscoveryTab('top-rated')}
                                >
                                    <Icons.Star /> Đánh giá cao
                                </button>
                                <button
                                    className={`discovery-tab-btn ${activeDiscoveryTab === 'oneshot' ? 'active' : ''}`}
                                    aria-pressed={activeDiscoveryTab === 'oneshot'}
                                    onClick={() => setActiveDiscoveryTab('oneshot')}
                                >
                                    <Icons.Book /> Truyện ngắn
                                </button>
                                <button
                                    className={`discovery-tab-btn ${activeDiscoveryTab === 'completed' ? 'active' : ''}`}
                                    aria-pressed={activeDiscoveryTab === 'completed'}
                                    onClick={() => setActiveDiscoveryTab('completed')}
                                >
                                    <Icons.CheckCircle /> Hoàn thành
                                </button>
                            </div>

                            <div className="home-discovery-actions">
                                {discoveryNovels.length > 5 && (
                                    <button
                                        className="outline-btn small"
                                        aria-expanded={showAllDiscovery}
                                        aria-controls="home-discovery-grid"
                                        onClick={() => setShowAllDiscovery(prev => !prev)}
                                        style={{ borderRadius: '20px', padding: '4px 12px', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                                    >
                                        <span>{showAllDiscovery ? 'Thu gọn' : `Xem thêm (${Math.min(discoveryNovels.length, 10) - 5})`}</span>
                                    </button>
                                )}
                                <button
                                    className="outline-btn small"
                                    onClick={() => {
                                        if (activeDiscoveryTab === 'oneshot') setFilterType('oneshot');
                                        else if (activeDiscoveryTab === 'completed') setFilterStatus('completed');
                                        else if (activeDiscoveryTab === 'top-rated') setFilterSort('rating');
                                        else if (activeDiscoveryTab === 'newest') setFilterSort('newest');
                                        setCurrentView('explore');
                                    }}
                                    style={{ borderRadius: '20px', padding: '4px 12px', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                                >
                                    <span>Xem tất cả</span>
                                    <Icons.ArrowRight />
                                </button>
                            </div>
                        </div>

                        {hasActiveHomeFilter && (
                            <div className="discovery-active-filter-banner">
                                <div className="discovery-active-filter-chips">
                                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>Đang lọc:</span>
                                    {filterGenre && filterGenre !== 'Tất cả' && (
                                        <button className="active-filter-chip" onClick={() => setFilterGenre('Tất cả')} aria-label={`Bỏ lọc thể loại ${filterGenre}`}>
                                            Thể loại: {filterGenre} <Icons.Close />
                                        </button>
                                    )}
                                    {filterType && filterType !== 'all' && (
                                        <button className="active-filter-chip" onClick={() => setFilterType('all')} aria-label="Bỏ lọc định dạng">
                                            Định dạng: {filterType === 'oneshot' ? 'Oneshot' : 'Series'} <Icons.Close />
                                        </button>
                                    )}
                                    {filterStatus && filterStatus !== 'all' && (
                                        <button className="active-filter-chip" onClick={() => setFilterStatus('all')} aria-label="Bỏ lọc trạng thái">
                                            Trạng thái: {filterStatus === 'completed' ? 'Hoàn thành' : 'Đang ra'} <Icons.Close />
                                        </button>
                                    )}
                                    {selectedTags.map(t => (
                                        <button key={t} className="active-filter-chip" onClick={() => handleTagClick(t)} aria-label={`Bỏ lọc thẻ ${t}`}>
                                            #{t} <Icons.Close />
                                        </button>
                                    ))}
                                </div>
                                <button className="discovery-clear-filter-btn" onClick={clearAllHomeFilters}>
                                    Đặt lại mặc định
                                </button>
                            </div>
                        )}

                        <div id="home-discovery-grid" className="novel-grid home-novel-grid">
                            {(() => {
                                if (discoveryNovels.length === 0) {
                                    return (
                                        <div style={{ color: 'var(--text-muted)', fontSize: '0.88rem', padding: '32px 16px', textAlign: 'center', gridColumn: '1 / -1', background: 'var(--bg-card)', border: '1px dashed var(--border-color)', borderRadius: 'var(--border-radius-md)' }}>
                                            <div style={{ marginBottom: '8px' }}>Chưa có tác phẩm phù hợp với bộ lọc trong danh mục này.</div>
                                            <button className="outline-btn small" onClick={clearAllHomeFilters}>
                                                {hasActiveHomeFilter ? 'Xóa bộ lọc để xem tất cả' : 'Xem truyện thịnh hành'}
                                            </button>
                                        </div>
                                    );
                                }
                                return discoveryNovels.slice(0, visibleDiscoveryCount).map(renderNovelCard);
                            })()}
                        </div>
                    </section>

                    {/* SECTION: LITERARY SPOTLIGHT & AUTHOR CARD */}
                    <div className="literary-spotlight-bento">
                        {/* Literary Quote / Story Excerpt */}
                        <div className="literary-quote-card" onClick={() => spotlightNovel && openNovelDetail(spotlightNovel.id)} style={{ cursor: spotlightNovel ? 'pointer' : 'default' }}>
                            <div className="literary-quote-watermark">言葉</div>
                            <div>
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '10px' }}>
                                    <Icons.Quote /> Trích đoạn truyền cảm hứng
                                </div>
                                <p className="literary-quote-content">
                                    {spotlightNovel?.summary
                                        ? `"${spotlightNovel.summary.slice(0, 140)}..."`
                                        : `"Một tác phẩm hay không kết thúc khi trang sách khép lại, mà bắt đầu sống dậy trong trí tưởng tượng của mỗi người đọc."`}
                                </p>
                            </div>
                            <div className="literary-quote-author">
                                <Icons.Book />
                                <span>{spotlightNovel ? spotlightNovel.title : 'Tuyển tập MugenBunko'}</span>
                                <span>•</span>
                                <span>{spotlightNovel?.author || spotlightNovel?.author_name || 'Tác giả Mugen'}</span>
                            </div>
                        </div>

                        {/* Author Spotlight */}
                        <div className="author-spotlight-card">
                            <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '10px' }}>
                                    <Icons.Feather /> Tác giả tiêu điểm
                                </div>
                                <div className="author-spotlight-header">
                                    {authorSpotlight && (
                                        <img
                                            src={authorSpotlight.avatarSeed && (authorSpotlight.avatarSeed.startsWith('http') || authorSpotlight.avatarSeed.startsWith('/uploads') || authorSpotlight.avatarSeed.startsWith('data:'))
                                                ? authorSpotlight.avatarSeed
                                                : `https://api.dicebear.com/7.x/adventurer/svg?seed=${authorSpotlight.avatarSeed || 'Default'}`}
                                            alt={authorSpotlight.username}
                                            className="author-spotlight-avatar"
                                        />
                                    )}
                                    <div className="author-spotlight-info">
                                        <span className="author-spotlight-name">@{authorSpotlight?.username || 'mugen_author'}</span>
                                        <span className="author-spotlight-badge">
                                            <Icons.Crown /> {calculateUserLevel(authorSpotlight?.xp || 0).tierName}
                                        </span>
                                    </div>
                                </div>
                                <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', margin: '0 0 12px 0', lineHeight: 1.4 }}>
                                    {authorSpotlight?.bio || 'Tác giả tích cực sáng tác trên MugenBunko với nhiều tác phẩm được cộng đồng yêu mến.'}
                                </p>
                            </div>
                            <button
                                className="reading-glance-cta-btn"
                                onClick={() => {
                                    if (authorSpotlight) {
                                        window.location.hash = `#/profile/${encodeURIComponent(authorSpotlight.username)}`;
                                    }
                                }}
                            >
                                <Icons.User /> Ghé thăm tác giả
                            </button>
                        </div>
                    </div>

                    {/* SECTION: THEMED BENTO COLLECTIONS (DAILY REFRESHED) */}
                    <div className="themed-collections-section">
                        <div className="themed-collections-header">
                            <h3 className="themed-collections-title">
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                                    <Icons.FolderPlus />
                                    <span>Tuyển tập chủ đề</span>
                                </span>
                                <span className="daily-refreshed-badge">
                                    <Icons.Clock /> Cập nhật ngày {todayDateString}
                                </span>
                            </h3>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <button
                                    className="outline-btn small"
                                    onClick={() => setThemeRotationOffset(prev => (prev + 4) % 8)}
                                    title="Đổi nhóm chủ đề tuyển chọn khác"
                                    style={{ borderRadius: '20px', padding: '3px 12px', fontSize: '0.74rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                                >
                                    <Icons.RefreshCw />
                                    <span>Đổi gợi ý</span>
                                </button>
                                <button
                                    className="outline-btn small"
                                    onClick={() => {
                                        clearAllHomeFilters();
                                        scrollToDiscoveryHub();
                                    }}
                                    style={{ borderRadius: '20px', padding: '3px 12px', fontSize: '0.74rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                                >
                                    <span>Tất cả</span>
                                    <Icons.ArrowRight />
                                </button>
                            </div>
                        </div>

                        <div className="themed-collections-grid">
                            {dailyThemedCollections.map(collection => (
                                <div
                                    key={collection.id}
                                    className="themed-collection-card"
                                    onClick={() => {
                                        if (collection.filterGenre) setFilterGenre(collection.filterGenre);
                                        if (collection.filterType) setFilterType(collection.filterType);
                                        if (collection.filterStatus) setFilterStatus(collection.filterStatus);
                                        if (collection.filterType === 'oneshot') setActiveDiscoveryTab('oneshot');
                                        else if (collection.filterStatus === 'completed') setActiveDiscoveryTab('completed');
                                        else setActiveDiscoveryTab('trending');
                                        scrollToDiscoveryHub();
                                    }}
                                >
                                    <div>
                                        <div className="themed-collection-tag-row">
                                            <span className="themed-collection-badge">{collection.badge}</span>
                                            <span className="themed-collection-count">
                                                <Icons.Book /> {collection.count} tác phẩm
                                            </span>
                                        </div>
                                        <h4 className="themed-collection-name">
                                            <span className="themed-title-icon">{renderThemeIcon(collection.iconName)}</span>
                                            <span>{collection.title}</span>
                                        </h4>
                                        <p className="themed-collection-desc">
                                            {collection.desc}
                                        </p>
                                    </div>
                                    <div className="themed-collection-footer">
                                        <div className="collection-cover-stack">
                                            {collection.novels.slice(0, 3).map((n, i) => (
                                                <img
                                                    key={n.id || i}
                                                    src={n.cover || 'assets/default_novel_cover.png'}
                                                    alt={n.title}
                                                    className="collection-cover-thumb"
                                                    onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                                                />
                                            ))}
                                            {collection.count === 0 && (
                                                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>Đang cập nhật thêm</span>
                                            )}
                                        </div>
                                        <span className="themed-collection-action">
                                            <span>Khám phá</span> <Icons.ArrowRight />
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* SECTION: RISING GEMS SHOWCASE */}
                    {risingGems.length > 0 && (
                        <div className="rising-gems-section">
                            <div className="rising-gems-header">
                                <h3 className="rising-gems-title">
                                    <Icons.Sparkles />
                                    <span>Tân binh triển vọng</span>
                                </h3>
                                <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Tác phẩm tiềm năng được cộng đồng đánh giá cao</span>
                            </div>

                            <div className="rising-gems-grid">
                                {risingGems.map(novel => {
                                    const stars = computeAverageStars(novel.id);
                                    return (
                                        <div
                                            key={novel.id}
                                            className="rising-gem-card"
                                            onClick={() => openNovelDetail(novel.id)}
                                        >
                                            <img
                                                src={novel.cover || 'assets/default_novel_cover.png'}
                                                alt={novel.title}
                                                className="rising-gem-cover"
                                                onError={(e) => { (e.target as HTMLImageElement).src = 'assets/default_novel_cover.png'; }}
                                            />
                                            <div className="rising-gem-body">
                                                <div>
                                                    <h4 className="rising-gem-title">{novel.title}</h4>
                                                    <div className="rising-gem-author">
                                                        <Icons.User />
                                                        <span>{novel.author || novel.author_name || 'Tác giả'}</span>
                                                    </div>
                                                    <p className="rising-gem-snippet">
                                                        {novel.summary || 'Tác phẩm mới đầy tiềm năng đang nhận được sự ủng hộ tích cực từ cộng đồng độc giả Mugen.'}
                                                    </p>
                                                </div>
                                                <div className="rising-gem-meta-row">
                                                    <span className="rising-gem-tag">{novel.genre || 'Light Novel'}</span>
                                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontWeight: 600, color: 'var(--text-main)' }}>
                                                        <Icons.Star filled /> {stars} ★
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* SECTION: COMMUNITY FORUM HIGHLIGHTS */}
                    <div className="forum-highlights-card">
                        <div className="forum-highlights-header">
                            <h3 className="forum-highlights-title">
                                <Icons.MessageSquare />
                                <span>Thảo luận sôi nổi</span>
                            </h3>
                            <button
                                className="outline-btn small"
                                onClick={() => setCurrentView('forum')}
                                style={{ borderRadius: '20px', padding: '3px 12px', fontSize: '0.74rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                            >
                                <span>Vào diễn đàn</span>
                                <Icons.ArrowRight />
                            </button>
                        </div>

                        <div>
                            {hotForumPosts.length > 0 ? (
                                hotForumPosts.map(post => (
                                    <div
                                        key={post.id}
                                        className="forum-thread-item"
                                        onClick={() => {
                                            setActiveForumPostId(post.id);
                                            setCurrentView('forum');
                                        }}
                                    >
                                        <div style={{ minWidth: 0, flex: 1 }}>
                                            <div className="forum-thread-title">{post.title}</div>
                                            <div className="forum-thread-meta">
                                                <span>@{post.author_username || 'anonym'}</span>
                                                <span>•</span>
                                                <span style={{ background: 'var(--bg-card)', padding: '1px 6px', borderRadius: '4px', border: '1px solid var(--border-color)' }}>
                                                    {post.category || 'Chung'}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="forum-thread-count">
                                            <Icons.Comment />
                                            <span>{post.comments_count || 0}</span>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                    <div
                                        className="forum-thread-item"
                                        onClick={() => setCurrentView('forum')}
                                    >
                                        <div style={{ minWidth: 0, flex: 1 }}>
                                            <div className="forum-thread-title">Góc thảo luận: Thể loại Isekai & xây dựng thế giới bạn yêu thích nhất?</div>
                                            <div className="forum-thread-meta">
                                                <span>@mugen_admin</span>
                                                <span>•</span>
                                                <span style={{ background: 'var(--bg-card)', padding: '1px 6px', borderRadius: '4px', border: '1px solid var(--border-color)' }}>
                                                    Thảo luận chung
                                                </span>
                                            </div>
                                        </div>
                                        <div className="forum-thread-count">
                                            <Icons.Comment />
                                            <span>Tham gia</span>
                                        </div>
                                    </div>
                                    <div
                                        className="forum-thread-item"
                                        onClick={() => setCurrentView('forum')}
                                    >
                                        <div style={{ minWidth: 0, flex: 1 }}>
                                            <div className="forum-thread-title">Góc chia sẻ kinh nghiệm sáng tác: Cách tạo nhịp truyện lôi cuốn cho chương đầu</div>
                                            <div className="forum-thread-meta">
                                                <span>@alice_writer</span>
                                                <span>•</span>
                                                <span style={{ background: 'var(--bg-card)', padding: '1px 6px', borderRadius: '4px', border: '1px solid var(--border-color)' }}>
                                                    Góc sáng tác
                                                </span>
                                            </div>
                                        </div>
                                        <div className="forum-thread-count">
                                            <Icons.Comment />
                                            <span>Tham gia</span>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* SECTION: GENRE & TAG DISCOVERY MATRIX */}
                    {genreDiscoveryCounts.length > 0 && (
                        <div className="genre-matrix-section">
                            <div className="genre-matrix-header">
                                <h3 className="genre-matrix-title">
                                    <Icons.Grid />
                                    <span>Bản đồ thể loại & xu hướng</span>
                                </h3>
                                <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Khám phá tác phẩm theo gu đọc của bạn</span>
                            </div>
                            <div className="genre-matrix-chips">
                                {genreDiscoveryCounts.map(item => (
                                    <button
                                        key={item.name}
                                        className={`genre-matrix-chip ${filterGenre === item.name ? 'active' : ''}`}
                                        onClick={() => {
                                            setFilterGenre(filterGenre === item.name ? 'Tất cả' : item.name);
                                            scrollToDiscoveryHub();
                                        }}
                                    >
                                        <span>#{item.name}</span>
                                        <span className="chip-count">{item.count}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* SECTION: AUTHOR STUDIO CALLOUT BANNER */}
                    <div className="author-callout-banner">
                        <div className="author-callout-watermark">筆</div>
                        <div className="author-callout-top">
                            <div>
                                <h3 className="author-callout-headline">
                                    Bạn có một câu chuyện muốn kể? Hãy cùng sáng tác với MugenBunko!
                                </h3>
                                <p className="author-callout-subtext">
                                    Nền tảng xuất bản Light Novel phi lợi nhuận hàng đầu Việt Nam. Mang ngòi bút và thế giới tưởng tượng của bạn đến với hàng chục ngàn độc giả chân chính.
                                </p>
                            </div>
                            <button
                                className="primary-btn"
                                onClick={() => {
                                    if (currentUser) {
                                        if (currentUser.roles?.includes('author') || currentUser.roles?.includes('admin') || currentUser.roles?.includes('moderator')) {
                                            setCurrentView('studio');
                                        } else {
                                            setCurrentView('profile');
                                        }
                                    } else {
                                        setLoginModalOpen(true);
                                    }
                                }}
                                style={{ borderRadius: '20px', padding: '9px 20px', fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap' }}
                            >
                                <Icons.PenTool />
                                <span>
                                    {currentUser
                                        ? (currentUser.roles?.includes('author') || currentUser.roles?.includes('admin') || currentUser.roles?.includes('moderator')
                                            ? 'Mở Studio tác giả'
                                            : 'Đăng ký làm tác giả')
                                        : 'Bắt đầu sáng tác ngay'}
                                </span>
                            </button>
                        </div>

                        <div className="author-callout-features">
                            <div className="author-callout-feature-item">
                                <div className="author-callout-feature-icon">
                                    <Icons.Feather />
                                </div>
                                <div className="author-callout-feature-text">
                                    <strong>Soạn thảo chuẩn mực</strong>
                                    <span>Trình soạn thảo tiện lợi, tự động lưu và hẹn giờ đăng chương.</span>
                                </div>
                            </div>

                            <div className="author-callout-feature-item">
                                <div className="author-callout-feature-icon">
                                    <Icons.Shield />
                                </div>
                                <div className="author-callout-feature-text">
                                    <strong>Tôn trọng tác quyền</strong>
                                    <span>Bản quyền 100% thuộc về bạn, môi trường sáng tác phi thương mại.</span>
                                </div>
                            </div>

                            <div className="author-callout-feature-item">
                                <div className="author-callout-feature-icon">
                                    <Icons.BarChart />
                                </div>
                                <div className="author-callout-feature-text">
                                    <strong>Thống kê trực quan</strong>
                                    <span>Theo dõi lượt đọc, tương tác nhận xét và tăng trưởng người theo dõi.</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* RIGHT SIDEBAR BENTO COLUMN */}
                <aside className="sidebar-column" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    
                    {/* BENTO 1: MULTI-CRITERIA BẢNG XẾP HẠNG (WITH MINI COVERS) */}
                    <div className="sidebar-bento-card">
                        <h3 className="sidebar-bento-title">
                            <span className="title-icon-mono"><Icons.Trophy /></span>
                            <span>Bảng xếp hạng</span>
                        </h3>

                        {/* Ranking Criterion Tabs */}
                        <div className="ranking-tabs-row">
                            <button
                                className={`ranking-tab-btn ${activeRankingTab === 'reads' ? 'active' : ''}`}
                                onClick={() => setActiveRankingTab('reads')}
                            >
                                Lượt đọc
                            </button>
                            <button
                                className={`ranking-tab-btn ${activeRankingTab === 'stars' ? 'active' : ''}`}
                                onClick={() => setActiveRankingTab('stars')}
                            >
                                Đánh giá
                            </button>
                            <button
                                className={`ranking-tab-btn ${activeRankingTab === 'bookmarks' ? 'active' : ''}`}
                                onClick={() => setActiveRankingTab('bookmarks')}
                            >
                                Lưu tủ
                            </button>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            {sidebarRankings.length === 0 ? (
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center', padding: '8px 0' }}>Chưa có tác phẩm nào.</div>
                            ) : (
                                sidebarRankings.map((novel, index) => {
                                    const rankClass = index === 0 ? 'rank-1' : index === 1 ? 'rank-2' : index === 2 ? 'rank-3' : '';
                                    const scoreText = activeRankingTab === 'stars'
                                        ? `${computeAverageStars(novel.id)} ★`
                                        : activeRankingTab === 'bookmarks'
                                        ? `${Number(novel.bookmarksCount || novel.bookmarks_count || 0).toLocaleString()} lưu`
                                        : `${Number(novel.reads).toLocaleString()} lượt đọc`;

                                    return (
                                        <div key={novel.id} className={`ranking-item-v2 ${index === 0 ? 'is-top-1' : ''}`} onClick={() => openNovelDetail(novel.id)}>
                                            <span className={`ranking-badge-v2 ${rankClass}`}>
                                                {index + 1}
                                            </span>
                                            <img
                                                src={novel.cover || 'assets/default_novel_cover.png'}
                                                alt={novel.title}
                                                className="ranking-cover-thumb-v2"
                                                loading="lazy"
                                            />
                                            <div className="ranking-info-v2">
                                                <div className="ranking-title-v2">{novel.title}</div>
                                                <div className="ranking-score-v2">
                                                    {activeRankingTab === 'stars' ? <Icons.Star /> : activeRankingTab === 'bookmarks' ? <Icons.Bookmark /> : <Icons.Eye />}
                                                    <span>{scoreText}</span>
                                                    {novel.genre && (
                                                        <>
                                                            <span>•</span>
                                                            <span>{novel.genre}</span>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>

                    {/* BENTO 2: CAO THỦ WIBU TUẦN */}
                    <div className="sidebar-bento-card">
                        <h3 className="sidebar-bento-title">
                            <span className="title-icon-mono"><Icons.Crown /></span>
                            <span>Cao thủ Wibu tuần</span>
                        </h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {(() => {
                                if (!wibuRanking || wibuRanking.length === 0) {
                                    return <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center', padding: '8px 0' }}>Chưa có cao thủ nào.</div>;
                                }
                                
                                return wibuRanking.slice(0, 5).map((user, index) => {
                                    const lvlInfo = calculateUserLevel(user.xp || 0);
                                    const rankClass = index === 0 ? 'rank-1' : index === 1 ? 'rank-2' : index === 2 ? 'rank-3' : '';
                                    const avatarSrc = user.avatarSeed && (user.avatarSeed.startsWith('http') || user.avatarSeed.startsWith('/uploads') || user.avatarSeed.startsWith('data:')) 
                                        ? user.avatarSeed 
                                        : `https://api.dicebear.com/7.x/adventurer/svg?seed=${user.avatarSeed || 'Default'}`;

                                    return (
                                        <div 
                                            key={user.id} 
                                            className="ranking-item-v2"
                                            onClick={() => {
                                                window.location.hash = `#/profile/${encodeURIComponent(user.username)}`;
                                            }}
                                        >
                                            <span className={`ranking-badge-v2 ${rankClass}`}>
                                                {index + 1}
                                            </span>
                                            <img 
                                                src={avatarSrc} 
                                                alt={user.username} 
                                                style={{ width: '28px', height: '28px', borderRadius: '50%', border: '1px solid var(--border-color)', objectFit: 'cover' }} 
                                            />
                                            <div className="ranking-info-v2">
                                                <div className="ranking-title-v2">@{user.username}</div>
                                                <div className="ranking-score-v2">
                                                    <span>{lvlInfo.tierName}</span>
                                                    <span>•</span>
                                                    <span>{Number(user.xp).toLocaleString()} XP</span>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                });
                            })()}
                        </div>
                    </div>

                    {/* STICKY BOTTOM SIDEBAR CLUSTER */}
                    <div className="sidebar-sticky-cluster">
                        {/* BENTO 3: NHỊP SỐNG NỀN TẢNG (PLATFORM PULSE) */}
                        <div className="sidebar-bento-card">
                            <h3 className="sidebar-bento-title">
                                <span className="title-icon-mono"><Icons.Activity /></span>
                                <span>Nhịp sống MugenBunko</span>
                            </h3>
                            <div className="platform-pulse-grid">
                                <div className="platform-pulse-box">
                                    <Icons.Book />
                                    <span className="platform-pulse-num">{platformStats.totalNovels}</span>
                                    <span className="platform-pulse-label">Tác phẩm</span>
                                </div>
                                <div className="platform-pulse-box">
                                    <Icons.Zap />
                                    <span className="platform-pulse-num">{platformStats.totalChapters}</span>
                                    <span className="platform-pulse-label">Chương sách</span>
                                </div>
                                <div className="platform-pulse-box">
                                    <Icons.Eye />
                                    <span className="platform-pulse-num">{Number(platformStats.totalReads).toLocaleString()}</span>
                                    <span className="platform-pulse-label">Lượt đọc</span>
                                </div>
                            </div>
                        </div>

                        {/* BENTO 4: Ý KIẾN & ĐÁNH GIÁ MỚI (UNIFIED TABBED BENTO) */}
                        <div className="sidebar-bento-card">
                            <h3 className="sidebar-bento-title">
                                <span className="title-icon-mono">
                                    {activeFeedbackTab === 'comments' ? <Icons.Comment /> : <Icons.Star />}
                                </span>
                                <span>Ý kiến & đánh giá mới</span>
                            </h3>

                            <div className="ranking-tabs-row">
                                <button
                                    className={`ranking-tab-btn ${activeFeedbackTab === 'comments' ? 'active' : ''}`}
                                    onClick={() => setActiveFeedbackTab('comments')}
                                >
                                    Bình luận ({latestComments ? latestComments.length : 0})
                                </button>
                                <button
                                    className={`ranking-tab-btn ${activeFeedbackTab === 'reviews' ? 'active' : ''}`}
                                    onClick={() => setActiveFeedbackTab('reviews')}
                                >
                                    Đánh giá ({latestReviews ? latestReviews.length : 0})
                                </button>
                            </div>

                            {activeFeedbackTab === 'comments' ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                    {latestComments && latestComments.length > 0 ? (
                                        latestComments.slice(0, 3).map((comment: any) => {
                                            const avatarSrc = comment.avatarSeed && (comment.avatarSeed.startsWith('http') || comment.avatarSeed.startsWith('/uploads') || comment.avatarSeed.startsWith('data:'))
                                                ? comment.avatarSeed
                                                : `https://api.dicebear.com/7.x/adventurer/svg?seed=${comment.avatarSeed || 'Default'}`;

                                            return (
                                                <div
                                                    key={comment.id}
                                                    onClick={() => openNovelDetail(comment.novelId)}
                                                    style={{
                                                        display: 'flex',
                                                        gap: '10px',
                                                        padding: '8px',
                                                        borderRadius: '6px',
                                                        cursor: 'pointer',
                                                        border: '1px dashed var(--border-color)',
                                                        background: 'var(--bg-base)',
                                                        transition: 'all 0.2s ease'
                                                    }}
                                                >
                                                    <img
                                                        src={avatarSrc}
                                                        alt={comment.displayname}
                                                        style={{ width: '26px', height: '26px', borderRadius: '50%', border: '1px solid var(--border-color)', objectFit: 'cover', marginTop: '2px', flexShrink: 0 }}
                                                    />
                                                    <div style={{ flex: 1, minWidth: 0 }}>
                                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                                                            <strong style={{ fontSize: '0.78rem', color: 'var(--text-main)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100px' }}>{comment.displayname}</strong>
                                                            <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>{comment.date ? comment.date.split(' ')[0] : ''}</span>
                                                        </div>
                                                        <p style={{
                                                            fontSize: '0.73rem',
                                                            color: 'var(--text-muted)',
                                                            margin: '3px 0',
                                                            display: '-webkit-box',
                                                            WebkitLineClamp: 2,
                                                            WebkitBoxOrient: 'vertical',
                                                            overflow: 'hidden',
                                                            textOverflow: 'ellipsis',
                                                            lineHeight: '1.35'
                                                        }}>
                                                            "{comment.text}"
                                                        </p>
                                                        <div style={{ fontSize: '0.66rem', color: 'var(--text-main)', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: '3px' }}>
                                                            <Icons.Book /> {comment.novelTitle}
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })
                                    ) : (
                                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center', padding: '8px 0' }}>Chưa có bình luận nào.</div>
                                    )}
                                </div>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                    {latestReviews && latestReviews.length > 0 ? (
                                        latestReviews.slice(0, 3).map((review: any) => {
                                            const avatarSrc = review.avatarSeed && (review.avatarSeed.startsWith('http') || review.avatarSeed.startsWith('/uploads') || review.avatarSeed.startsWith('data:'))
                                                ? review.avatarSeed
                                                : `https://api.dicebear.com/7.x/adventurer/svg?seed=${review.avatarSeed || 'Default'}`;

                                            return (
                                                <div
                                                    key={review.id}
                                                    onClick={() => openNovelDetail(review.novelId)}
                                                    style={{
                                                        display: 'flex',
                                                        gap: '10px',
                                                        padding: '8px',
                                                        borderRadius: '6px',
                                                        cursor: 'pointer',
                                                        border: '1px dashed var(--border-color)',
                                                        background: 'var(--bg-base)',
                                                        transition: 'all 0.2s ease'
                                                    }}
                                                >
                                                    <img
                                                        src={avatarSrc}
                                                        alt={review.username}
                                                        style={{ width: '26px', height: '26px', borderRadius: '50%', border: '1px solid var(--border-color)', objectFit: 'cover', marginTop: '2px', flexShrink: 0 }}
                                                    />
                                                    <div style={{ flex: 1, minWidth: 0 }}>
                                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                            <strong style={{ fontSize: '0.78rem', color: 'var(--text-main)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100px' }}>{review.username}</strong>
                                                            <span style={{ fontSize: '0.7rem', color: 'var(--text-main)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '2px' }}>
                                                                <Icons.Star /> {review.stars ? parseFloat(review.stars).toFixed(1) : '5.0'}
                                                            </span>
                                                        </div>
                                                        <p style={{
                                                            fontSize: '0.73rem',
                                                            color: 'var(--text-muted)',
                                                            margin: '3px 0',
                                                            display: '-webkit-box',
                                                            WebkitLineClamp: 2,
                                                            WebkitBoxOrient: 'vertical',
                                                            overflow: 'hidden',
                                                            textOverflow: 'ellipsis',
                                                            lineHeight: '1.35'
                                                        }}>
                                                            "{review.text}"
                                                        </p>
                                                        <div style={{ fontSize: '0.66rem', color: 'var(--text-main)', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: '3px' }}>
                                                            <Icons.Book /> {review.novelTitle}
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })
                                    ) : (
                                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center', padding: '8px 0' }}>Chưa có đánh giá nào.</div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </aside>
            </div>
        </div>
    );
}
