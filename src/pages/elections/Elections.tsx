import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { electionStatus } from '../../../shared/elections';
import type { ElectionDetail } from '../../../shared/elections';
import { authPath, paths } from '../../app/paths';
import { Icons } from '../../components/Icons';
import { useSession } from '../../state/session';
import { AdminTransitions } from './AdminTransitions';
import { ApplicationArea } from './Application';
import { Ballot } from './Ballot';
import { CandidateCard } from './CandidateCard';
import { Complaints } from './Complaints';
import { ElectionForm } from './ElectionForm';
import { ElectionInternals, ElectionOverview, ElectionResults } from './ElectionOverview';
import { date } from './format';
import type { Mutate } from './format';
import { useElections } from './useElections';
import '../../styles/elections.css';

const steps = ['Ứng cử', 'Kiểm tra hồ sơ', 'Cộng đồng và hội đồng bỏ phiếu', 'Admin quyết định', 'Công bố và thử việc'];

/** Trang bầu chọn công khai: kỳ đang xem nằm trên địa chỉ. */
export default function ElectionsPage() {
    const id = Number(useParams().electionId) || null;
    const navigate = useNavigate();
    return <ElectionBoard selected={id} onSelect={next => void navigate(paths.election(next))} />;
}

/** Bản đặt trong trang kiểm duyệt và quản trị, nơi đã có tiêu đề và địa chỉ riêng. */
export function EmbeddedElections() {
    const [id, setId] = useState<number | null>(null);
    return <ElectionBoard embedded selected={id} onSelect={setId} />;
}

function ElectionBoard({ selected, onSelect, embedded = false }: { selected: number | null; onSelect: (id: number) => void; embedded?: boolean }) {
    const { hasRole } = useSession();
    const admin = hasRole('admin');
    const board = useElections(selected);
    const { list, detail, defaults, loading, busy, error, actionError, notice } = board;
    const [creating, setCreating] = useState(false);
    const create = async (body: unknown) => {
        const id = await board.create(body);
        if (id) { setCreating(false); onSelect(id); }
    };

    return <section className={`elections ${embedded ? 'elections-embedded' : ''}`} aria-label="Bầu chọn kiểm duyệt viên">
        <header className="election-heading">
            {!embedded && <div><h1>Bầu chọn kiểm duyệt viên</h1>
                <p>Cộng đồng bày tỏ tín nhiệm, hội đồng mod đánh giá hồ sơ. Admin quyết định bổ nhiệm và công khai lý do.</p></div>}
            <div className="election-actions">
                <button type="button" className="outline-btn" disabled={busy || loading} aria-label="Làm mới bầu chọn" onClick={() => void board.load()}><Icons.RefreshCw size={16} /> Làm mới</button>
                {admin && <button type="button" className="primary-btn" disabled={busy || !defaults} aria-expanded={creating} onClick={() => setCreating(!creating)}>Tạo kỳ bầu chọn</button>}
            </div>
        </header>
        {!embedded && <ol className="election-process" aria-label="Quy trình">{steps.map(step => <li key={step}>{step}</li>)}</ol>}
        {error && <div className="election-feedback" role="alert">{error} <button type="button" className="outline-btn small" disabled={busy} onClick={() => void board.load()}>Thử lại</button></div>}
        {actionError && <div className="election-feedback" role="alert">{actionError}</div>}
        {notice && <p className="election-notice" role="status">{notice}</p>}
        {loading && <p role="status">Đang tải bầu chọn…</p>}
        {creating && defaults && <ElectionForm rules={defaults} busy={busy} onSave={create} onClose={() => setCreating(false)} />}
        {!loading && !error && !list.length && <div className="election-empty"><Icons.Users size={32} /><h2>Chưa có kỳ bầu chọn</h2>
            <p>{admin ? 'Tạo bản nháp, chọn thời hạn và thể lệ để bắt đầu.' : 'Các kỳ tuyển kiểm duyệt viên sẽ xuất hiện tại đây khi mở ứng cử.'}</p></div>}
        {list.length > 0 && <div className="election-layout">
            <aside className="election-index" aria-label="Các kỳ bầu chọn">
                {list.map(item => <button key={item.id} type="button" className={detail?.id === item.id ? 'is-selected' : ''} aria-pressed={detail?.id === item.id} onClick={() => onSelect(item.id)}>
                    <span className="election-badge">{electionStatus[item.status]}</span><strong>{item.title}</strong><small>{item.rules.seats} ghế, hạn phiếu {date(item.votingClosesAt)}</small></button>)}
                {board.nextPage && <button type="button" className="outline-btn" disabled={busy || loading} onClick={() => void board.loadOlder()}>Xem kỳ trước</button>}
            </aside>
            <div className="election-main" aria-busy={busy || loading}>
                {detail && <Election key={detail.id} detail={detail} disabled={busy || loading || Boolean(error)} busy={busy} mutate={board.mutate} />}
            </div>
        </div>}
    </section>;
}

function Election({ detail, disabled, busy, mutate }: { detail: ElectionDetail; disabled: boolean; busy: boolean; mutate: Mutate }) {
    const { user, hasRole } = useSession();
    const admin = hasRole('admin');
    const now = useNow();
    const [editing, setEditing] = useState(false);
    const nominating = detail.status === 'nominations' && now < Number(detail.nominationClosesAt);
    const votingOver = now >= Number(detail.votingClosesAt);
    const saveRules = async (body: unknown) => { if (await mutate(`/${detail.id}`, 'PUT', body)) setEditing(false); };

    return <>
        <section className="election-panel">
            <ElectionOverview detail={detail} />
            {detail.status === 'voting' && votingOver && <p role="status">Đã hết thời gian bỏ phiếu. Đang chờ admin chốt và đối soát kết quả.</p>}
            {admin && <AdminTransitions detail={detail} disabled={disabled} now={now} mutate={mutate} onEdit={() => setEditing(!editing)} />}
        </section>
        {editing && detail.status === 'draft' && <ElectionForm initial={detail} rules={detail.rules} busy={busy} onClose={() => setEditing(false)} onSave={saveRules} />}
        {!user && <div className="election-panel"><p>Đăng nhập để kiểm tra điều kiện ứng cử và bỏ phiếu.</p>
            <Link className="primary-btn" to={authPath('login', paths.election(detail.id))}>Đăng nhập</Link></div>}
        {user && nominating && <ApplicationArea detail={detail} uid={user.id} disabled={disabled} mutate={mutate} />}
        {user && detail.status === 'voting' && <Ballot key={detail.myBallot.join(',')} detail={detail} uid={user.id} disabled={disabled || votingOver} mutate={mutate} />}
        {detail.snapshot && <ElectionResults snapshot={detail.snapshot} />}
        <section className="election-candidates">
            <h2>Hồ sơ ứng viên ({detail.candidates.length})</h2>
            {!detail.candidates.length && <div className="election-empty"><p>Chưa có hồ sơ công khai. Người được đề cử cần đồng ý và hoàn thiện hồ sơ.</p></div>}
            {detail.candidates.map(candidate => <CandidateCard key={candidate.id} candidate={candidate} detail={detail} currentUser={user} disabled={disabled} now={now} mutate={mutate} />)}
        </section>
        {user && <Complaints detail={detail} admin={admin} disabled={disabled} mutate={mutate} />}
        {admin && <ElectionInternals detail={detail} />}
    </>;
}

/** Giờ hiện tại, đủ mịn để nút tự mở khóa khi tới hạn. */
function useNow() {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), 5000);
        return () => window.clearInterval(timer);
    }, []);
    return now;
}
