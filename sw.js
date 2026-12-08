/* 카톡 업로더 서비스워커 — 카톡 '공유'로 들어온 파일(POST /share)을 받아 IndexedDB에 넣고 첫 화면으로 보냄.
   정적 호스팅(GitHub Pages)은 POST를 못 받으므로 여기서 가로챈다. */
const CACHE = 'kakao-uploader-v4';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });

function idb() {
  return new Promise((ok, no) => { const r = indexedDB.open('kakao-uploader', 1); r.onupgradeneeded = () => r.result.createObjectStore('inbox', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
}
async function putInbox(item) { const db = await idb(); await new Promise((ok, no) => { const t = db.transaction('inbox', 'readwrite'); t.objectStore('inbox').put(item); t.oncomplete = ok; t.onerror = () => no(t.error); }); }

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method === 'POST' && url.pathname.endsWith('/share')) {
    e.respondWith((async () => {
      try {
        const fd = await e.request.formData(), files = fd.getAll('file').filter(f => f && f.size);
        const text = fd.get('text') || '', title = fd.get('title') || '';
        const now = Date.now();
        // 파일 종류는 이름·형식 대신 내용 첫 바이트로 판단 (카톡이 형식을 비워서 보낼 때가 있음)
        const kindOf = async f => {
          const b = new Uint8Array(await f.slice(0, 16).arrayBuffer()), s = String.fromCharCode(...b);
          if (b[0] === 0xFF && b[1] === 0xD8) return 'img';
          if (s.startsWith('\x89PNG') || s.startsWith('GIF8') || (s.startsWith('RIFF') && s.slice(8, 12) === 'WEBP')) return 'img';
          if (s.slice(4, 8) === 'ftyp') return /^(hei|hev|mif|msf|avi)/.test(s.slice(8, 12)) ? 'img' : 'media';
          if (/^image\//.test(f.type)) return 'img';
          if (/^(video|audio)\//.test(f.type) || b.includes(0)) return 'media';
          return 'text';
        };
        if (files.length) for (const [i, f] of files.entries()) {
          const k = await kindOf(f), id = now + '-' + String(i).padStart(4, '0');
          // 사진은 그대로(Blob) 보관 → 첫 화면에서 현장·날짜를 고르고 구글 드라이브로 보냄
          if (k === 'img') await putInbox({ id, kind: 'photo', name: f.name || 'photo.jpg', type: f.type, lm: f.lastModified || 0, blob: new Blob([await f.arrayBuffer()], { type: f.type || 'image/jpeg' }), at: now + i });
          else if (k === 'media') await putInbox({ id, kind: 'skip', name: f.name || '', at: now + i });
          else await putInbox({ id, name: f.name || 'KakaoTalk.txt', text: await f.text(), at: now + i });
        }
        else if (String(text).length > 20) await putInbox({ id: now + '-t', name: (title || 'KakaoTalk') + '.txt', text: String(text), at: now });
      } catch (err) { /* 받은 게 없으면 첫 화면에서 안내 */ }
      return Response.redirect(new URL('./?shared=1', self.registration.scope).href, 303);
    })());
    return;
  }
  if (e.request.method === 'GET' && url.origin === location.origin) {
    // 화면 파일은 네트워크 먼저, 안 되면 저장본 (인터넷이 없어도 앱이 열리게)
    e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
  }
});
