import { seedFixtureUser } from '../../server/dist/tests/fixture.js';

/** Thêm ứng viên, cử tri và mod mẫu; trả về phiên đăng nhập của từng người. */
export async function seedElectionMembers(fixture) {
    const seed = async (id, username, displayname, role) => {
        await seedFixtureUser(fixture.db, "INSERT INTO users (id,username,password,displayname,email,date_joined,coins) VALUES (?,?,'test-only',?,?,CURRENT_TIMESTAMP-INTERVAL 60 DAY,0)",
            [id, username, displayname, `${username}@example.test`], id);
        await fixture.db.query('INSERT INTO user_roles (user_id,role) VALUES (?,?)', [id, role]);
        return { ...fixture.user, id, username, displayname, roles: [...new Set(['reader', role])] };
    };
    return {
        admin: { ...fixture.user, id: 1, username: 'MugenBunko', roles: ['reader', 'admin'] },
        candidate: await seed(10, 'election_candidate', 'Ứng viên cộng đồng', 'reader'),
        voter: await seed(11, 'election_voter', 'Cử tri cộng đồng', 'reader'),
        mod: await seed(12, 'election_mod', 'Hội đồng mod', 'moderator'),
    };
}

/** Hồ sơ ứng cử mẫu theo nhãn ô nhập trên web. */
export const electionApplication = [
    ['Lý do ứng cử', 'Tôi muốn giúp thư viện có môi trường thảo luận công bằng và thân thiện.'],
    ['Kinh nghiệm cộng đồng', 'Có kinh nghiệm điều phối cộng đồng và hỗ trợ độc giả.'],
    ['Thời gian có thể tham gia', 'Mỗi tối hai giờ'],
    ['Trả lời tình huống', 'Tôi đối chiếu bằng chứng của hai bên, lưu hồ sơ và xử lý theo quy định.'],
];
