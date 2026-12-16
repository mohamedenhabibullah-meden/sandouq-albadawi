"use strict";
/* يخزّن ملفات الواجهة فقط ليعمل التطبيق بسرعة وبدون اتصال؛ طلبات البيانات (Google Sheets) لا تُخزَّن أبداً. */
const CACHE = "sandouq-v1";
const ASSETS = ["./", "index.html", "icon.svg", "manifest.json", "css/base.css", "css/layout.css", "css/components.css", "css/welcome.css",
  "js/config.js", "js/utils.js", "js/data.js", "js/store.js", "js/auth.js", "js/ui.js", "js/export.js",
  "js/pages/dashboard.js", "js/pages/members.js", "js/pages/statements.js", "js/pages/activity.js", "js/pages/contributions.js", "js/pages/expenses.js",
  "js/pages/committees.js", "js/pages/emergencies.js", "js/pages/meetings.js", "js/pages/account.js", "js/pages/reports.js", "js/pages/users.js"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  /* الشبكة أولاً حتى تصل التحديثات، وعند الانقطاع نعود للنسخة المخزّنة */
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
