import assert from 'node:assert/strict';
import { withBrowser, until } from './support/browser.mjs';
import { seedElectionMembers, electionApplication } from './support/elections.mjs';

await withBrowser({ artifacts: 'elections' }, async ({ fixture, open }) => {
    const members = await seedElectionMembers(fixture);
    const { db } = fixture;
    const saved = (sql, id, message) => until(async () => (await db.query(sql, [id])).length > 0, message);
    const inside = page => label => page.click(label, '.elections');

    const admin = await open('/admin-dashboard', { user: members.admin });
    const adminClick = inside(admin);
    await admin.wait('#admin-tab-elections');
    await admin.eval("document.querySelector('#admin-tab-elections').click();true");
    await admin.wait('.elections');
    await adminClick('Tạo kỳ bầu chọn');
    for (const [label, value] of [['Tên kỳ', 'Bầu chọn mod mùa xuân'], ['Số ghế', 1], ['Số lựa chọn tối đa', 1], ['Tuổi tài khoản cử tri (ngày)', 0],
        ['Tuổi tài khoản ứng viên (ngày)', 0], ['Phiếu cộng đồng tối thiểu', 1], ['Số mod đánh giá tối thiểu', 1]]) await admin.set({ label }, value);
    await adminClick('Lưu bản nháp');
    await adminClick('Mở ứng cử'); await admin.confirm();
    const election = await until(async () => {
        const [latest] = await db.query('SELECT id,status FROM elections ORDER BY id DESC');
        return latest?.status === 'nominations' && latest;
    }, 'Election did not open');
    const route = `/elections/${election.id}`;

    const candidate = await open(route, { user: members.candidate });
    await candidate.wait('.elections');
    await inside(candidate)('Tự ứng cử');
    for (const [label, value] of electionApplication) await candidate.set({ label }, value);
    await candidate.eval("document.querySelector('.election-form .election-check input').click();true");
    await inside(candidate)('Nộp hồ sơ ứng cử');
    await candidate.text('Chờ kiểm tra hồ sơ');
    await candidate.close();

    await adminClick('Làm mới');
    await admin.text('Nhận xét kiểm tra @election_candidate');
    await admin.set({ label: 'Nhận xét kiểm tra @election_candidate' }, 'Đã đối chiếu hồ sơ và xác nhận đủ điều kiện tham gia.');
    await adminClick('Xác nhận đủ điều kiện');
    await saved("SELECT id FROM election_candidates WHERE election_id=? AND status='eligible'", election.id, 'Candidate was not verified');
    await db.query('UPDATE elections SET nomination_closes_at=? WHERE id=?', [Date.now() - 1, election.id]);
    await adminClick('Làm mới');
    await adminClick('Mở hai vòng bỏ phiếu'); await admin.confirm();

    let voter = await open(route, { user: members.voter });
    await voter.text('Phiếu tín nhiệm cộng đồng');
    await voter.wait('.elections fieldset input');
    await voter.eval("document.querySelector('.elections fieldset input').click();true");
    await inside(voter)('Lưu phiếu tín nhiệm');
    await voter.text('Đã lưu: 1 lựa chọn');
    await voter.close();

    const mod = await open('/mod-dashboard', { user: members.mod });
    await mod.wait('#mod-tab-elections');
    await mod.eval("document.querySelector('#mod-tab-elections').click();true");
    await mod.text('Đánh giá với tư cách hội đồng mod');
    await mod.eval("[...document.querySelectorAll('summary')].find(e=>e.textContent==='Đánh giá với tư cách hội đồng mod').click();true");
    await mod.set({ label: 'Kết luận của hội đồng' }, 'pass');
    await mod.set({ label: 'Nhận xét đánh giá' }, 'Ứng viên hiểu quy định và có phương án xử lý dựa vào bằng chứng.');
    await inside(mod)('Lưu đánh giá hội đồng');
    await saved('SELECT candidate_id FROM election_reviews WHERE election_id=?', election.id, 'Mod review was not saved');
    await mod.close();

    await db.query('UPDATE elections SET voting_closes_at=? WHERE id=?', [Date.now() - 1, election.id]);
    await adminClick('Làm mới');
    await adminClick('Chốt và đối soát kết quả'); await admin.confirm();
    await admin.text('Kết quả đã chốt');
    await admin.set({ label: 'Lý do công khai cho @election_candidate' }, 'Admin đã xác minh hồ sơ và đồng ý bổ nhiệm theo kết quả bầu chọn.');
    await adminClick('Bổ nhiệm @election_candidate'); await admin.confirm();
    await admin.text('Đã bổ nhiệm');
    await adminClick('Công bố kết quả'); await admin.confirm();
    await admin.text('Đã công bố');
    await admin.shot('admin-results');
    await admin.close();
    console.log('PASS: creation, application, verification, community ballot, mod review, appointment and publication');

    voter = await open(route, { user: members.voter });
    await voter.text('Kết quả đã chốt');
    for (const theme of ['washi', 'sepia', 'charcoal']) {
        await voter.theme(theme);
        for (const width of [1440, 768, 390, 320]) {
            await voter.resize(width);
            assert.equal(await voter.overflows(), false, `Elections ${theme} ${width}px overflows`);
            if (width !== 320 && width !== 768) await voter.shot(`community-${theme}-${width}`);
        }
    }
    await voter.block('/api/elections/*', '/api/elections');
    await inside(voter)('Làm mới');
    await voter.text('Thử lại');
    await voter.unblock();
    await inside(voter)('Thử lại');
    await voter.text('Kết quả đã chốt');
    console.log('PASS: public results on a direct link, three themes at 320–1440px, load failure and retry');
});
