import type { ReactNode } from 'react';
import { Navigate, useLocation, useSearchParams } from 'react-router';
import { useSession } from '../state/session';
import type { UserRole } from '../types';
import AuthPage from '../pages/AuthPage';
import { authPath, paths, safeReturnPath } from './paths';
import type { AuthMode } from './paths';

/** Trang riêng tư: khách sang đăng nhập rồi quay lại đúng chỗ, sai vai trò thì về trang chủ. */
export function RequireUser({ roles, children }: { roles?: UserRole[]; children: ReactNode }) {
    const { user, hasRole } = useSession();
    const { pathname, search } = useLocation();
    if (!user) return <Navigate to={authPath('login', pathname + search)} replace />;
    if (roles && !hasRole(...roles)) return <Navigate to={paths.home} replace />;
    return children;
}

export function AuthRoute({ mode }: { mode: AuthMode }) {
    const { user } = useSession();
    const [params] = useSearchParams();
    const returnTo = safeReturnPath(params.get('returnTo'));
    if (user && mode !== 'forgot-password') return <Navigate to={returnTo} replace />;
    return <AuthPage mode={mode} returnTo={returnTo} />;
}
