import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { io } from 'socket.io-client';
import { startFixture } from '../server/dist/tests/fixture.js';

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const event = (socket, name) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => { socket.off(name, done); reject(new Error('Timed out waiting for ' + name)); }, 10000);
    function done(data) { clearTimeout(timer); resolve(data); }
    socket.once(name, done);
});
/** Máy chủ thứ hai. Chạy trong thư mục server/ để dùng đúng gói đã cài ở đó. */
const secondApi = `
import express from 'express';
import { Server } from 'socket.io';
import db from './dist/db.js';
import { configureSecurity, apiErrorHandler } from './dist/middleware/security.js';
import { registerRealtime } from './dist/realtime.js';
import { closeShared } from './dist/shared.js';
import social from './dist/routes/social.js';
import novels from './dist/routes/novels.js';
import auth from './dist/routes/auth.js';
await db.initializeDbConnection();
const app=express();configureSecurity(app);
app.use('/api/social',social);app.use('/api/novels',novels);app.use('/api/auth',auth);app.use(apiErrorHandler);
const server=app.listen(0,'127.0.0.1');
await new Promise(resolve=>server.once('listening',resolve));
const io=new Server(server);await registerRealtime(io);
process.send({url:'http://127.0.0.1:'+server.address().port});
process.on('message',async message=>{
    if(message!=='stop')return;
    await new Promise(resolve=>io.close(resolve));
    await db.closeDbConnection();await closeShared();
    process.exit(0);
});
`;

test('two separate APIs share messages, presence, cache invalidation, rate limits and revocations',
    { skip: !process.env.TEST_REDIS_URL, timeout: 90000 }, async () => {
    process.env.REDIS_URL = process.env.TEST_REDIS_URL;
    process.env.REDIS_PREFIX = 'mugenbunko:test:' + randomBytes(8).toString('hex');
    const fixture = await startFixture();
    const { JWT_SECRET } = await import('../server/dist/config.js');
    const tokens = { 2: fixture.token(2), 3: fixture.token(3) };
    const shared = await import('../server/dist/shared.js');
    const redis = await shared.connectShared();
    let child, sender, receiver;
    const request = (url, endpoint, user, init = {}) => fetch(url + '/api' + endpoint, { ...init, headers: { Authorization: 'Bearer ' + tokens[user], 'Content-Type': 'application/json', ...init.headers } });
    try {
        await fixture.db.query("INSERT INTO friends (user_id_1,user_id_2,status) VALUES (2,3,'accepted')");
        child = spawn(process.execPath, ['--input-type=module', '-e', secondApi], { cwd: path.join(fixture.root, 'server'), env: { ...process.env, JWT_SECRET }, windowsHide: true, stdio: ['ignore', 'ignore', 'pipe', 'ipc'] });
        let stderr = ''; child.stderr.on('data', data => { stderr = (stderr + data).slice(-2000); });
        const peer = await new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error('Second API startup timeout: ' + stderr)), 30000);
            child.once('message', message => { clearTimeout(timer); resolve(message.url); });
            child.once('exit', code => { clearTimeout(timer); reject(new Error('Second API exited: ' + code + ' ' + stderr)); });
        });
        sender = io(fixture.url, { auth: { token: tokens[2] }, transports: ['websocket'], reconnection: false });
        receiver = io(peer, { auth: { token: tokens[3] }, transports: ['websocket'], reconnection: false });
        await Promise.all([event(sender, 'connect'), event(receiver, 'connect')]);
        // Presence registration is asynchronous after the socket handshake.
        let statuses;
        for (let attempt = 0; attempt < 30; attempt++) {
            statuses = await sender.timeout(5000).emitWithAck('check_online_status', [3]);
            if (statuses[3]) break;
            await sleep(100);
        }
        assert.equal(statuses[3], true);
        const incoming = event(receiver, 'receive_message');
        assert.equal((await request(fixture.url, '/social/messages/send', 2, { method: 'POST', body: JSON.stringify({ receiverId: 3, messageText: 'Across API processes' }) })).status, 200);
        assert.equal((await incoming).message_text, 'Across API processes');
        const read = event(sender, 'messages_read');
        await request(peer, '/social/messages/chat/2/read', 3, { method: 'POST', body: '{}' });
        assert.equal((await read).userId, 3);
        await request(peer, '/novels/catalog?q=Renamed%20shared%20title', 2);
        await request(fixture.url, '/novels/1', 2, { method: 'PUT', body: JSON.stringify({ title: 'Renamed shared title', genre: 'Fantasy', tags: [], type: 'series', status: 'ongoing', summary: 'Updated' }) });
        let total = 0;
        for (let attempt = 0; attempt < 30; attempt++) {
            total = (await (await request(peer, '/novels/catalog?q=Renamed%20shared%20title', 2)).json()).total;
            if (total === 1) break; await sleep(100);
        }
        assert.equal(total, 1, 'Peer retained a stale catalog');
        const keys = await redis.keys(shared.sharedPrefix() + ':limit:api-ip:*');
        assert.equal(keys.length, 1, 'IP limiter did not use one shared counter');
        const before = Number(await redis.get(keys[0]));
        await request(fixture.url, '/novels/catalog', 2); await request(peer, '/novels/catalog', 2);
        assert.equal(Number(await redis.get(keys[0])), before + 2);
        const revoked = event(receiver, 'disconnect');
        assert.equal((await request(fixture.url, '/auth/logout', 3, { method: 'POST', body: '{}' })).status, 200);
        await revoked;
        assert.equal((await request(peer, '/social/messages/unread-count', 3)).status, 401);
    } finally {
        sender?.disconnect(); receiver?.disconnect();
        if (child && child.exitCode === null) {
            child.send('stop');
            await Promise.race([new Promise(resolve => child.once('exit', resolve)), sleep(5000)]);
            if (child.exitCode === null) child.kill();
        }
        await fixture.close();
        const prefix = shared.sharedPrefix();
        assert.match(prefix, /^mugenbunko:test:[a-f0-9]{16}$/);
        const keys = await redis.keys(prefix + ':*'); if (keys.length) await redis.del(keys);
        await shared.closeShared();
    }
});
