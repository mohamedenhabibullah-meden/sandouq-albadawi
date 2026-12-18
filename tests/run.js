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
  assert.strictEqual(run(`mergeKind("expenses", [{id:"e",amount:400},{id:"n",amount:1}], EX).map(x => x.id).join()`), "n");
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
  assert.strictEqual(run(`due(getArr("b"))`), monthsSince(2026, 3) * 1000);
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
await ok("الترتيب: المنتظم فوق المتأخر، والأقل تأخراً أولاً", () => {
  resetData();
  run(`cu = {id:"a", role:"admin"}; CM = []; const n = nw(); getArr("b").forEach(x => CO.push({id:"k"+x.year+x.month,memberId:"b",amount:1000,...x}))`);
  assert.strictEqual(run(`memberList().map(u => u.id).join()`), "b,c,a,d");
});
await ok("حذف العضو: يختفي من القوائم وتبقى مساهماته والرصيد", () => {
  const before = run(`bal()`);
  run(`confirm = () => true; alert = () => {}; go = () => {}; CM = [{id:"c1",name:"ل",members:["b","c"]}]; deleteMember("b")`);
  assert.strictEqual(run(`memberList().map(u => u.id).join()`), "c,a,d");
  assert.strictEqual(run(`bal()`), before); assert.strictEqual(run(`U.find(u => u.id === "b").name`), "ب");
  assert.strictEqual(run(`CM[0].members.join()`), "c");
  run(`deleteMember("a")`); assert.ok(run(`memberList().some(u => u.id === "a")`), "لا يحذف حسابه");
});
await ok("مساهمة أخرى: تدخل الرصيد ولا تُحسب لعضو", () => {
  resetData();
  const before = run(`getArr("a").length`);
  run(`CO.push({id:"o",memberId:"other:لوحة",year:${NOW.y},month:${NOW.m},amount:700})`);
  assert.strictEqual(run(`bal()`), 700); assert.strictEqual(run(`getArr("a").length`), before);
  assert.strictEqual(run(`paidCount(${NOW.y}, ${NOW.m})`), 0); assert.strictEqual(run(`memberCos(CO).length`), 0);
  assert.strictEqual(run(`payer(CO[0])`), "أخرى: لوحة");
});
await ok("المحذوف لا يظهر في أي صفحة، والرصيد ثابت", () => {
  resetData();
  run(`U[1].name = "محذوف_للاختبار"; U[1].role = "deleted"; U[1].active = false; cu = {id:"a", role:"admin"}; CM = [];
    CO = [{id:"1",memberId:"b",year:${NOW.y},month:${NOW.m},amount:1000,date:td()}];
    EM = [{id:"e",title:"ح",status:"active",target:10,don:[{mid:"b",amount:5}]}]; MT = [{id:"m",title:"ج",mc:[{mid:"b",amount:5}]}]`);
  for (const p of ["pgD", "pgM", "pgEm", "pgMt", "pgStmt", "pgLog", "pgU"]) assert.ok(!run(`${p}()`).includes("محذوف_للاختبار"), p);
  assert.strictEqual(run(`activeMembers().length`), 2); assert.strictEqual(run(`shown(CO).length`), 0);
  assert.strictEqual(run(`memberCos(CO).length`), 0); assert.strictEqual(run(`bal()`), 1000);
});
/* ===== المزامنة: خادم وهمي وجهازان، بلا أي شبكة حقيقية ===== */
const server = { data: null, down: false, reject: false };
function device() {
  const st = {}, els = {}, mk = () => ({ ...el, innerHTML: "", value: "", textContent: "", style: {}, classList: el.classList, appendChild() {}, remove() {}, insertAdjacentHTML() {} });
  const q = s => els[s] || (els[s] = mk());
  const c = { console: { log() {}, error() {} }, Date, TextEncoder, crypto: ctx.crypto, matchMedia: ctx.matchMedia, addEventListener() {}, setTimeout: () => 0,
    history: { pushState() {}, replaceState() {} }, innerWidth: 1200, confirm: () => true, alert() {},
    fetch: async (u, o) => {
      if (server.down) throw new Error("offline");
      if (String(u).includes("save")) { if (!server.reject) server.data = JSON.parse(o.body); return { json: async () => ({ success: !server.reject }) }; }
      return { json: async () => ({ success: true, data: JSON.parse(JSON.stringify(server.data || {})) }) };
    },
    localStorage: { getItem: k => st[k] ?? null, setItem: (k, v) => st[k] = String(v), removeItem: k => delete st[k] },
    document: { querySelector: q, getElementById: s => q("#" + s), querySelectorAll: () => [], createElement: mk, body: { appendChild() {} }, documentElement: { setAttribute() {}, getAttribute() {} } } };
  c.window = c; vm.createContext(c);
  for (const f of files) vm.runInContext(src[f], c, { filename: f });
  return { run: x => vm.runInContext(x, c), q };
}
const settle = async d => { for (let i = 0; i < 500; i++) { await new Promise(r => setImmediate(r)); if (!d.run("saving || migrating")) return; } };
const fresh = () => {
  server.down = server.reject = false;
  server.data = { users: [
      { id: "u1", name: "مسؤول", username: "adm", password: "secret99", role: "admin", joinDate: "2026-01-01", active: true },
      { id: "u2", name: "تنفيذ", username: "ex", password: "x", role: "execution", joinDate: "2026-01-01", active: true },
      { id: "u3", name: "عضو", username: "m", password: "x", role: "member", phone: "22200000", joinDate: "2025-01-01", active: true }],
    contribs: [{ id: "k1", memberId: "u3", year: 2026, month: 1, amount: 1000 }], expenses: [{ id: "e1", desc: "d", amount: 500, date: "2026-02-01" }],
    committees: [{ id: "c1", name: "ل", members: [] }], emergencies: [], meetings: [] };
};
const open = async () => { const d = device(); await d.run("initApp()"); await settle(d); return d; };
const srvEx = id => server.data.expenses.find(e => e.id === id);

await ok("جهاز جديد بلا اتصال: لا بيانات افتراضية ولا دخول، والخادم سليم", async () => {
  fresh(); server.down = true; const a = await open();
  assert.strictEqual(a.run("U.length"), 0);
  server.down = false; await a.run("saveToSheets()");
  assert.strictEqual(server.data.contribs.length, 1); assert.strictEqual(server.data.users[0].password, "secret99");
});
await ok("جهاز بنسخة قديمة لا يمحو تعديل غيره", async () => {
  fresh(); const a = await open(), b = await open();
  a.run("EX[0].amount = 900"); await a.run("saveToSheets()");
  b.run("EX.push({id:'e2',desc:'z',amount:1,date:'2026-03-01'})"); await b.run("saveToSheets()");
  assert.strictEqual(srvEx("e1").amount, 900); assert.ok(srvEx("e2"));
});
await ok("المحذوف من جهاز لا يعيده جهاز آخر", async () => {
  fresh(); const a = await open(), b = await open();
  a.run("tomb('e1'); EX = []"); await a.run("saveToSheets()"); await b.run("saveToSheets()");
  assert.strictEqual(server.data.expenses.length, 0); assert.strictEqual(b.run("EX.length"), 0);
});
await ok("تعديل بلا اتصال يبقى بعد إعادة التحميل ويصل للخادم", async () => {
  fresh(); const a = await open(); server.down = true;
  a.run("CO.push({id:'off',memberId:'u3',year:2026,month:2,amount:1000})"); await a.run("saveToSheets()");
  server.down = false; await a.run("loadFromSheets()"); await settle(a);
  assert.ok(server.data.contribs.some(c => c.id === "off"));
});
await ok("رفض الخادم للحفظ يُظهر تنبيهاً", async () => {
  fresh(); const a = await open(); server.reject = true; a.run("toast = m => { globalThis.T = m }");
  a.run("EX[0].amount = 1"); await a.run("saveToSheets()"); assert.ok(a.run("globalThis.T"));
});
await ok("استعادة عنصر سبق حذفه تبقى بعد إعادة التحميل", async () => {
  fresh(); const a = await open(); a.run("tomb('e1'); EX = []"); await a.run("saveToSheets()");
  a.run("untomb(['e1']); EX = [{id:'e1',desc:'d',amount:500,date:'2026-02-01'}]"); await a.run("saveToSheets()"); await a.run("loadFromSheets()");
  assert.ok(a.run("EX.some(e => e.id === 'e1')"));
});
await ok("إعادة ترتيب الحقول لا تُعدّ تعديلاً", async () => {
  fresh(); const a = await open();
  a.run("EX[0] = {date: EX[0].date, amount: EX[0].amount, desc: EX[0].desc, id: EX[0].id}"); assert.ok(!a.run("hasDirty()"));
});
await ok("اللجنة التنفيذية لا تعدّل المسؤول ولا ترقّي إلى مسؤول", async () => {
  fresh(); const a = await open(); a.run("cu = U.find(u => u.id === 'u2')");
  const fill = o => Object.entries(o).forEach(([k, v]) => a.q(k).value = v);
  fill({ "#mu": "adm", "#mn": "x", "#mp": "hijack1", "#mh": "", "#mj": "2026-01-01", "#mr": "admin" });
  await a.run("uM({preventDefault(){}}, 'u1')"); await a.run("uM({preventDefault(){}}, 'u3')");
  assert.strictEqual(a.run("U.find(u => u.id === 'u1').password"), "secret99");
  assert.strictEqual(a.run("U.find(u => u.id === 'u3').role"), "member");
});
await ok("العضو العادي لا يرى الهواتف ولا التقارير", async () => {
  fresh(); const a = await open(); a.run("cu = U.find(u => u.id === 'u3')");
  assert.ok(!a.run("pgM()").includes("22200000")); assert.ok(a.run("pgR()").includes("غير مصرح"));
});
await ok("اسم فيه علامة اقتباس لا يدخل في onclick", async () => {
  fresh(); const a = await open();
  a.run(`cu = U[0]; U[2].name = "a');alert(1);//"; stmtUid = "u3"; stmtYear = 2026; exportStatement()`);
  const h = a.q("#mdb").innerHTML; assert.ok(h.includes("captureAndShare(this.dataset.t)") && !/onclick="[^"]*alert/.test(h));
});
await ok("تصدير المتأخرات يطابق السنة المعروضة", async () => {
  fresh(); const a = await open(); a.run("cu = U[0]; exportArrears(2026)");
  const want = a.run("fm(activeMembers().reduce((t, u) => t + due(getArr(u.id).filter(x => x.year === 2026)), 0))");
  assert.ok(a.q("#mdb").innerHTML.includes(">" + want + " أوقية قديمة<"));
});
await ok("الدفع الجزئي: الشهر غير مدفوع والمتبقي دَين", async () => {
  fresh(); const a = await open(); a.run("CO = [{id:'p',memberId:'u3',year:2025,month:1,amount:400}]");
  assert.strictEqual(a.run("getArr('u3')[0].due"), 600);
  assert.strictEqual(a.run("stmtRows(U[2], 2025)[0].st"), "partial");
  a.run("CO.push({id:'q',memberId:'u3',year:2025,month:1,amount:600})"); assert.ok(a.run("isPaid('u3', 2025, 1)"));
});

await ok("رسالة واتساب: المبلغ أرقام متصلة بلا فاصل آلاف", async () => {
  fresh(); const a = await open();
  a.run("cu = U[0]; U[2].joinDate = td(); CO = []; globalThis.open = u => { globalThis.W = u }; remindWA('u3')");
  const msg = decodeURIComponent(a.run("globalThis.W").split("?text=")[1]);
  assert.ok(msg.includes("1000 (أوقية قديمة)") && !msg.includes("\u202f"), msg);
});

await ok("خادم لا يحفظ active: المحذوف لا يُعدّ ولا يظهر بعد التحميل", async () => {
  fresh(); server.data.users.forEach(u => delete u.active);
  server.data.users.push({ id: "gone", name: "محذوف_تماما", username: "g", password: "x", role: "deleted", joinDate: "2025-01-01" });
  server.data.committees[0].members = ["gone"];
  const a = await open(); a.run("cu = U[0]");
  assert.strictEqual(a.run("activeMembers().length"), 3);
  for (const p of ["pgD", "pgM", "pgCm", "pgStmt", "pgLog", "pgU"]) assert.ok(!a.run(`${p}()`).includes("محذوف_تماما"), p);
  a.run("exportArrears()"); assert.ok(!a.q("#mdb").innerHTML.includes("محذوف_تماما"));
});

await ok("ملخص المجموعة: أرقام صحيحة متصلة بلا أسماء", async () => {
  fresh(); const a = await open(); a.run("cu = U[0]; CO.push({id:'s1',memberId:'u2',year:2026,month:1,amount:1000})");
  const t = a.run("groupSummary(2026, 1)");
  assert.ok(t.includes("ملخص يناير 2026") && t.includes("رصيد الصندوق: 1500 أوقية قديمة") && t.includes("وارد الشهر: 2000 أوقية قديمة"), t);
  assert.ok(t.includes("دفع 2 من 3 عضواً (67%)") && t.includes("لم يدفع بعد: 1"), t);
  assert.ok(!t.includes("\u202f") && !["مسؤول", "تنفيذ", "عضو\n"].some(n => t.includes(n)), t);
});

await ok("تذكير التالي: يتخطى من فُتح تذكيره ويعلّم ما أُرسل", async () => {
  fresh(); const a = await open();
  a.q("#rptYear").value = a.run("nw().y");
  a.run(`cu = U[0]; U.forEach(u => { u.joinDate = td(); u.phone = u.id === "u1" ? "" : "2220000" + u.id.slice(1) }); CO = []; globalThis.opened = []; globalThis.open = u => opened.push(u); toast = m => { globalThis.T = m }`);
  a.run("remindNext(); remindNext()"); assert.strictEqual(a.run("opened.length"), 2);
  assert.ok(a.run("opened[0]").includes("wa.me/2220000" + "2") && a.run("opened[1]").includes("wa.me/2220000" + "3"));
  assert.ok(a.run("remindedThisMonth('u2') && remindedThisMonth('u3') && !remindedThisMonth('u1')"));
  a.run("remindNext()"); assert.strictEqual(a.run("opened.length"), 2); assert.ok(a.run("globalThis.T").includes("كل المتأخرين"));
  a.run("U.forEach(u => u.role === 'admin' || (u.role = 'member')); cu = U[0]; rArr()");
  const h = a.q("#rpt").innerHTML; assert.ok(h.includes("لا رقم") && h.includes("إعادة") && h.includes("✓ " + a.run("td()")));
});

await ok("الأسماء القديمة للجان تُعرض بالجديدة", async () => {
  fresh(); server.data.committees = [{ id: "c2", name: "لجنة التنفيذ", desc: "متابعة الأحوال وإبلاغ لجنة التنفيذ", members: [] }, { id: "c3", name: "اللجنة الخارجية", members: [] }];
  server.data.expenses[0].com = "لجنة التنفيذ"; server.data.meetings = [{ id: "m", title: "الاجتماع السنوي لأسرة البدوي 2026", mc: [] }];
  const a = await open(), n = a.run("CM.map(c => c.name).join()");
  assert.strictEqual(n, "اللجنة التنفيذية,لجنة الشؤون الخارجية");
  assert.strictEqual(a.run("CM[0].desc"), "متابعة الأحوال وإبلاغ اللجنة التنفيذية");
  assert.strictEqual(a.run("renameOld('اللجنة التنفيذية')"), "اللجنة التنفيذية");
  assert.strictEqual(a.run("EX[0].com"), "اللجنة التنفيذية"); assert.ok(a.run("MT[0].title").includes("أسرة أهل البدوي"));
  assert.ok(!a.run("hasDirty()"), "إعادة التسمية عند العرض لا تُعدّ تعديلاً");
});

console.log(fails ? `\nفشل ${fails}` : "\nكل الاختبارات نجحت"); process.exit(fails ? 1 : 0);
})();
