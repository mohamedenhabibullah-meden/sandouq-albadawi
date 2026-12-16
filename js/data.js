"use strict";
/* حسابات مشتقة من البيانات: الرصيد، المتأخرات، إلخ */

function gc(uid, y, m) { return CO.find(c => c.memberId === uid && c.year === y && c.month === m); }
function tCo() { return CO.reduce((s, c) => s + c.amount, 0); }
function tEx() { return EX.reduce((s, e) => s + e.amount, 0); }
function bal() { return tCo() - tEx(); }

/* الأعضاء الفعّالون فقط (استبعاد من عُطّل بدل حذفه) */
function activeMembers() { return U.filter(u => u.active !== false); }

function getArr(uid) {
  try {
    const u = U.find(x => x.id === uid); if (!u) return [];
    const jd = ymd(u.joinDate || "2026-01-01");
    if (!jd) return [];
    const n = nw(), arr = [];
    let y = jd.y, m = jd.m, limit = 600;
    while ((y < n.y || (y === n.y && m <= n.m)) && limit-- > 0) {
      if (!gc(uid, y, m)) arr.push({ year: y, month: m });
      m++; if (m > 12) { m = 1; y++; }
    }
    return arr;
  } catch { return []; }
}
/* عدد الأعضاء الفعّالين الذين دفعوا في شهر ما (عضو واحد يُحسب مرة واحدة مهما تكررت مساهمته) */
function paidCount(y, m) { return activeMembers().filter(u => gc(u.id, y, m)).length; }
function arrNow() { const { y, m } = nw(); let c = 0; for (const u of activeMembers()) if (!gc(u.id, y, m)) c++; return c; }
