"use strict";
/* اختبارات بلا مكتبات: node tests/run.js
   1) كل معالج في HTML/JS (onclick/onsubmit/onchange/oninput) يشير إلى دالة معرّفة فعلاً.
   2) منطق الحسابات الحرجة: المتأخرات، الرصيد، الحذف، كلمات المرور. */
const fs = require("fs"), vm = require("vm"), path = require("path"), assert = require("assert");
const root = path.join(__dirname, "..");
const files = ["config", "utils", "data", "store", "auth", "ui", "export", "pages/dashboard", "pages/members", "pages/statements", "pages/activity", "pages/contributions", "pages/expenses", "pages/committees", "pages/emergencies", "pages/meetings", "pages/account", "pages/reports", "pages/users"];
const store = {}, el = { innerHTML: "", classList: { toggle() {}, add() {}, remove() {} }, style: {}, dataset: {}, querySelector: () => null, addEventListener() {} };
const ctx = { console, Date, TextEncoder, crypto: require("crypto").webcrypto, matchMedia: () => ({ matches: false }), addEventListener() {},
  localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => store[k] = v, removeItem: k => delete store[k] },
  document: { querySelector: () => el, getElementById: () => el, querySelectorAll: () => [], createElement: () => ({ ...el, appendChild() {} }), body: { appendChild() {} }, documentElement: { setAttribute() {} } } };
ctx.window = ctx; vm.createContext(ctx);
const src = {}; for (const f of files) { src[f] = fs.readFileSync(path.join(root, "js", f + ".js"), "utf8"); vm.runInContext(src[f], ctx, { filename: f }); }
const run = c => vm.runInContext(c, ctx);
let fails = 0; const ok = async (n, c) => { try { await c(); console.log("✓", n); } catch (e) { fails++; console.log("✗", n, "\n   ", e.message); } };

(async () => {
await ok("كل المعالجات تشير إلى دوال معرّفة", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8"), all = html + Object.values(src).join("\n");
  const names = new Set(); for (const m of all.matchAll(/\bon(?:click|submit|change|input)=\\?["']([^"']+)["']/g)) for (const c of m[1].matchAll(/(?<![\w.$'"])([A-Za-z_$][\w$]*)\s*\(/g)) names.add(c[1]);
  const skip = new Set(["if", "confirm", "alert", "Q", "event", "loadFromSheets", "go", "cM", "tSb"]);
  const missing = [...names].filter(n => !skip.has(n) && run(`typeof ${n}`) !== "function");
  assert.strictEqual(missing.join(","), "");
});
run(`const d = defs(); U = d.u; CO = []; EX = []; EM = []; MT = []; CM = d.cm; pa = () => {};`);
await ok("المتأخرات: عضو انضم هذا الشهر بلا دفع = شهر واحد", () => {
  const n = run(`nw()`); run(`U[0].joinDate = "${n.y}-${String(n.m).padStart(2, "0")}-01"`);
  assert.strictEqual(run(`getArr("u1").length`), 1);
  run(`CO.push({id:"c",memberId:"u1",year:${n.y},month:${n.m},amount:1000})`);
  assert.strictEqual(run(`getArr("u1").length`), 0);
});
await ok("الرصيد = الوارد - الصادر", () => { run(`EX.push({id:"e",amount:400})`); assert.strictEqual(run(`bal()`), 600); });
await ok("الحذف لا يعود بعد الدمج مع نسخة الخادم", () => {
  run(`tomb("e"); EX = EX.filter(e => e.id !== "e")`);
  assert.strictEqual(run(`mergeById(notTomb([{id:"e",amount:400},{id:"n",amount:1}]), EX).map(x => x.id).join()`), "n");
});
await ok("كلمة المرور: تجزئة وتحقق وترحيل", async () => {
  run(`U[0].password = "1234"`); await run(`migratePasswords()`);
  assert.ok(run(`isHashed(U[0].password)`));
  assert.ok(await run(`checkPw("1234", U[0].password)`)); assert.ok(!(await run(`checkPw("bad", U[0].password)`)));
});
await ok("العضو العادي لا يرى السجل ولا الكشوف", () => { run(`cu = {id:"x", role:"member"}`); assert.ok(!run(`can("view_stmt")`) && !run(`can("view_log")`) && !run(`can("manage_usr")`)); });
console.log(fails ? `\nفشل ${fails}` : "\nكل الاختبارات نجحت"); process.exit(fails ? 1 : 0);
})();
