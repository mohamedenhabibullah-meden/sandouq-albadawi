"use strict";
/* تحميل وحفظ البيانات (Google Sheets أو localStorage) */

let U = [], CO = [], CM = [], EX = [], EM = [], MT = [];

function defs() {
  const u = [{ id: "u1", name: "محمدن محمد البدوي", username: "محمدن", password: "1234", role: "admin", phone: "", joinDate: "2026-01-01", active: true }];
  const co = [];
  for (let m = 1; m <= 7; m++) co.push({ id: gid(), memberId: "u1", year: 2026, month: m, amount: A, date: `2026-${String(m).padStart(2, "0")}-01`, by: "system" });
  const cm = [
    { id: "c1", name: "لجنة معرفة الأحوال", role: "conditions", desc: "متابعة أحوال الأسر ومعرفة الحالات الطارئة وإبلاغ لجنة التنفيذ", members: [] },
    { id: "c2", name: "لجنة التنفيذ", role: "execution", desc: "إدارة الصرف واتخاذ القرارات المالية وتنفيذ أوامر الصندوق", members: [] },
    { id: "c3", name: "اللجنة الخارجية", role: "external", desc: "إدارة العلاقات الخارجية مع باقي الأهل والعائلات", members: [] }
  ];
  return { u, co, cm };
}

async function loadFromSheets() {
  if (!API_URL) return false;
  try {
    const res = await fetch(API_URL + "?action=load");
    const json = await res.json();
    if (!json.success || !json.data) return false;
    const d = json.data;
    const nd = v => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}T/.test(v)) ? new Date(v).toISOString().slice(0, 10) : v;
    const fixRow = o => { if (!o || typeof o !== "object") return o; for (const k of ["date", "joinDate"]) if (k in o) o[k] = nd(o[k]); for (const k of ["password", "username", "phone", "id", "memberId"]) if (k in o && o[k] !== "" && o[k] != null) o[k] = String(o[k]); return o; };
    for (const k of Object.keys(d)) if (Array.isArray(d[k])) d[k].forEach(fixRow);
    U = notTomb(d.users).map(fixUser).filter(Boolean);
    CO = notTomb(d.contribs).map(numAmt).filter(c => c && c.memberId && typeof c.amount === "number");
    CM = notTomb(d.committees).filter(c => c && c.id && c.name);
    CM.forEach(c => { if (!Array.isArray(c.members)) c.members = []; });
    EX = notTomb(d.expenses).map(numAmt).filter(e => e && typeof e.amount === "number");
    EM = notTomb(d.emergencies).filter(e => e && e.id);
    EM.forEach(e => { if (!Array.isArray(e.don)) e.don = []; });
    MT = notTomb(d.meetings).filter(m => m && m.id);
    MT.forEach(m => { if (!Array.isArray(m.mc)) m.mc = []; });
    if (!U.length) { const def = defs(); U = def.u; CO = def.co; CM = def.cm; await saveToSheets(); }
    paLocal();
    return true;
  } catch (e) { console.error("Sheets load error:", e); return false; }
}

/* دمج بسيط حسب المعرّف (id): يبقي كل عنصر من أي من المصدرين، والنسخة
   المحلية تطغى عند تطابق نفس المعرّف. هذا يقلّل من ضياع التعديلات حين
   يحفظ عضوان من لجنة التنفيذ في نفس اللحظة تقريباً: كل إضافة جديدة لها
   معرّف مختلف فتُحفظ الاثنتان معاً بدل أن تمحو إحداهما الأخرى. */
function mergeById(remoteArr, localArr) {
  const map = new Map();
  safeArr(remoteArr).forEach(item => { if (item && item.id) map.set(item.id, item); });
  safeArr(localArr).forEach(item => { if (item && item.id) map.set(item.id, item); });
  return Array.from(map.values());
}

/* حفظ واحد في كل مرة: إن جاء طلب حفظ أثناء حفظ جارٍ نؤجله ونعيده بعده،
   حتى لا يتداخل طلبان من نفس الجهاز ويمحو أحدهما الآخر. */
let saving = false, savePending = false;
async function saveToSheets() {
  paLocal();
  if (!API_URL) return;
  if (saving) { savePending = true; return; }
  saving = true; showSync();
  try { do { savePending = false; await doSave(); } while (savePending); }
  finally { saving = false; hideSync(); }
}
async function doSave() {
  try {
    const freshRes = await fetch(API_URL + "?action=load");
    const freshJson = await freshRes.json();
    if (freshJson && freshJson.success && freshJson.data) {
      const d = freshJson.data;
      U = mergeById(notTomb(d.users).map(fixUser).filter(Boolean), U);
      CO = mergeById(notTomb(d.contribs), CO);
      CM = mergeById(notTomb(d.committees), CM);
      EX = mergeById(notTomb(d.expenses), EX);
      EM = mergeById(notTomb(d.emergencies), EM);
      MT = mergeById(notTomb(d.meetings), MT);
    }
  } catch (e) {
    console.error("تعذّر جلب أحدث نسخة قبل الحفظ، سيتم حفظ النسخة المحلية كما هي:", e);
  }
  try {
    await fetch(API_URL + "?action=save", {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify({ users: U, contribs: CO, expenses: EX, committees: CM, emergencies: EM, meetings: MT })
    });
  } catch (e) { console.error("Sheets save error:", e); toast("تعذّر الحفظ على الخادم — البيانات محفوظة على هذا الجهاز فقط", "err"); }
  paLocal();
}

function pa() { saveToSheets(); }

async function initApp() {
  showLoader("جاري تحميل البيانات...");
  let loaded = false;
  if (API_URL) {
    showLoader("جاري الاتصال بـ Google Sheets...");
    loaded = await loadFromSheets();
  }
  if (!loaded) {
    let u = ld("users", null), co = ld("contribs", null), cm = ld("committees", null);
    if (Array.isArray(u) && u.length && u.some(validUser)) {
      U = u.map(fixUser).filter(Boolean);
      CO = safeArr(co).map(numAmt).filter(c => c && c.memberId && typeof c.amount === "number");
      CM = safeArr(cm).filter(c => c && c.id && c.name);
      CM.forEach(c => { if (!Array.isArray(c.members)) c.members = []; });
      EX = safeArr(ld("expenses", [])).map(numAmt).filter(e => e && typeof e.amount === "number");
      EM = safeArr(ld("emergencies", [])).filter(e => e && e.id);
      MT = safeArr(ld("meetings", [])).filter(m => m && m.id);
    } else {
      const d = defs(); U = d.u; CO = d.co; CM = d.cm; EX = []; EM = []; MT = [];
      paLocal();
    }
    if (!CM.length) CM = defs().cm;
  }
  hideLoader();
  const sid = ld("session", null);
  if (sid) { const u = U.find(x => x.id === sid); if (u && u.active !== false) { cu = u; enterApp(); return; } }
  Q("#WS").style.display = "block";
}
