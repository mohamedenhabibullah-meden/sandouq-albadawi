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
    const jd = new Date(u.joinDate || "2026-01-01");
    if (isNaN(jd.getTime())) return [];
    const n = new Date(), arr = [];
    let y = jd.getFullYear(), m = jd.getMonth() + 1, limit = 120;
    while ((y < n.getFullYear() || (y === n.getFullYear() && m <= n.getMonth() + 1)) && limit-- > 0) {
      if (!gc(uid, y, m)) arr.push({ year: y, month: m });
      m++; if (m > 12) { m = 1; y++; }
    }
    return arr;
  } catch { return []; }
}
function arrNow() { const { y, m } = nw(); let c = 0; for (const u of activeMembers()) if (!gc(u.id, y, m)) c++; return c; }
