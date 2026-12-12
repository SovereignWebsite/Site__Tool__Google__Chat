// Tests for chat.mjs with a mocked Google Chat. Run: node tools/test-chat.mjs [x.y.z] (default: the latest in site/api/versions.json)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const ver = process.argv[2] || JSON.parse(readFileSync(new URL('../site/api/versions.json', import.meta.url))).latest;
const [ma, mi] = ver.split('.');
const { createChat, SCOPES, ChatError } = await import(`../site/api/v${ma}/v${ma}.${mi}/v${ver}/chat.mjs`);
const calls = [];
const ss = new Map(); const loc = { origin: 'https://c.example', pathname: '/cb/', search: '', hash: '', assign(u) { loc.went = u; } };
const env = { indexedDB: undefined, crypto: globalThis.crypto, location: loc, history: { replaceState() { loc.hash = ''; } },
  sessionStorage: { getItem: (k) => ss.get(k) ?? null, setItem: (k, v) => ss.set(k, v), removeItem: (k) => ss.delete(k) },
  fetch: async (url, init = {}) => { calls.push({ url: String(url), init }); const ok = !String(url).includes('forbidden'); return { ok, status: ok ? 200 : 403, json: async () => ok ? { spaces: [], messages: [], name: 'spaces/A/messages/1' } : { error: { message: 'no access' } } }; } };
const c = createChat({ clientId: 'cid', env });
assert.deepEqual(c.scope.split(' ').sort(), Object.values(SCOPES).sort());
await assert.rejects(() => c.listSpaces(), (e) => e instanceof ChatError && e.status === 401);
c.signIn(); const u = new URL(loc.went); assert.equal(u.searchParams.get('response_type'), 'token'); assert.equal(u.searchParams.get('scope'), c.scope);
loc.hash = `#access_token=T&expires_in=3599&state=${u.searchParams.get('state')}`; assert.equal((await c.handleRedirect()).fresh, true);
await c.listSpaces(); assert.match(calls.at(-1).url, /^https:\/\/chat\.googleapis\.com\/v1\/spaces\?pageSize=100$/); assert.equal(calls.at(-1).init.headers.Authorization, 'Bearer T');
await c.listMessages('spaces/AAA', { since: '2026-11-25T10:00:00Z', thread: 'spaces/AAA/threads/T1' });
const m = new URL(calls.at(-1).url); assert.equal(m.pathname, '/v1/spaces/AAA/messages'); assert.equal(m.searchParams.get('orderBy'), 'createTime desc');
assert.equal(m.searchParams.get('filter'), 'thread.name = spaces/AAA/threads/T1 AND createTime > "2026-11-25T10:00:00Z"');
await c.post('AAA', 'hello'); assert.equal(calls.at(-1).init.method, 'POST'); assert.deepEqual(JSON.parse(calls.at(-1).init.body), { text: 'hello' }); assert.ok(!calls.at(-1).url.includes('messageReplyOption'));
await c.reply('spaces/AAA', 'spaces/AAA/threads/T1', 'ok'); assert.deepEqual(JSON.parse(calls.at(-1).init.body), { text: 'ok', thread: { name: 'spaces/AAA/threads/T1' } }); assert.match(calls.at(-1).url, /messageReplyOption=REPLY_MESSAGE_FALLBACK_TO_NEW_THREAD/);
const n = calls.length;
for (const bad of [() => c.post('spaces/../x', 'a'), () => c.post('AAA', '  '), () => c.post('AAA', 'x'.repeat(4097)), () => c.post('AAA', 'a', { thread: 'spaces/AAA/threads/T?x' }), () => c.listMessages('AAA', { since: '2026-11-25"' }), () => c.listMessages('AAA', { thread: 'x or y' })])
  assert.throws(bad, (e) => e instanceof ChatError && e.status === 400);
assert.equal(calls.length, n, 'a bad input never reaches Google');
await assert.rejects(() => c.listMessages('forbidden'), (e) => e.status === 403 && e.message === 'no access');
console.log('chat tests passed');

// Memory only (Drive v0.4.0 base): IndexedDB is never opened and the token is not in sessionStorage.
{
  const opened = []; const ss = new Map(); const loc = { origin: 'https://x.example', pathname: '/cb/', search: '', hash: '', assign(u) { loc.went = u; } };
  const env = { indexedDB: { open(n) { opened.push(n); throw new Error('no'); }, deleteDatabase() {} }, crypto: globalThis.crypto, location: loc, history: { replaceState() { loc.hash = ''; } },
    sessionStorage: { getItem: (k) => ss.get(k) ?? null, setItem: (k, v) => ss.set(k, v), removeItem: (k) => ss.delete(k) }, fetch: async () => ({ ok: true, status: 200, json: async () => ({ spaces: [] }) }) };
  const c = createChat({ clientId: 'cid', env }); c.signIn(); const st = new URL(loc.went).searchParams.get('state');
  loc.hash = `#access_token=SECRET&expires_in=3599&state=${st}`; await c.handleRedirect();
  assert.equal(opened.length, 0); assert.ok(![...ss.values()].some((v) => String(v).includes('SECRET')));
  console.log('chat memory-only: ok');
}

// Moved from Drive's tools/test-api-security.mjs (security.b, 25 Nov 2026): namespacing and the relay's scopes.
{
  const { RELAY_SCOPES } = await import(`../site/api/v${ma}/v${ma}.${mi}/v${ver}/chat.mjs`);
  const mk = (opts = {}) => { const ss = new Map(); const loc = { origin: 'https://x.example', pathname: '/cb/', search: '', hash: '', assign(u) { loc.went = u; } };
    const env = { indexedDB: undefined, crypto: globalThis.crypto, location: loc, history: { replaceState() {} }, sessionStorage: { getItem: (k) => ss.get(k) ?? null, setItem: (k, v) => ss.set(k, v), removeItem: (k) => ss.delete(k) }, fetch: async () => ({ ok: true, status: 200, json: async () => ({}) }) };
    return { d: createChat({ clientId: 'cid', env, ...opts }), loc, ss }; };
  const b = mk(); b.d.signIn(); assert.deepEqual([...b.ss.keys()], ['sw-chat-state']);
  assert.deepEqual(RELAY_SCOPES.map((s) => s.split('/').pop()).sort(), ['chat.messages.create', 'chat.spaces.readonly']);
  const m = mk({ scope: RELAY_SCOPES }); m.d.signIn(); assert.ok(!new URL(m.loc.went).searchParams.get('scope').includes('messages.readonly'));
  console.log('chat namespacing and relay scopes: ok');
}
