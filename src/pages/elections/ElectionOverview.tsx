import { electionStatus, ruleLabels } from '../../../shared/elections';
import type { ElectionDetail } from '../../../shared/elections';
import { date, verdictLabel } from './format';

export function ElectionOverview({ detail }: { detail: ElectionDetail }) {
    const { rules } = detail;
    return <>
        <div className="election-title-row"><h2>{detail.title}</h2><span className="election-badge">{electionStatus[detail.status]}</span></div>
        <p className="election-preserve">{detail.description}</p>
        <dl className="election-metrics">
            <div><dt>Ghế bổ nhiệm</dt><dd>{rules.seats}</dd></div>
            <div><dt>Lựa chọn mỗi cử tri</dt><dd>{rules.maxChoices}</dd></div>
            <div><dt>Mod đánh giá tối thiểu</dt><dd>{rules.minReviewers}</dd></div>
            <div><dt>Mod đồng ý để đề xuất</dt><dd>{rules.reviewApprovalPercent}%</dd></div>
        </dl>
        <p>Hạn ứng cử: <strong>{date(detail.nominationClosesAt)}</strong><br />Hạn bỏ phiếu: <strong>{date(detail.votingClosesAt)}</strong></p>
        <details>
            <summary>Thể lệ và điều kiện tham gia</summary>
            <dl className="election-rules">
                {Object.entries(ruleLabels).map(([key, label]) => <div key={key}><dt>{label}</dt><dd>{rules[key as keyof typeof ruleLabels]}</dd></div>)}
                <div><dt>Email đã xác thực</dt><dd>{rules.requireVerifiedEmail ? 'Bắt buộc' : 'Không bắt buộc'}</dd></div>
            </dl>
            <p>Danh sách cử tri và hội đồng được chốt khi mở phiếu. Bạn có thể đổi lựa chọn trước hạn và không được tự bầu cho mình. Phiếu không còn hợp lệ bị loại khi chốt.
                Phiếu “không tham gia đánh giá” của mod không tính vào tỷ lệ hay số người tối thiểu. Trường hợp hòa phiếu do admin xem xét và giải trình.</p>
            <p>Ứng viên cần trả lời: {rules.scenario}</p>
        </details>
    </>;
}

export function ElectionResults({ snapshot }: { snapshot: NonNullable<ElectionDetail['snapshot']> }) {
    return <section className="election-panel">
        <h2>Kết quả đã chốt</h2>
        <p>{snapshot.turnout}/{snapshot.electorate} cử tri hợp lệ đã bỏ phiếu, {snapshot.panel} mod trong hội đồng. Chốt lúc {date(snapshot.closedAt)}.</p>
        <p>Phiếu cộng đồng và phiếu hội đồng được thống kê riêng. “Đạt ngưỡng đề xuất” chỉ để admin tham khảo; quyết định bổ nhiệm ghi trên từng hồ sơ.</p>
        <div className="election-table-wrap"><table className="election-table">
            <thead><tr><th>Ứng viên</th><th>Cộng đồng</th><th>Hội đồng</th><th>Đề xuất</th></tr></thead>
            <tbody>{snapshot.candidates.map(result => <tr key={result.id}>
                <th scope="row">{result.displayname}<small>@{result.username}, hạng {result.rank}</small></th>
                <td>{result.votes} phiếu<small>{result.invalidVotes} phiếu không hợp lệ</small></td>
                <td>{result.modPass} đạt / {result.modFail} chưa đạt
                    <small>{result.approvalPercent}% đồng ý, {result.modAbstain} không tham gia</small>
                    <small>{result.quorumMet ? 'Đủ' : 'Thiếu'} số mod tối thiểu, {result.invalidReviews} phiếu không hợp lệ</small></td>
                <td>{result.recommended ? 'Đạt ngưỡng đề xuất' : 'Chưa đạt ngưỡng'}</td>
            </tr>)}</tbody>
        </table></div>
    </section>;
}

/** Nhận xét của hội đồng và nhật ký thao tác: chỉ admin nhận được dữ liệu này. */
export function ElectionInternals({ detail }: { detail: ElectionDetail }) {
    const nameOf = (candidateId: number) => detail.candidates.find(candidate => candidate.id === candidateId)?.displayname;
    const yes = (value: boolean) => value ? 'có' : 'chưa';
    return <>
        {detail.reviewDetail.length > 0 && <section className="election-panel">
            <h2>Nhận xét hội đồng (nội bộ)</h2>
            {detail.reviewDetail.map(review => <details key={`${review.candidateId}-${review.username}`}>
                <summary>@{review.username} đánh giá {nameOf(review.candidateId)}: {verdictLabel[review.verdict]}</summary>
                <p className="election-preserve">{review.comment}</p>
                <p>Hiểu quy định: {yes(review.criteria.rules)}. Công bằng: {yes(review.criteria.fairness)}. Dựa trên bằng chứng: {yes(review.criteria.evidence)}.</p>
            </details>)}
        </section>}
        <section className="election-panel">
            <h2>Nhật ký quyết định (nội bộ)</h2>
            <p>150 thao tác gần nhất, kèm người thực hiện và dữ liệu thay đổi.</p>
            {detail.audit.map(entry => <details key={entry.id}>
                <summary>{entry.username ? `@${entry.username}` : 'Hệ thống'}: {entry.action}, {new Date(entry.createdAt).toLocaleString('vi-VN')}</summary>
                <pre>{JSON.stringify(entry.details, null, 2)}</pre>
            </details>)}
        </section>
    </>;
}
