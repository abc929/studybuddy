/* Public static shell only. Never cache Firebase, authentication endpoints,
 * student records, cloud responses, query-based snapshots or arbitrary requests. */
const CACHE='cloudberry-static-20261230-wellness';
const FILES=[
  "./index.html",
  "./manifest.webmanifest",
  "./icons/cloudberry-192.png",
  "./icons/cloudberry-512.png",
  "./icons/apple-touch-icon.png",
  "./firebase-config.js",
  "./device-connection.js?v=20261228",
  "./study-planner.js",
  "./math-assignment.js?v=20261221-lock1",
  "./v2/holiday-week.js?v=20261228-device",
  "./v2/schoolwork-recovery.js?v=20261223",
  "./cloud-sync.js?v=20261228-device",
  "./study-tabs.js?v=20261022-clean2",
  "./parent-activity.js?v=20261223-curriculum",
  "./independent-reading.js?v=20261029",
  "./v2/parent-overview.js?v=20261227-division",
  "./v2/review-queue.js",
  "./v2/learning-passport.js?v=20261217",
  "./v2/foundations-week.js?v=20261217",
  "./v2/print-center.js",
  "./v2/language-explorer.js?v=20261217-mic3",
  "./v2/portfolio-history.js?v=20261217-recovery1",
  "./v2/read-only.js?v=20261217",
  "./v2/curriculum-content.js?v=20261227-holiday",
  "./v2/curriculum.js?v=20261227-holiday",
  "./v2/clockmaker-progress.js?v=20261227-reflections",
  "./wellness.js?v=20261230",
  "./install-app.js?v=20261228"
];
const SCOPE=self.registration.scope;
const urlFor=path=>new URL(path,SCOPE).href;
const SHELL=new Set(FILES.map(urlFor));
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES.map(urlFor))));
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const name of await caches.keys())if(name.startsWith('cloudberry-static-')&&name!==CACHE)await caches.delete(name);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||new URL(req.url).origin!==new URL(SCOPE).origin)return;
  const url=new URL(req.url);
  if(req.mode==='navigate'){
    // OAuth return parameters and shared snapshot URLs must never be cached.
    if(url.search||url.hash||![urlFor('./'),urlFor('./index.html')].includes(url.href))return;
    event.respondWith(fetch(req).catch(async()=>{
      const saved=await caches.match(urlFor('./index.html'),{cacheName:CACHE});
      return saved||new Response('Connect to Wi-Fi, then reopen Cloudberry Academy.',{status:503,headers:{'Content-Type':'text/plain'}});
    }));
    return;
  }
  if(!SHELL.has(req.url))return;
  event.respondWith((async()=>{
    try{return await fetch(req);}catch(error){
      const saved=await caches.match(req.url,{cacheName:CACHE});
      if(saved)return saved;
      throw error;
    }
  })());
});
