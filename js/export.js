"use strict";
/* بناء وتصدير التقارير (كصورة / واتساب) */

function buildReportHTML(title, headers, rows, summary) {
  let h = `<div id="rptCapture" style="background:#fff;padding:24px;font-family:'IBM Plex Sans Arabic',sans-serif;direction:rtl;min-width:600px;max-width:800px">
  <div style="text-align:center;margin-bottom:16px;padding-bottom:12px;border-bottom:3px solid #6366f1">
    <h2 style="color:#6366f1;margin:0 0 4px;font-size:20px">صندوق أسرة البدوي</h2>
    <h3 style="color:#374151;margin:0;font-size:16px">${esc(title)}</h3>
    <p style="color:#6b7280;font-size:11px;margin:4px 0 0">${td()}</p>
  </div>`;
  if (summary) h += `<div style="display:flex;gap:12px;margin-bottom:14px;flex-wrap:wrap">${summary}</div>`;
  h += `<table style="width:100%;border-collapse:collapse;font-size:13px">
  <thead><tr>${headers.map(hd => `<th style="background:#6366f1;color:#fff;padding:8px 10px;text-align:right;font-weight:600">${esc(hd)}</th>`).join("")}</tr></thead>
  <tbody>${rows.map((r, i) => `<tr style="background:${i % 2 === 0 ? "#f9fafb" : "#fff"}">${r.map(c => `<td style="padding:7px 10px;border-bottom:1px solid #e5e7eb">${c}</td>`).join("")}</tr>`).join("")}</tbody></table>
  <div style="margin-top:14px;text-align:center;font-size:10px;color:#9ca3af;border-top:1px solid #e5e7eb;padding-top:8px">تم إنشاء هذا التقرير بواسطة نظام صندوق أسرة البدوي</div></div>`;
  return h;
}

function summaryBox(label, val, color) { return `<div style="flex:1;min-width:120px;background:${color || "#f3f4f6"};padding:10px 14px;border-radius:10px;text-align:center"><div style="font-size:11px;color:#6b7280">${esc(label)}</div><div style="font-size:17px;font-weight:700;color:#111827">${esc(val)}</div></div>`; }

async function captureAndShare(title) {
  if (!can("export_share")) { alert("ليس لديك صلاحية التصدير والمشاركة"); return; }
  const el = document.getElementById("rptCapture");
  if (!el) { alert("لا يوجد تقرير للتصدير"); return; }
  try {
    const btn = document.getElementById("shareActions"); if (btn) btn.style.display = "none";
    const canvas = await html2canvas(el, { scale: 2, useCORS: true, backgroundColor: "#ffffff", logging: false });
    if (btn) btn.style.display = "";
    canvas.toBlob(function (blob) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url; a.download = title + ".png"; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    }, "image/png");
  } catch (e) { alert("خطأ في التصدير: " + e.message); }
}

function shareWhatsApp(title) {
  if (!can("export_share")) { alert("ليس لديك صلاحية المشاركة"); return; }
  const msg = encodeURIComponent("📊 " + title + " — صندوق أسرة البدوي\n\nتم تصدير التقرير كصورة. يرجى مراجعته.");
  window.open("https://api.whatsapp.com/send?text=" + msg, "_blank");
}

function shareButtons(title) {
  if (!can("export_share")) return "";
  return `<div id="shareActions" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
  <button class="btn bp bsm" onclick="captureAndShare('${title}')">📥 تحميل كصورة</button>
  <button class="btn bs bsm" onclick="shareWhatsApp('${title}')" style="background:#25d366;color:#fff">📱 مشاركة واتساب</button></div>`;
}

function exportContribs(y, m) {
  if (!can("export_share")) { alert("ليس لديك صلاحية التصدير"); return; }
  let f = CO.filter(c => c.year === y); if (m > 0) f = f.filter(c => c.month === m);
  const rows = f.map(c => { const u = U.find(x => x.id === c.memberId); return [esc(u ? u.name : "—"), MN[c.month - 1] + " " + c.year, fm(c.amount), esc(c.date || "—")]; });
  const t = f.reduce((s, c) => s + c.amount, 0);
  const title = `مساهمات ${m > 0 ? MN[m - 1] + " " : ""}${y}`;
  const sum = summaryBox("الإجمالي", fm(t) + " " + C, "#ecfdf5") + summaryBox("العدد", f.length, "#eef2ff");
  oM(buildReportHTML(title, ["العضو", "الشهر", "المبلغ", "تاريخ الدفع"], rows, sum) + shareButtons(title));
}
function exportArrears() {
  if (!can("export_share")) { alert("ليس لديك صلاحية التصدير"); return; }
  const rows = activeMembers().map(u => { const a = getArr(u.id); return { u, a, t: a.length * A }; }).filter(r => r.a.length > 0);
  const data = rows.map(r => [esc(r.u.name), r.a.length + "", fm(r.t) + " " + C, esc(r.a.slice(0, 4).map(a => MN[a.month - 1] + " " + a.year).join("، ") + (r.a.length > 4 ? "..." : ""))]);
  const gt = rows.reduce((s, r) => s + r.t, 0);
  const sum = summaryBox("الإجمالي", fm(gt) + " " + C, "#fef2f2") + summaryBox("المتأخرون", rows.length, "#fef2f2");
  oM(buildReportHTML("تقرير المتأخرات", ["العضو", "الأشهر", "المبلغ", "التفاصيل"], data, sum) + shareButtons("تقرير_المتأخرات"));
}
function exportMonthly(y, m) {
  if (!can("export_share")) { alert("ليس لديك صلاحية التصدير"); return; }
  const mc = CO.filter(c => c.year === y && c.month === m);
  const paid = mc.map(c => c.memberId), unpaid = activeMembers().filter(u => !paid.includes(u.id));
  const paidRows = mc.map(c => { const u = U.find(x => x.id === c.memberId); return [esc(u ? u.name : "—"), '<span style="color:#10b981;font-weight:600">دفع</span>', fm(c.amount), esc(c.date || "—")]; });
  const unpaidRows = unpaid.map(u => [esc(u.name), '<span style="color:#ef4444;font-weight:600">لم يدفع</span>', fm(A), "—"]);
  const tI = mc.reduce((s, c) => s + c.amount, 0);
  const title = `تقرير ${MN[m - 1]} ${y}`;
  const sum = summaryBox("الوارد", fm(tI), "#ecfdf5") + summaryBox("دفعوا", mc.length, "#ecfdf5") + summaryBox("لم يدفعوا", unpaid.length, "#fef2f2");
  oM(buildReportHTML(title, ["العضو", "الحالة", "المبلغ", "تاريخ الدفع"], [...paidRows, ...unpaidRows], sum) + shareButtons(title));
}
function exportAnnual(y) {
  if (!can("export_share")) { alert("ليس لديك صلاحية التصدير"); return; }
  const yc = CO.filter(c => c.year === y), ye = EX.filter(e => e.date && new Date(e.date).getFullYear() === y);
  const tI = yc.reduce((s, c) => s + c.amount, 0), tO = ye.reduce((s, e) => s + e.amount, 0);
  const bd = []; for (let m = 1; m <= 12; m++) { const mc = yc.filter(c => c.month === m), me = ye.filter(e => new Date(e.date).getMonth() + 1 === m); bd.push([MN[m - 1], fm(mc.reduce((s, c) => s + c.amount, 0)), fm(me.reduce((s, e) => s + e.amount, 0)), mc.length + "/" + activeMembers().length]); }
  const title = `التقرير السنوي ${y}`;
  const sum = summaryBox("الوارد", fm(tI), "#ecfdf5") + summaryBox("الصادر", fm(tO), "#fef2f2") + summaryBox("الصافي", fm(tI - tO), "#eef2ff");
  oM(buildReportHTML(title, ["الشهر", "الوارد", "الصادر", "المساهمون"], bd, sum) + shareButtons(title));
}
function exportMembers() {
  if (!can("export_share")) { alert("ليس لديك صلاحية التصدير"); return; }
  const rows = U.map((u, i) => [i + 1 + "", esc(u.name), esc(u.phone || "—"), esc(u.joinDate || "—"), esc(RN[u.role] || "عضو"), u.active === false ? '<span style="color:#ef4444">معطّل</span>' : '<span style="color:#10b981">فعّال</span>']);
  const sum = summaryBox("الأعضاء", activeMembers().length, "#eef2ff");
  oM(buildReportHTML("قائمة الأعضاء", ["#", "الاسم", "الهاتف", "الانضمام", "الدور", "الحالة"], rows, sum) + shareButtons("قائمة_الأعضاء"));
}
function exportExpenses() {
  if (!can("export_share")) { alert("ليس لديك صلاحية التصدير"); return; }
  const rows = EX.map(e => [esc(e.desc), esc(e.ben || "—"), fm(e.amount), esc(e.date || "—"), esc(e.com || "—")]);
  const t = EX.reduce((s, e) => s + e.amount, 0);
  const sum = summaryBox("الإجمالي", fm(t) + " " + C, "#fef2f2") + summaryBox("العمليات", EX.length, "#eef2ff");
  oM(buildReportHTML("تقرير المصروفات", ["الوصف", "المستفيد", "المبلغ", "التاريخ", "اللجنة"], rows, sum) + shareButtons("تقرير_المصروفات"));
}
function exportGeneral() {
  if (!can("export_share")) { alert("ليس لديك صلاحية التصدير"); return; }
  const bd = YEARS.filter(y => CO.some(c => c.year === y) || EX.some(e => e.date && new Date(e.date).getFullYear() === y)).map(y => {
    const yc = CO.filter(c => c.year === y), ye = EX.filter(e => e.date && new Date(e.date).getFullYear() === y);
    const tI = yc.reduce((s, c) => s + c.amount, 0), tO = ye.reduce((s, e) => s + e.amount, 0);
    return [y + "", fm(tI), fm(tO), fm(tI - tO), yc.length + ""];
  });
  const tI = CO.reduce((s, c) => s + c.amount, 0), tO = EX.reduce((s, e) => s + e.amount, 0);
  const sum = summaryBox("إجمالي الوارد", fm(tI), "#ecfdf5") + summaryBox("إجمالي الصادر", fm(tO), "#fef2f2") + summaryBox("الرصيد", fm(tI - tO), "#eef2ff");
  oM(buildReportHTML("التقرير العام الشامل", ["السنة", "الوارد", "الصادر", "الصافي", "المساهمات"], bd, sum) + shareButtons("التقرير_العام"));
}
