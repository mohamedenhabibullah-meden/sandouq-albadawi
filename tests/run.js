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
/* ===== الحسابات ===== */
const NOW = run(`nw()`), monthsSince = (jy, jm) => (NOW.y - jy) * 12 + (NOW.m - jm) + 1;
const resetData = () => run(`U = [
  {id:"a",name:"أ",role:"member",active:true,joinDate:"2026-01-01"},
  {id:"b",name:"ب",role:"member",active:true,joinDate:"2026-03-01"},
  {id:"c",name:"ج",role:"member",active:true,joinDate:"2026-12-31"},
  {id:"d",name:"د",role:"member",active:false,joinDate:"2026-01-01"}]; CO = []; EX = []; EM = []; MT = [];`);
await ok("قراءة التاريخ نصاً: لا إزاحة شهر (حدود الشهر والسنة)", () => {
  assert.strictEqual(run(`JSON.stringify(ymd("2026-01-01"))`), '{"y":2026,"m":1}');
  assert.strictEqual(run(`JSON.stringify(ymd("2026-12-31"))`), '{"y":2026,"m":12}');
  assert.ok(run(`inYM("2026-03-01", 2026, 3)`) && !run(`inYM("2026-03-01", 2026, 2)`) && run(`inY("2025-12-31", 2025)`));
  assert.ok(run(`ymd("")`) === null && run(`ymd("abc")`) === null && !run(`inY(undefined, 2026)`));
});
await ok("المتأخرات: العدد من تاريخ الانضمام حتى الشهر الحالي ناقص المدفوع", () => {
  resetData();
  assert.strictEqual(run(`getArr("a").length`), monthsSince(2026, 1));
  assert.strictEqual(run(`getArr("b").length`), monthsSince(2026, 3));
  run(`CO.push({id:"1",memberId:"a",year:2026,month:1,amount:1000},{id:"2",memberId:"a",year:2026,month:2,amount:1000})`);
  assert.strictEqual(run(`getArr("a").length`), monthsSince(2026, 1) - 2);
  assert.strictEqual(run(`getArr("a").some(x => x.month === 1 || x.month === 2)`), false);
});
await ok("المتأخرات: عضو بدأ في 31 ديسمبر يبدأ حسابه من شهر 12 لا 1", () => {
  assert.strictEqual(run(`getArr("c").length`), monthsSince(2026, 12));
  assert.strictEqual(run(`getArr("c")[0] && getArr("c")[0].month`), 12);
});
await ok("المتأخرات: تاريخ انضمام فارغ أو تالف لا يكسر الحساب", () => {
  run(`U.push({id:"z",name:"ز",role:"member",active:true,joinDate:"غير صالح"})`);
  assert.deepStrictEqual(run(`getArr("z")`).length, 0);
  run(`U.push({id:"y",name:"ي",role:"member",active:true})`); assert.ok(run(`getArr("y").length`) >= 0);
  run(`U = U.filter(u => u.id !== "z" && u.id !== "y")`);
});
await ok("مبلغ المتأخرات = عدد الأشهر × الاشتراك", () => {
  assert.strictEqual(run(`getArr("b").length * A`), monthsSince(2026, 3) * 1000);
});
await ok("نسبة التحصيل: مساهمات مكررة لنفس العضو تُحسب مرة واحدة", () => {
  resetData();
  const pay = (id, mid) => run(`CO.push({id:"${id}",memberId:"${mid}",year:${NOW.y},month:${NOW.m},amount:1000})`);
  pay("p1", "a"); pay("p2", "a"); pay("p3", "a");           /* ثلاث مرات لنفس العضو */
  assert.strictEqual(run(`paidCount(${NOW.y}, ${NOW.m})`), 1);
  pay("p4", "d");                                          /* عضو معطّل لا يُحسب */
  assert.strictEqual(run(`paidCount(${NOW.y}, ${NOW.m})`), 1);
  assert.ok(run(`pgD()`).includes("33%"), "1 من 3 أعضاء فعّالين = 33%");
  pay("p5", "b"); pay("p6", "c");
  assert.strictEqual(run(`paidCount(${NOW.y}, ${NOW.m})`), 3);
  assert.ok(run(`pgD()`).includes("100%") && !run(`pgD()`).includes("167%"));
});
await ok("الرصيد والوارد والصادر مع مبالغ عشرية وكبيرة", () => {
  resetData();
  run(`CO.push({id:"1",memberId:"a",year:2026,month:1,amount:1000.5},{id:"2",memberId:"b",year:2026,month:1,amount:2000})`);
  run(`EX.push({id:"e1",amount:500.25,date:"2026-01-31"},{id:"e2",amount:99,date:"2026-02-01"})`);
  assert.strictEqual(run(`tCo()`), 3000.5); assert.strictEqual(run(`tEx()`), 599.25); assert.strictEqual(run(`bal()`), 2401.25);
});
await ok("المصروفات تتوزع على الأشهر والسنوات دون فقد أو تكرار", () => {
  const ex = [["2025-12-31", 10], ["2026-01-01", 20], ["2026-01-31", 30], ["2026-02-01", 40], ["2026-12-31", 50]];
  run(`EX = ${JSON.stringify(ex.map(([d, a], i) => ({ id: "x" + i, date: d, amount: a })))}`);
  const y26 = run(`EX.filter(e => inY(e.date, 2026)).reduce((s, e) => s + e.amount, 0)`);
  const months = run(`[1,2,3,4,5,6,7,8,9,10,11,12].map(m => EX.filter(e => inYM(e.date, 2026, m)).reduce((s, e) => s + e.amount, 0))`);
  assert.strictEqual(y26, 140); assert.strictEqual(months.reduce((a, b) => a + b, 0), 140);
  assert.strictEqual(months[0], 50); assert.strictEqual(months[1], 40); assert.strictEqual(months[11], 50);
  assert.strictEqual(run(`tEx()`), 150); /* 140 في 2026 + 10 في 2025 = الإجمالي */
});
await ok("كشف الحساب: الأشهر الاثنا عشر تتوزع على 4 حالات ومجموعها صحيح", () => {
  resetData();
  run(`CO.push({id:"1",memberId:"b",year:2026,month:3,amount:1000},{id:"2",memberId:"b",year:2026,month:5,amount:1500})`);
  const r = run(`stmtRows(U.find(u => u.id === "b"), 2026)`);
  const cnt = k => r.filter(x => x.st === k).length;
  assert.strictEqual(cnt("paid") + cnt("unpaid") + cnt("before") + cnt("future"), 12);
  assert.strictEqual(cnt("before"), 2);                           /* يناير وفبراير قبل الانضمام */
  assert.strictEqual(r.filter(x => x.st === "paid").reduce((s, x) => s + x.amount, 0), 2500);
  const lastM = NOW.y === 2026 ? NOW.m : (NOW.y > 2026 ? 12 : 0);
  assert.strictEqual(cnt("unpaid"), Math.max(0, lastM - 3 + 1 - 2));  /* من مارس حتى الآن ناقص شهرين مدفوعين */
  assert.strictEqual(run(`stmtRows(U.find(u => u.id === "b"), 2025).every(x => x.st === "before")`), true);
});
await ok("كشف الحساب يطابق getArr لنفس العضو", () => {
  const sum = run(`YEARS.reduce((t, y) => t + stmtRows(U.find(u => u.id === "b"), y).filter(x => x.st === "unpaid").length, 0)`);
  assert.strictEqual(sum, run(`getArr("b").length`));
});
await ok("تحويل المبالغ: نص رقمي يصير رقماً، وغير الصالح يُرفض", () => {
  assert.strictEqual(run(`numAmt({amount:"1000"}).amount`), 1000);
  assert.strictEqual(run(`numAmt({amount:" 250.5 "}).amount`), 250.5);
  assert.strictEqual(run(`typeof numAmt({amount:"abc"}).amount`), "string");
  assert.strictEqual(run(`posNum("2500")`), 2500);
  assert.strictEqual(run(`posNum("-5") + posNum("0") + posNum("abc") + posNum("") + posNum(null)`), 0);
});
await ok("تنسيق الأرقام", () => { assert.strictEqual(run(`fm(0)`), "0"); assert.ok(/^1.000$/.test(run(`fm(1000)`).replace(/\s|\u202f|\u00a0/g, "").replace(/(\d)(\d{3})/, "$1.$2"))); });
await ok("تقدّم الحالة المستعجلة: نسبة المجموع من المطلوب لا تتجاوز 100%", () => {
  run(`EM = [{id:"m1",title:"ت",status:"active",target:1000,don:[{amount:400},{amount:900}]}]`);
  const html = run(`pgEm()`);
  assert.ok(html.includes("width:100%") && !html.includes("width:130%"));
});
console.log(fails ? `\nفشل ${fails}` : "\nكل الاختبارات نجحت"); process.exit(fails ? 1 : 0);
})();
