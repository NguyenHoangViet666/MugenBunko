import assert from 'node:assert/strict';
import path from 'node:path';
import { exportMobileApp, mobileSession, until, withBrowser } from './support/browser.mjs';
import { electionApplication, seedElectionMembers } from './support/elections.mjs';

const mobileLabels = { 'Lý do ứng cử': 'Lý do ứng cử (30–3000 ký tự)', 'Kinh nghiệm cộng đồng': 'Kinh nghiệm cộng đồng (10–2000 ký tự)', 'Trả lời tình huống': 'Trả lời tình huống (30–4000 ký tự)' };

await withBrowser({ artifacts: 'elections', fixture: { webRoot: path.resolve('mobile/dist') } }, async ({ fixture, open }) => {
    const { db } = fixture;
    const members = await seedElectionMembers(fixture);
    await exportMobileApp(fixture.url);
    const openPhone = user => open('/elections', { width: 390, guest: true, storage: mobileSession(fixture, user), script: 'window.confirm=()=>true;' });
    const asAdmin = async (route, body) => {
        const response = await fetch(`${fixture.url}/api${route}`, { method: 'POST', headers: { Authorization: `Bearer ${fixture.token(1)}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        assert.ok(response.ok, `${route}: ${response.status}`);
        return response.json();
    };
    const { id } = await asAdmin('/elections', {
        title: 'Bầu chọn mobile mùa xuân', description: 'Cộng đồng bỏ phiếu; hội đồng đánh giá; admin quyết định bổ nhiệm.',
        nominationClosesAt: Date.now() + 600000, votingClosesAt: Date.now() + 1200000,
        rules: { seats: 1, maxChoices: 1, voterAgeDays: 0, candidateAgeDays: 0, minReviewers: 1, minCommunityVotes: 1 },
    });
    await asAdmin(`/elections/${id}/transition`, { action: 'open' });
    const saved = (table, message) => until(async () => (await db.query(`SELECT candidate_id FROM ${table} WHERE election_id=?`, [id])).length > 0, message);

    const candidate = await openPhone(members.candidate);
    await candidate.click('Tự ứng cử');
    for (const [label, value] of electionApplication) await candidate.set({ label: mobileLabels[label] || label }, value);
    await candidate.click('Đồng ý và nộp hồ sơ');
    await candidate.text('Chờ kiểm tra hồ sơ');
    await candidate.close();

    const admin = await openPhone(members.admin);
    await admin.click('Xác nhận đủ điều kiện');
    await admin.set({ label: 'Lý do / nhận xét' }, 'Đã xem hồ sơ và xác minh điều kiện tham gia.');
    await admin.click('Xác nhận lưu');
    await admin.text('Đủ điều kiện');
    await db.query('UPDATE elections SET nomination_closes_at=? WHERE id=?', [Date.now() - 1, id]);
    await admin.reload();
    await admin.click('Mở hai vòng bỏ phiếu');
    await admin.text('Phiếu cộng đồng');

    const voter = await openPhone(members.voter);
    await voter.click('Ứng viên cộng đồng (@election_candidate)');
    await voter.click('Lưu phiếu tín nhiệm');
    await saved('election_ballots', 'Mobile ballot was not saved');
    await voter.close();

    const mod = await openPhone(members.mod);
    await mod.click('Đánh giá hội đồng');
    await mod.set({ label: 'Nhận xét hội đồng (10–3000 ký tự)' }, 'Ứng viên đáp ứng tiêu chí và có cách xử lý công bằng.');
    await mod.click('Đạt');
    await mod.click('Xác nhận lưu');
    await saved('election_reviews', 'Mobile review was not saved');
    await mod.close();

    await db.query('UPDATE elections SET voting_closes_at=? WHERE id=?', [Date.now() - 1, id]);
    await admin.reload();
    await admin.click('Chốt và đối soát');
    await admin.text('Kết quả đã chốt');
    await admin.click('Bổ nhiệm');
    await admin.set({ label: 'Lý do / nhận xét' }, 'Admin đã kiểm tra kết quả và xác nhận bổ nhiệm ứng viên.');
    await admin.click('Xác nhận lưu');
    await admin.text('Đã bổ nhiệm');
    await admin.click('Công bố kết quả');
    await admin.text('Đã công bố');
    assert.equal((await db.query('SELECT decision FROM election_candidates WHERE election_id=?', [id]))[0].decision, 'appointed');
    await admin.shot('mobile-admin-results');
    console.log('PASS: mobile application, admin verification, community ballot, mod review, appointment and publication');
});
