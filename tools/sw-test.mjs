// sw-test.mjs — بيشغّل كل service worker في بيئة وهمية ويتأكد إنه معزول وآمن.
// مفيش متصفح: بنعمل mock لـ caches / fetch / Response / self وبنشغّل الكود زي ما هو.
import vm from 'node:vm';

class H {
  constructor(init) {
    this.m = new Map();
    if (init instanceof H) for (const [k, v] of init.m) this.m.set(k.toLowerCase(), v);
    else if (init && typeof init === 'object') for (const k of Object.keys(init)) this.m.set(k.toLowerCase(), String(init[k]));
  }
  get(k) { const v = this.m.get(String(k).toLowerCase()); return v === undefined ? null : v; }
  set(k, v) { this.m.set(String(k).toLowerCase(), String(v)); }
  has(k) { return this.m.has(String(k).toLowerCase()); }
  delete(k) { this.m.delete(String(k).toLowerCase()); }
  entries() { return [...this.m.entries()]; }
  forEach(fn) { for (const [k, v] of this.m) fn(v, k); }
}
class R {
  constructor(body, init = {}) {
    this._b = body == null ? '' : String(body);
    this.status = init.status === undefined ? 200 : init.status;
    this.statusText = init.statusText || '';
    this.headers = init.headers instanceof H ? init.headers : new H(init.headers || {});
    this.type = 'default';
    this.ok = this.status >= 200 && this.status < 300;
  }
  get body() { return this._b; }
  clone() { const c = new R(this._b, { status: this.status, statusText: this.statusText, headers: this.headers }); c.type = this.type; return c; }
  async text() { return this._b; }
  async blob() { return this._b; }
  static error() { const e = new R('', { status: 0 }); e.type = 'error'; e.ok = false; return e; }
}
let CURRENT_BASE = 'https://site.test/';
class Q {
  constructor(input, init = {}) {
    this.url = typeof input === 'string' ? new URL(input, init.base || CURRENT_BASE).href : input.url;
    this.method = (init.method || 'GET').toUpperCase();
    this.mode = init.mode || 'no-cors';
    this.cache = init.cache || 'default';
  }
  clone() { return new Q(this.url, { method: this.method, mode: this.mode, base: 'https://site.test/' }); }
}

function norm(u) {
  try { const x = new URL(typeof u === 'string' ? u : u.url, CURRENT_BASE); return x.origin + x.pathname; } catch { return String(u); }
}

export function makeEnv(origin, scopePath, opts = {}) {
  CURRENT_BASE = origin + scopePath;
  const log = [];
  const store = new Map(); // name -> Map(key -> R)
  class CacheStorageMock {
    async open(name) {
      if (!store.has(name)) store.set(name, new Map());
      const m = store.get(name);
      return {
        async add(req) {
          const k = norm(req);
          const r = await opts.fetchImpl(new Q(k));
          if (!r || !r.ok) throw new Error('add failed ' + k);
          m.set(k, r);
          log.push('add:' + k);
        },
        async addAll(list) { for (const r of list) await this.add(r); },
        async put(req, res) { m.set(norm(req), res); log.push('put:' + norm(req)); },
        async match(req) { return m.get(norm(req)) || undefined; },
        async keys() { return [...m.keys()].map((k) => new Q(k)); },
        async delete(req) { return m.delete(norm(req)); }
      };
    }
    async keys() { return [...store.keys()]; }
    async delete(name) { log.push('delete:' + name); return store.delete(name); }
    async has(name) { return store.has(name); }
    async match(req) { for (const m of store.values()) { const h = m.get(norm(req)); if (h) return h; } return undefined; }
  }
  const cacheApi = new CacheStorageMock();
  const listeners = {};
  const self = {
    location: { origin },
    registration: { scope: origin + scopePath, active: opts.hasActive ? { state: 'activated' } : null },
    addEventListener(type, fn) { (listeners[type] = listeners[type] || []).push(fn); },
    skipWaiting() { log.push('skipWaiting'); return Promise.resolve(); },
    clients: { claim() { log.push('claim'); return Promise.resolve(); }, async matchAll() { return []; } }
  };
  const sandbox = {
    self, caches: cacheApi, CacheStorage: CacheStorageMock,
    clients: self.clients, registration: self.registration, skipWaiting: () => self.skipWaiting(),
    fetch: (r) => opts.fetchImpl(r),
    Response: R, Request: Q, Headers: H, URL, Promise, console: { warn() {}, error() {}, log() {} },
    setTimeout: (fn, ms) => (ms && ms >= 10000 ? 0 : setTimeout(fn, ms)),
    clearTimeout, location: { origin }
  };
  sandbox.globalThis = sandbox;
  return { sandbox, log, store, listeners, self, CacheStorageMock };
}

export async function runSW(src, origin, scopePath, opts = {}) {
  const env = makeEnv(origin, scopePath, opts);
  const ctx = vm.createContext(env.sandbox);
  try { vm.runInContext(src, ctx, { filename: 'sw.js', timeout: 5000 }); }
  catch (e) { return { env, loadError: e }; }
  return { env, loadError: null };
}

export function fire(env, type, event) {
  const hs = env.listeners[type] || [];
  const waits = [];
  const ev = Object.assign({
    waitUntil(p) { waits.push(Promise.resolve(p)); },
    respondWith(p) { this.__resp = Promise.resolve(p); }
  }, event);
  for (const h of hs) { try { h(ev); } catch (e) { ev.__err = e; } }
  return { ev, waits };
}

export const tick = (n = 12) => new Promise((r) => { let i = 0; const f = () => (++i >= n ? r() : setTimeout(f, 0)); f(); });
export { R as FakeResponse, H as FakeHeaders, Q as FakeRequest };
