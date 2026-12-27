import test from 'node:test';
import assert from 'node:assert/strict';
import { contentBlocks, plainText, textHtml } from '../mobile/src/utils/content.ts';
import { formatDateInput, parseDateInput } from '../mobile/src/utils/dateInput.ts';

test('a forum attachment retains the plain text before and after it', () => {
  const blocks = contentBlocks('Nội dung bài viết<figure><img src="/uploads/cover.jpg" /></figure>Chú thích cuối');
  assert.equal(blocks[0], 'Nội dung bài viết');
  assert.match(blocks[1], /<img /);
  assert.equal(blocks[2], 'Chú thích cuối');
});
test('chapter blocks preserve headings, paragraphs, images and loose text in order', () => {
  const blocks = contentBlocks('<div><h2>Chương 1</h2><p>Đoạn đầu</p>Ghi chú<img src="/a.png"><p>Đoạn cuối</p></div>');
  assert.deepEqual(blocks.map(plainText), ['Chương 1\n\n', 'Đoạn đầu\n\n', 'Ghi chú', '', 'Đoạn cuối\n\n']);
});
test('plain text becomes safe HTML without interpreting user markup', () => {
  const text = '2 < 3 & 5 > 4\nDòng tiếp\n\n<script>alert(1)</script>';
  const html = textHtml(text);
  assert.ok(!html.includes('<script>'));
  assert.match(plainText(html), /2 < 3 & 5 > 4\nDòng tiếp/);
});
test('release times survive the round trip and impossible dates are refused', () => {
  const release = new Date(2026, 11, 25, 20, 5);
  assert.equal(formatDateInput(release), '25/12/2026 20:05');
  assert.equal(parseDateInput(' 25/12/2026  20:05 ')?.getTime(), release.getTime());
  for (const wrong of ['', '25/12/2026', '31/02/2026 10:00', '2026-12-25 20:05', '01/01/2027 25:00']) assert.equal(parseDateInput(wrong), null, wrong);
});
