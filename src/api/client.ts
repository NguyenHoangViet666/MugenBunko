/** Mọi lời gọi máy chủ đi qua đây: cookie phiên, JSON, và xử lý phiên hết hạn. */
export const API_BASE = (import.meta.env.VITE_API_BASE as string) ||
    (import.meta.env.DEV ? 'http://localhost:5000/api' : '/api');

interface SessionHandlers {
    /** Máy chủ báo phiên không còn dùng được. */
    onExpired: (message?: string) => void;
    /** Người dùng còn phiên nhưng không được làm việc này. */
    onForbidden: (message: string) => void;
}
let handlers: SessionHandlers | null = null;
export function setSessionHandlers(next: SessionHandlers | null) { handlers = next; }

const authAttempt = /\/auth\/(login|register|send-otp|reset-password|forgot-password)$/;

async function readError(response: Response): Promise<{ code?: string; error?: string }> {
    try { return await response.clone().json(); } catch { return {}; }
}

export async function fetchWithAuth(url: string, options: RequestInit = {}): Promise<Response> {
    const headers = new Headers(options.headers);
    if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
    const response = await window.fetch(url, { ...options, headers, credentials: 'include' });
    if (response.status === 401 && !authAttempt.test(url)) {
        handlers?.onExpired((await readError(response)).error);
    } else if (response.status === 403) {
        const { code, error } = await readError(response);
        if (code === 'TOKEN_EXPIRED' || code === 'ACCOUNT_SUSPENDED') handlers?.onExpired(error);
        else if (error) handlers?.onForbidden(error);
    }
    return response;
}

export class ApiError extends Error {
    readonly status: number;
    constructor(message: string, status: number) { super(message); this.name = 'ApiError'; this.status = status; }
}

export const OFFLINE_MESSAGE = 'Không thể kết nối máy chủ. Hãy kiểm tra mạng rồi thử lại.';

interface RequestOptions { method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown; signal?: AbortSignal; fallback?: string }

async function call<T>(path: string, { method = 'GET', body, signal, fallback = 'Máy chủ chưa xử lý được yêu cầu. Vui lòng thử lại.' }: RequestOptions) {
    let response: Response;
    try {
        response = await fetchWithAuth(API_BASE + path, { method, signal, body: body === undefined ? undefined : JSON.stringify(body) });
    } catch (error) {
        if (signal?.aborted) throw error;
        throw new ApiError(OFFLINE_MESSAGE, 0);
    }
    const data = await response.json().catch(() => null) as (T & { error?: string }) | null;
    if (!response.ok) throw new ApiError(data?.error || fallback, response.status);
    return { data: data as T, headers: response.headers };
}

/** Gọi API và trả về JSON; lỗi nào cũng thành ApiError có câu chữ hiện được cho người dùng. */
export async function api<T = unknown>(path: string, options: RequestOptions = {}): Promise<T> {
    return (await call<T>(path, options)).data;
}

export interface ApiPage<T> { items: T[]; total: number; hasMore: boolean }

/** Như api, cho danh sách chia trang: máy chủ gửi tổng số và trang kế trong header. */
export async function apiPage<T>(path: string, options: RequestOptions = {}): Promise<ApiPage<T>> {
    const { data, headers } = await call<T[]>(path, options);
    return { items: data, total: Number(headers.get('X-Total-Count') ?? data.length), hasMore: Boolean(headers.get('X-Next-Page')) };
}

export const errorMessage = (error: unknown, fallback = 'Đã có lỗi xảy ra. Vui lòng thử lại.') =>
    error instanceof Error && error.message ? error.message : fallback;
