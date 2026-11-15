import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createMeeting, listMeetings, saveMeetingDecisions, createAttachment, listAttachments, publicMeeting } from './meetings.mjs';

const mk = () => fs.mkdtemp(path.join(os.tmpdir(), 'meet-'));
const PNG = Buffer.concat([Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]), Buffer.alloc(20)]);
const sample = `[김철수] [오후 2:03] 기관 강의가 먼저입니다. 강의료 37000 이라고 들었어요
추가로 후기도 모아야 합니다
[이영희] [오전 9:10] 안녕하세요
[이영희] [오전 9:11] 사진
[이영희] [오전 9:12] 기업 대상 커스텀 강의는 300만원 수익이 가능하다고 합니다
[박민수] [오후 1:00] 개인 유료 클래스가 50만원 매출로 더 빠르다고 생각합니다`;
const readInbox = async (r) => Promise.all((await fs.readdir(path.join(r, 'inbox'))).map(async (f) => JSON.parse(await fs.readFile(path.join(r, 'inbox', f), 'utf8'))));

test('header parse, continuation, noise filter, provenance', async () => {
  const r = await mk(); const res = await createMeeting(r, { text: sample, title: 't' });
  assert.equal(res.ok, true);
  assert.equal(res.summary.stats.messages, 5);
  assert.equal(res.summary.stats.filteredNoise, 2);
  assert.equal(res.summary.provenance[0].continuationLines, 1);
  assert.equal(res.summary.provenance[0].time, '14:03');
  assert.ok(res.summary.keyPoints.every((k) => typeof k === 'string' && !k.includes('김철수')));
  assert.equal(res.summary.status, 'pending-ai-review');
  assert.equal(res.summary.summarizer, 'rule-based-not-llm');
  assert.ok(res.summary.conflicts.length >= 1 && res.summary.conflicts.every((c) => typeof c === 'string'));
  assert.deepEqual(res.summary.questions.map((q) => q.id), ['revenue', 'deliverable', 'approval']);
  assert.deepEqual(res.summary.questions[1].options, ['가게 홍보글 1편', '30초 소개영상', 'AI 오피스 구축']);
});
test('37000 unknown and disclaimers, proposals not adopted', async () => {
  const r = await mk(); const { summary } = await createMeeting(r, { text: sample });
  assert.ok(summary.notVerified.some((s) => s.includes('37000') && s.includes('알 수 없')));
  assert.ok(summary.notVerified.some((s) => s.includes('일화')));
  assert.ok(summary.notVerified.some((s) => s.includes('삭제된 메시지')));
  assert.ok(summary.proposedStrategy.every((s) => s.includes('미채택')));
});
test('raw text private, public export strips it, inbox enqueued', async () => {
  const r = await mk(); const { id } = await createMeeting(r, { text: sample });
  const l = await listMeetings(r);
  assert.equal(l.length, 1); assert.equal(l[0].rawText, sample); assert.equal(l[0].status, 'pending');
  assert.equal('rawText' in publicMeeting(l[0]), false);
  assert.ok((await readInbox(r)).some((i) => i.type === 'meeting' && i.meetingId === id && i.status === 'pending' && i.source === 'currentuserinput'));
});
test('empty/oversize meeting rejected', async () => {
  const r = await mk();
  assert.equal((await createMeeting(r, { text: '   ' })).status, 400);
  assert.equal((await createMeeting(r, { text: 'a'.repeat(100001) })).status, 400);
  assert.equal((await createMeeting(r, { text: 'a', title: 'x'.repeat(101) })).status, 400);
  assert.equal((await listMeetings(r)).length, 0);
});
test('decisions recorded safely, no state mutation', async () => {
  const r = await mk(); await fs.writeFile(path.join(r, 'state.json'), '{"a":1}');
  const { id } = await createMeeting(r, { text: sample });
  const ok = await saveMeetingDecisions(r, id, { decisions: [{ questionId: 'revenue', choice: '기관·단체 출강 우선', note: 'ok' }] });
  assert.equal(ok.ok, true);
  const rec = (await listMeetings(r))[0];
  assert.equal(rec.status, 'decisions-recorded'); assert.ok(rec.decisions.recordedAt);
  assert.equal(rec.decisions.publishingApproved, false); assert.equal(rec.rawText, sample);
  assert.equal(await fs.readFile(path.join(r, 'state.json'), 'utf8'), '{"a":1}');
});
test('decision validation: unknown choice/question, note, id, 404', async () => {
  const r = await mk(); const { id } = await createMeeting(r, { text: sample });
  assert.equal((await saveMeetingDecisions(r, id, { decisions: [{ questionId: 'revenue', choice: 'nope' }] })).status, 400);
  assert.equal((await saveMeetingDecisions(r, id, { decisions: [{ questionId: 'zzz', choice: 'a' }] })).status, 400);
  assert.equal((await saveMeetingDecisions(r, id, { decisions: [{ questionId: 'deliverable', choice: '30초 소개영상', note: 'x'.repeat(1001) }] })).status, 400);
  assert.equal((await saveMeetingDecisions(r, id, { decisions: [{ questionId: 'revenue', choice: '기관·단체 출강 우선' }, { questionId: 'revenue', choice: '기관·단체 출강 우선' }] })).status, 400);
  assert.equal((await saveMeetingDecisions(r, '../x', { decisions: [] })).status, 400);
  assert.equal((await saveMeetingDecisions(r, '00000000-0000-4000-8000-000000000000', { decisions: [{ questionId: 'approval', choice: '매 게시물 임원 승인' }] })).status, 404);
  assert.equal((await listMeetings(r))[0].status, 'pending');
});
test('attachment png ok, pending, inbox, list', async () => {
  const r = await mk();
  const a = await createAttachment(r, { name: 'a.png', mime: 'image/png', dataBase64: PNG.toString('base64'), kind: 'performance-screenshot' });
  assert.equal(a.ok, true);
  const l = await listAttachments(r);
  assert.equal(l.length, 1); assert.equal(l[0].status, 'pending'); assert.equal(l[0].analysis, null);
  assert.match(l[0].file, /^uploads\/[0-9a-f-]{36}\.png$/);
  await fs.access(path.join(r, l[0].file));
  assert.ok((await readInbox(r)).some((i) => i.type === 'attachment' && i.attachmentId === a.id));
});
test('attachment magic bytes, mime, svg, kind, base64', async () => {
  const r = await mk(); const b = (x) => Buffer.from(x).toString('base64');
  const base = { name: 'a', kind: 'performance-screenshot' };
  assert.equal((await createAttachment(r, { ...base, mime: 'image/png', dataBase64: b('<svg/>') })).status, 415);
  assert.equal((await createAttachment(r, { ...base, mime: 'image/svg+xml', dataBase64: b('<svg/>') })).status, 415);
  assert.equal((await createAttachment(r, { ...base, mime: 'image/jpeg', dataBase64: PNG.toString('base64') })).status, 415);
  assert.equal((await createAttachment(r, { ...base, kind: 'other', mime: 'image/png', dataBase64: PNG.toString('base64') })).status, 400);
  assert.equal((await createAttachment(r, { ...base, mime: 'image/png', dataBase64: '!!!' })).status, 400);
  const webp = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP'), Buffer.alloc(8)]);
  assert.equal((await createAttachment(r, { ...base, mime: 'image/webp', dataBase64: webp.toString('base64') })).ok, true);
  const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0]);
  assert.equal((await createAttachment(r, { ...base, mime: 'image/jpeg', dataBase64: jpg.toString('base64') })).ok, true);
});
test('attachment >4MiB rejected, nothing written', async () => {
  const r = await mk();
  const big = Buffer.concat([PNG, Buffer.alloc(4 * 1024 * 1024)]);
  assert.equal((await createAttachment(r, { name: 'a', mime: 'image/png', kind: 'performance-screenshot', dataBase64: big.toString('base64') })).status, 413);
  assert.equal((await listAttachments(r)).length, 0);
});
test('traversal names sanitized', async () => {
  const r = await mk();
  const a = await createAttachment(r, { name: '..\\..\\..\\evil/../../x<>.png', mime: 'image/png', kind: 'performance-screenshot', dataBase64: PNG.toString('base64') });
  assert.equal(a.ok, true);
  const m = (await listAttachments(r))[0];
  assert.ok(!/[\\/<>]/.test(m.displayName)); assert.ok(m.file.startsWith('uploads/') && !m.file.includes('..'));
  await createAttachment(r, { name: 'n'.repeat(500), mime: 'image/png', kind: 'performance-screenshot', dataBase64: PNG.toString('base64') });
  assert.ok((await listAttachments(r)).every((x) => x.displayName.length <= 120));
});
