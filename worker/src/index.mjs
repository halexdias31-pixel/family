/* @family. — worker/src/index.mjs THE ONE ROUTER (owner, 8 Dec: the backend moves to Cloudflare Workers + D1; docs/cloudflare-plan.md).
   The front end calls one address, as it calls Apps Script's /exec today: GET with ?params is doGet, POST with a JSON body is doPost. Both
   run the very backend/*.gs code (worker/gen/backend.mjs, built by tools/worker-build.js) on the Ledger in D1 (store.mjs, book.mjs), with
   Apps Script's services given by google.mjs. A run that needs rows not yet read, or whose write lost a race, is run again from the start. */
import { backend, SPARSE } from '../gen/backend.mjs';
import { google } from './google.mjs';
import { Book } from './book.mjs';
import { snapshot, fetchRows, flush } from './store.mjs';

const TRIES = 12;           /* runs of one request: each NeedRows reads a block, each lost race reads the new version */
const CACHE = new Map();    /* CacheService: this isolate's memory (Apps Script's script cache is per project; a miss only costs a read) */
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
const MIME = { JSON: 'application/json; charset=utf-8', JAVASCRIPT: 'application/javascript; charset=utf-8', TEXT: 'text/plain; charset=utf-8', HTML: 'text/html; charset=utf-8', CSV: 'text/csv; charset=utf-8' };

/* A FIXED CLOCK, RANDOM AND IDS for the parity test only (vars FIXED_AT, FIXED_RANDOM, FIXED_UUID: never set in production). */
function fixed(env) {
  if (!env.FIXED_AT) return null;
  const at = Number(env.FIXED_AT), R = Date;
  const D = class extends R { constructor(...a) { if (a.length) super(...a); else super(at); } static now() { return at; } };
  return { Date: D, random: env.FIXED_RANDOM ? () => Number(env.FIXED_RANDOM) : null };
}

/* THE TEST'S IDS: one series a request (`x-test-seq`), started again on every run of it, so a run again makes the same ids. */
const fixedUuid = req => { const seq = Number(req.headers.get('x-test-seq') || 0); let n = 0; return () => '00000000-0000-4000-' + String(8000 + seq) + '-' + String(++n).padStart(12, '0'); };

export async function handle(req, env) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  const url = new URL(req.url);
  const parameter = {}, parameters = {};
  url.searchParams.forEach((v, k) => { if (!(k in parameter)) parameter[k] = v; (parameters[k] = parameters[k] || []).push(v); });
  const e = { parameter, parameters, queryString: url.search.slice(1), contextPath: '', contentLength: -1 };
  if (req.method === 'POST') { const body = await req.text(); e.postData = { contents: body, length: body.length, type: req.headers.get('content-type') || 'text/plain', name: 'postData' }; e.contentLength = body.length; }
  const db = env.DB, fx = fixed(env);
  for (let run = 0; run < TRIES; run++) {
    const snap = await snapshot(db, SPARSE);
    const book = new Book(snap), outbox = [], propsWrote = new Map();
    const G = google({ book, props: snap.props, propsWrote, cache: CACHE, outbox, env, self: url.origin + url.pathname,
      uuid: env.FIXED_UUID ? fixedUuid(req) : undefined, log: () => {} });
    const was = { Date: globalThis.Date, random: Math.random };
    let out;
    try {
      if (fx) { globalThis.Date = fx.Date; if (fx.random) Math.random = fx.random; }
      const B = backend(G);
      out = req.method === 'POST' ? B.doPost(e) : B.doGet(e);
    } finally { globalThis.Date = was.Date; Math.random = was.random; }
    if (book.need) { await fetchRows(db, snap, book.need); continue; }
    if (book.wrote || propsWrote.size || outbox.length) {
      const extra = [];
      propsWrote.forEach((v, k) => extra.push(v === null ? db.prepare('DELETE FROM _props WHERE k = ?').bind(k) : db.prepare('INSERT OR REPLACE INTO _props (k, v) VALUES (?, ?)').bind(k, v)));
      outbox.forEach(m => extra.push(db.prepare('INSERT INTO _outbox (at, mail) VALUES (?, ?)').bind(Date.now(), JSON.stringify(m))));
      if (!(await flush(db, snap, book, extra))) continue;
    }
    const text = out && out.getContent ? out.getContent() : '';
    const mime = out && out.getMimeType ? out.getMimeType() : 'TEXT';
    return new Response(text, { status: 200, headers: Object.assign({ 'Content-Type': MIME[mime] || MIME.TEXT, 'Cache-Control': 'no-store' }, CORS) });
  }
  return new Response(JSON.stringify({ error: 'busy: try again' }), { status: 503, headers: Object.assign({ 'Content-Type': MIME.JSON }, CORS) });
}

export default { fetch: (req, env) => handle(req, env) };
