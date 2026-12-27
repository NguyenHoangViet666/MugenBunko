import { useSession } from '../state/session';
import type { SystemEvent } from '../types';
import { useRemote } from './useRemote';

/** Sự kiện của web; quản trị viên thấy cả bản nháp nên bộ đệm tách theo tài khoản. */
export function useEvents() {
    const { user } = useSession();
    const { data, ...rest } = useRemote<SystemEvent[]>('/events', { fallback: 'Không thể tải sự kiện.', cache: { name: 'events', part: String(user?.id || 'guest') } });
    return { events: data, ...rest };
}
