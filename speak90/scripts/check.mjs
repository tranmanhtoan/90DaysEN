import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import worker from '../dist/server/index.js';
import { DB } from './db.mjs';

// 1. Curriculum & job tracks integrity
const lessons = runInNewContext(readFileSync('public/lessons.js', 'utf8') + ';lessons');
assert.equal(lessons.length, 90);
assert.equal(new Set(lessons.map(l => l[0])).size, 90);
for (const lesson of lessons) {
  assert.equal(lesson.length, 6);
  for (const turn of lesson.slice(3)) assert.equal(turn.length, 3);
  assert.ok(lesson.flat().every(s => typeof s === 'string' && s.trim()));
}

const tracks = runInNewContext(readFileSync('public/tracks.js', 'utf8') + ';tracks');
assert.deepEqual(Object.keys(tracks).sort(), ['freelance', 'general', 'ops', 'product', 'sales', 'tech']);
for (const trk of Object.values(tracks)) {
  assert.ok(trk.name && trk.short && trk.desc);
  for (const [d, ov] of Object.entries(trk.dayOverrides || {})) {
    assert.ok(Number(d) >= 1 && Number(d) <= 90);
    assert.equal(ov.turns.length, 3);
    assert.ok(ov.turns.flat().every(s => typeof s === 'string' && s.trim()));
  }
}

// 2. PWA static endpoints & CSP
const get = (path, env = { DB }) => worker.fetch(new Request('https://speak90.example' + path), env);
const homeRes = await get('/');
assert.equal(homeRes.status, 200);
assert.ok(homeRes.headers.get('Content-Security-Policy')?.includes("default-src 'self'"));
const manifestRes = await get('/manifest.webmanifest');
assert.equal(manifestRes.status, 200);
assert.equal((await manifestRes.json()).display, 'standalone');
assert.equal((await get('/icon.svg')).status, 200);
assert.equal((await get('/sw.js')).status, 200);
assert.equal((await get('/capabilities')).status, 200);

// 3. Progress auth, spoofing protection, validation, isolation & oversized body check
const tokenA = 'speak90_test_token_user_alpha_0001';
const tokenB = 'speak90_test_token_user_beta__0002';
const progressReq = (token, payload, headers = {}, env = { DB }) => worker.fetch(new Request('https://speak90.example/progress', {
  headers: {
    'Content-Type': 'application/json; charset=utf-8',
    ...(token ? { Authorization: 'Bearer ' + token } : {}),
    ...headers
  },
  method: payload !== undefined ? 'POST' : 'GET',
  body: payload !== undefined ? (typeof payload === 'string' ? payload : JSON.stringify(payload)) : undefined
}), env);

assert.equal((await progressReq()).status, 401);
// Spoofing oai-authenticated-user-id MUST fail unless TRUST_OAI_HEADER === "true"
assert.equal((await progressReq(null, undefined, { 'oai-authenticated-user-id': 'spoof' })).status, 401);
assert.equal((await progressReq(null, undefined, { 'oai-authenticated-user-id': 'trusted-u1' }, { DB, TRUST_OAI_HEADER: 'true' })).status, 200);

assert.equal((await progressReq(tokenA, { d1n: 'a' }, { 'Sec-Fetch-Site': 'cross-site' })).status, 403);
assert.equal((await progressReq(tokenA, { d1n: 'a' }, { 'Content-Type': 'text/plain' })).status, 403);
assert.equal((await progressReq(tokenA, JSON.stringify({ d1n: 'X'.repeat(70000) }))).status, 413);

for (const invalid of [
  { d91n: 'x' },
  { d3s4: '2027-01-01' },
  { d1b0: 1 },
  { d20n: 'A'.repeat(3001) },
  { minutes: '90' },
  { d90s3: 'bad' },
  { track: 'unknown_track' },
  { voice: 'robot' },
  { dates: 'not-json' },
  { plan: '[]' }
]) {
  const res = await progressReq(tokenA, invalid);
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.ok(Array.isArray(body.invalidKeys) && body.invalidKeys.length === 1);
}

const first = {
  minutes: '30',
  track: 'tech',
  voice: 'asteria',
  dates: JSON.stringify(['2026-12-23', '2026-12-24']),
  plan: JSON.stringify({ track: 'tech', role: 'Backend Engineer', keywords: ['API', 'SQL'] }),
  d1s0: '2026-12-23',
  d1q: '2026-12-24',
  d1n: "Let's go!"
};
assert.equal((await progressReq(tokenA, first)).status, 200);
assert.equal((await progressReq(tokenA, { d2b1: '1', d1n: 'Hello' })).status, 200);
assert.deepEqual(await (await progressReq(tokenA)).json(), { ...first, d1n: 'Hello', d2b1: '1' });
assert.deepEqual(await (await progressReq(tokenB)).json(), {});

// 4. Natural TTS + R2 Cache verification
const noTts = await worker.fetch(new Request('https://speak90.example/tts', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ text: 'Hello Pip!', voice: 'auto' })
}), { DB });
assert.equal(noTts.status, 501);
assert.equal((await noTts.json()).fallback, true);

let aiTtsCalls = 0;
const r2Store = new Map();
const mockEnv = {
  DB,
  AI: {
    async run(model, input) {
      if (model.includes('aura')) {
        aiTtsCalls++;
        return new Response(new Uint8Array([73, 68, 51, 1, 2, 3]), { headers: { 'Content-Type': 'audio/mpeg' } });
      }
      return {
        response: JSON.stringify({
          track: 'tech',
          role: 'Senior Frontend Engineer',
          target: 'Phỏng vấn công ty SaaS quốc tế',
          summary: 'Tập trung React, TypeScript và giải thích quyết định giao diện.',
          keywords: ['React', 'TypeScript', 'accessibility', 'latency'],
          starPrompts: ['Kể dự án tối ưu React', 'Kể lần xử lý bug UI gấp'],
          dayOverrides: {
            '31': {
              title: 'Giới thiệu Frontend Engineer',
              goal: 'Nói gọn 60 giây về kinh nghiệm React/TypeScript.',
              tip: 'Nêu rõ tác động lên người dùng.',
              turns: [
                ['Tell me about your frontend work.', 'I build fast React and TypeScript web apps.', 'Mình xây dựng ứng dụng web React và TypeScript nhanh.'],
                ['What do you focus on most?', 'I care a lot about speed and clean UX.', 'Mình rất chú trọng tốc độ và trải nghiệm gọn gàng.'],
                ['Why this team?', 'I want to work on a global product.', 'Mình muốn làm trên một sản phẩm toàn cầu.']
              ]
            }
          }
        })
      };
    }
  },
  AUDIO_CACHE: {
    async get(k) { const v = r2Store.get(k); return v ? { body: v.bytes, httpMetadata: v.meta } : null; },
    async put(k, bytes, opts) { r2Store.set(k, { bytes, meta: opts?.httpMetadata }); }
  }
};

const tts1 = await worker.fetch(new Request('https://speak90.example/tts', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ text: 'Hi, I am Pip.', voice: 'asteria' })
}), mockEnv);
assert.equal(tts1.status, 200);
assert.equal(tts1.headers.get('X-TTS-Cache'), 'MISS');
assert.equal((await tts1.arrayBuffer()).byteLength, 6);

const tts2 = await worker.fetch(new Request('https://speak90.example/tts', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ text: 'Hi, I am Pip.', voice: 'asteria' })
}), mockEnv);
assert.equal(tts2.status, 200);
assert.equal(tts2.headers.get('X-TTS-Cache'), 'HIT-R2');
assert.equal(aiTtsCalls, 1);

// 5. Personalize endpoint (smart-local fallback + Workers AI JSON sanitization)
const emptyPers = await worker.fetch(new Request('https://speak90.example/personalize', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ track: 'general' })
}), { DB });
assert.equal(emptyPers.status, 400);

const localPers = await worker.fetch(new Request('https://speak90.example/personalize', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ track: 'general', role: 'Backend Engineer', cvText: 'Built Node.js APIs and PostgreSQL microservices.', jdText: 'Need Kubernetes and GraphQL.' })
}), { DB });
assert.equal(localPers.status, 200);
const localPlanRes = await localPers.json();
assert.equal(localPlanRes.mode, 'smart-local');
assert.equal(localPlanRes.plan.track, 'tech');
assert.equal(localPlanRes.plan.starPrompts.length, 5);
assert.ok(localPlanRes.plan.dayOverrides['31'].turns.length === 3);

const aiPers = await worker.fetch(new Request('https://speak90.example/personalize', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ track: 'tech', role: 'Senior Frontend Engineer', cvText: '5 years React and TypeScript.' })
}), mockEnv);
assert.equal(aiPers.status, 200);
const aiPlanRes = await aiPers.json();
assert.equal(aiPlanRes.mode, 'workers-ai');
assert.equal(aiPlanRes.plan.role, 'Senior Frontend Engineer');
assert.equal(aiPlanRes.plan.dayOverrides['31'].turns.length, 3);

console.log('90 lessons, 6 job tracks, PWA endpoints, Bearer auth, TTS R2 cache, CV/JD personalize & validation OK.');
