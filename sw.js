/* 작가의 도구들 — 인터넷이 없을 때 저장본으로 연다 (2026-12-15, 작가가 정함)

   깃허브의 apps/ 맨 위에 sw.js로 올린다(다른 앱들과 같은 자리 — 그래야 모든 앱을 맡는다). 앱마다 한 줄로 등록한다.
   · 같은 주소(apps/)의 파일: 인터넷이 있으면 늘 새로 받아 보여 주고 저장본을 바꿔 둔다. 받지 못하면(또는 화면을 여는 데 4초 넘게 걸리면) 저장본.
     → 고쳐 올린 앱은 인터넷이 있을 때 전과 똑같이 바로 뜬다.
   · 글꼴(구글): 저장본을 먼저 쓰고 뒤에서 새로 받는다.
   · 그 밖(수파베이스, 글감통 서버 localhost, 라이브러리): 손대지 않는다. 기록을 쌓아 두었다가 올리는 것은 앱마다의 일이다.
   · CORE: 한 앱만 열어도 함께 받아 두는 화면들. 앱이 「fresh」를 보내면(한 시간에 한 번) 다시 받아 둔다.
   **이 이름(apps/sw.js)은 2026년 8월부터 옛 궁리(아이폰)와 강연 폰 앱(lecture-phone.html)이 쓰던 파일이다 — 12월 15일에 이 파일로 바뀌었다**(옛 것은 맥의 index/sw.js에 남아 있다).
   타이핑은 CORE에 넣지 않는다. 노트(note.html)는 2026년 12월 21일 밤에 걷어 CORE에서 뺐다. 파일 이름을 바꾸거나 밖에서 쓸 앱이 늘면 CORE를 고친다. 저장본을 모두 버리려면 VER를 올린다. */
const VER = 'v1', PAGES = 'apps-' + VER, FONTS = 'fonts-' + VER;
const CORE = ['madang.html', 'ticket.html', 'daechul.html', 'sai.html', 'bangjeom.html', 'dari.html', 'manual.html', 'sijak.html', 'gungri.html',
              'snap.html', 'snap-icon.png', 'dari-icon.png', 'seoga-phone.html',   /* 12월 16일 — 아이폰 첫 화면에 이것만 둔다 */
              'lecture-phone.html', 'lecture-phone-icon.png',   /* 강연 폰 앱 — 전부터 이 이름(sw.js)을 불러 인터넷 없는 강연장에서 열던 앱이다. 빼지 않는다 */
              'madang-icon.png', 'ticket-icon.png', 'bangjeom-icon.png',
              'typewriter.html', 'gungri-kdh.woff2',
              'iwrite.html', 'iwrite-icon.png'];   /* 12월 27일 밤 늦게 — 입력기 iwrite(타자기를 열던 곳이 모두 이것을 연다) */   /* 12월 17일 밤 — 타자기는 밖에서 생각날 때 여는 앱(궁리 시간의 앱)이 되었다. 김동훈 타자기 서체 파일도 */
const WAIT = 4000;

const fill = async how => {
  const c = await caches.open(PAGES);
  await Promise.all(CORE.map(async u => {
    try{ const r = await fetch(u, { cache: how }); if (r.ok) await c.put(u, r); }catch(e){ /* 없는 파일 · 연결 없음 — 다음에 */ }
  }));
};

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(fill('reload')); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== PAGES && k !== FONTS) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('message', e => { if (e.data === 'fresh') e.waitUntil(fill('no-cache')); });

const OFF = () => new Response(
  '<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>연결 없음</title>' +
  '<body style="font-family:-apple-system,sans-serif;max-width:30em;margin:18vh auto;padding:0 1.4em;line-height:1.8;color:#333">' +
  '<p><b>인터넷에 연결되어 있지 않습니다.</b></p><p>이 화면은 이 기기에 저장해 둔 것이 없어 열지 못했습니다. 인터넷이 있을 때 한 번 열어 두면 다음부터는 연결 없이도 열립니다.</p>' +
  '<p><a href="madang.html">마당으로</a></p></body></html>',
  { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });

async function sameOrigin(req){
  const c = await caches.open(PAGES), nav = req.mode === 'navigate';
  const saved = () => c.match(req, { ignoreSearch: true });
  const net = fetch(req).then(r => { if (r.ok) c.put(new Request(new URL(req.url).pathname), r.clone()).catch(() => {}); return r; });
  if (nav){
    const old = await saved();
    if (old){   /* 느린 연결 — 4초 안에 오지 않으면 저장본을 보이고, 새 판은 뒤에서 받아 둔다 */
      const first = await Promise.race([net.catch(() => null), new Promise(ok => setTimeout(() => ok(null), WAIT))]);
      if (first) return first;
      net.catch(() => {});
      return old;
    }
  }
  try{ return await net; }
  catch(e){ return (await saved()) || (nav ? OFF() : Response.error()); }
}

async function font(req){
  const c = await caches.open(FONTS), old = await c.match(req);
  const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()).catch(() => {}); return r; });
  if (old){ net.catch(() => {}); return old; }
  return net;
}

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin === self.location.origin) e.respondWith(sameOrigin(req));
  else if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') e.respondWith(font(req));
});
