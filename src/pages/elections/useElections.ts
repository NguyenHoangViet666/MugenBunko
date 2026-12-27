import { useCallback, useEffect, useRef, useState } from 'react';
import type { ElectionDetail, ElectionRules, ElectionSummary } from '../../../shared/elections';
import { api, errorMessage } from '../../api/client';
import { useSession } from '../../state/session';
import type { Mutate } from './format';

type Method = NonNullable<Parameters<typeof api>[1]>['method'];
interface ElectionPage { elections: ElectionSummary[]; nextPage: number | null }
const call = <T,>(path: string, method: Method = 'GET', body?: unknown) => api<T>(`/elections${path}`, { method, body, fallback: 'Không thể tải bầu chọn.' });

/** Danh sách kỳ bầu chọn, chi tiết kỳ đang xem và các thao tác làm thay đổi kỳ đó. */
export function useElections(selected: number | null) {
    const { user } = useSession();
    const [list, setList] = useState<ElectionSummary[]>([]);
    const [nextPage, setNextPage] = useState<number | null>(null);
    const [defaults, setDefaults] = useState<ElectionRules | null>(null);
    const [detail, setDetail] = useState<ElectionDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [actionError, setActionError] = useState('');
    const [notice, setNotice] = useState('');
    const [busy, setBusy] = useState(false);
    const running = useRef(false);
    const turn = useRef(0);
    // Quyền đổi (vừa được bổ nhiệm, đăng nhập lại...) thì dữ liệu được xem cũng khác.
    const viewer = `${user?.id || 'guest'}:${user?.roles.join(',') || ''}`;

    const load = useCallback(async () => {
        const mine = ++turn.current;
        setLoading(true);
        setError('');
        try {
            const [page, rules] = await Promise.all([call<ElectionPage>('/'), call<ElectionRules>('/defaults')]);
            const id = selected || page.elections[0]?.id;
            const current = id ? await call<ElectionDetail>(`/${id}`) : null;
            if (mine !== turn.current) return;
            setList(page.elections);
            setNextPage(page.nextPage);
            setDefaults(rules);
            setDetail(current);
        } catch (reason) {
            if (mine === turn.current) setError(errorMessage(reason));
        } finally {
            if (mine === turn.current) setLoading(false);
        }
    }, [selected, viewer]); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => { void load(); return () => { turn.current++; }; }, [load]);

    const run = async <T,>(work: () => Promise<T>): Promise<T | null> => {
        if (running.current) return null;
        running.current = true;
        setBusy(true);
        setActionError('');
        setNotice('');
        try { return await work(); }
        catch (reason) { setActionError(errorMessage(reason)); return null; }
        finally { running.current = false; setBusy(false); }
    };
    const mutate: Mutate = async (path, method, body) => Boolean(await run(async () => {
        await call(path, method, body);
        setNotice('Đã lưu thành công.');
        await load();
        return true;
    }));
    const create = (body: unknown) => run(async () => {
        const { id } = await call<{ id: number }>('/', 'POST', body);
        setNotice('Đã tạo bản nháp. Kiểm tra thể lệ trước khi mở ứng cử.');
        await load();
        return id;
    });
    const loadOlder = () => run(async () => {
        const page = await call<ElectionPage>(`/?page=${nextPage}`);
        setList(current => [...current, ...page.elections.filter(item => !current.some(known => known.id === item.id))]);
        setNextPage(page.nextPage);
    });
    return { list, nextPage, defaults, detail, loading, busy, error, actionError, notice, load, mutate, create, loadOlder };
}
