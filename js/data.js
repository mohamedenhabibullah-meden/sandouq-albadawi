"use strict";
/* حسابات مشتقة من البيانات: الرصيد، المتأخرات، إلخ */

function gc(uid, y, m) { return CO.find(c => c.memberId === uid && c.year === y && c.month === m); }
/* الشهر مدفوع إذا بلغ مجموع دفعاته قيمة الاشتراك؛ ما دون ذلك دفع جزئي */
function paidSum(uid, y, m) { return CO.reduce((s, c) => c.memberId === uid && c.year === y && c.month === m ? s + c.amount : s, 0); }
function isPaid(uid, y, m) { return paidSum(uid, y, m) >= A; }
/* المبلغ المتبقي على قائمة أشهر متأخرة */
function due(list) { return list.reduce((s, x) => s + x.due, 0); }
function tCo() { return CO.reduce((s, c) => s + c.amount, 0); }
function tEx() { return EX.reduce((s, e) => s + e.amount, 0); }
function bal() { return tCo() - tEx(); }

/* الأعضاء الفعّالون فقط (استبعاد من عُطّل بدل حذفه) */
function activeMembers() { return U.filter(u => u.active !== false && !isDeleted(u)); }

/* المحذوف يخرج من كل القوائم، ويبقى سجلّه مخفياً حتى يظل اسمه ظاهراً على مساهماته القديمة.
   نعلّمه في حقل الدور لأنه يُحفظ مع بيانات العضو ويتزامن معها. */
function isDeleted(u) { return u.role === "deleted"; }
/* قائمة الأعضاء مرتبة: المنتظمون أولاً، ثم المتأخرون من الأقل تأخراً، ثم المعطّلون */
function memberList() {
  const rank = u => u.active === false ? Infinity : getArr(u.id).length;
  return U.filter(u => !isDeleted(u)).map(u => ({ u, r: rank(u) })).sort((a, b) => a.r === b.r ? 0 : a.r - b.r).map(x => x.u);
}

/* دخل من غير الاشتراك الشهري (مثل لوحة). نحفظ البيان داخل memberId بصيغة "other:البيان"
   لأنه حقل يُحفظ ويتزامن مع كل مساهمة. */
function isOther(c) { return String(c.memberId).startsWith("other:"); }
function isGone(id) { return U.some(u => u.id === id && isDeleted(u)); }
/* ما يظهر في القوائم: بلا سجلات المحذوفين. المجاميع تُحسب من الكل لأن المال دخل الصندوق فعلاً. */
function shown(list) { return list.filter(c => !isGone(c.memberId || c.mid)); }
function memberCos(list) { return shown(list).filter(c => !isOther(c)); }
function payer(c) { if (isOther(c)) return "أخرى: " + c.memberId.slice(6); const u = U.find(x => x.id === c.memberId); return u ? u.name : "—"; }

function getArr(uid) {
  try {
    const u = U.find(x => x.id === uid); if (!u) return [];
    const jd = ymd(u.joinDate || "2026-01-01");
    if (!jd) return [];
    const n = nw(), arr = [];
    let y = jd.y, m = jd.m, limit = 600;
    while ((y < n.y || (y === n.y && m <= n.m)) && limit-- > 0) {
      if (!isPaid(uid, y, m)) arr.push({ year: y, month: m, due: A - paidSum(uid, y, m) });
      m++; if (m > 12) { m = 1; y++; }
    }
    return arr;
  } catch { return []; }
}
/* عدد الأعضاء الفعّالين الذين دفعوا في شهر ما (عضو واحد يُحسب مرة واحدة مهما تكررت مساهمته) */
function paidCount(y, m) { return activeMembers().filter(u => isPaid(u.id, y, m)).length; }
function arrNow() { const { y, m } = nw(); let c = 0; for (const u of activeMembers()) if (!isPaid(u.id, y, m)) c++; return c; }
