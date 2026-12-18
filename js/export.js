"use strict";
/* بناء وتصدير التقارير (كصورة / واتساب) */

/* قسم «مساهمات أخرى» في التقارير: كل دخل من غير الاشتراك الشهري ببيانه ومبلغه */
function otherBox(list, editable) {
  const o = list.filter(isOther); if (!o.length) return "";
  return `<div class="other-box" style="flex:1 1 100%;margin:12px 0;border:1px solid #d1d5db;border-radius:10px;padding:10px 14px;font-size:13px">
  <div style="font-weight:700;margin-bottom:6px">مساهمات أخرى — ${fm(o.reduce((s, c) => s + c.amount, 0))} ${C}</div>
  ${o.map(c => `<div style="display:flex;justify-content:space-between;gap:10px;padding:4px 0;border-top:1px solid #e5e7eb"><span>${esc(c.memberId.slice(6))} <small>(${esc(c.date || "—")})</small></span><span style="white-space:nowrap"><strong>${fm(c.amount)}</strong>${editable && can("add_con") ? ` <button class="btn bg bsm" onclick="oEC('${c.id}')">تعديل</button>` : ""}</span></div>`).join("")}</div>`;
}

function buildReportHTML(title, headers, rows, summary) {
  let h = `<div id="rptCapture" style="background:#fff;padding:24px;font-family:'IBM Plex Sans Arabic',sans-serif;direction:rtl;width:760px;box-sizing:border-box;letter-spacing:0;color:#111827">
  <div style="text-align:center;margin-bottom:16px;padding-bottom:12px;border-bottom:3px solid #6366f1">
    <h2 style="color:#6366f1;margin:0 0 4px;font-size:20px">صندوق أسرة أهل البدوي</h2>
    <h3 style="color:#374151;margin:0;font-size:16px">${esc(title)}</h3>
    <p style="color:#6b7280;font-size:11px;margin:4px 0 0">${td()}</p>
  </div>`;
  if (summary) h += `<div style="display:flex;gap:12px;margin-bottom:14px;flex-wrap:wrap">${summary}</div>`;
  h += `<table style="width:100%;border-collapse:collapse;font-size:13px;table-layout:auto;letter-spacing:0">
  <thead><tr>${headers.map(hd => `<th style="background:#6366f1;color:#fff;padding:8px 10px;text-align:right;font-weight:600;letter-spacing:0;text-transform:none;white-space:normal;vertical-align:middle;border:0">${esc(hd)}</th>`).join("")}</tr></thead>
  <tbody>${rows.map((r, i) => `<tr style="background:${i % 2 === 0 ? "#f9fafb" : "#fff"}">${r.map(c => `<td style="padding:7px 10px;border-bottom:1px solid #e5e7eb;letter-spacing:0;white-space:normal;word-break:break-word;vertical-align:middle;color:#111827">${c}</td>`).join("")}</tr>`).join("")}</tbody></table>
  <div style="margin-top:14px;text-align:center;font-size:10px;color:#9ca3af;border-top:1px solid #e5e7eb;padding-top:8px">تم إنشاء هذا التقرير بواسطة نظام صندوق أسرة أهل البدوي</div></div>`;
  return h;
}

function summaryBox(label, val, color) { return `<div style="flex:1;min-width:120px;background:${color || "#f3f4f6"};padding:10px 14px;border-radius:10px;text-align:center"><div style="font-size:11px;color:#6b7280">${esc(label)}</div><div style="font-size:17px;font-weight:700;color:#111827">${esc(val)}</div></div>`; }

async function captureAndShare(title) {
  if (!can("export_share")) { alert("ليس لديك صلاحية التصدير والمشاركة"); return; }
  const el = document.getElementById("rptCapture");
  if (!el) { alert("لا يوجد تقرير للتصدير"); return; }
  let host = null;
  try {
    const btn = document.getElementById("shareActions"); if (btn) btn.style.display = "none";
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    /* نلتقط نسخة بعرض ثابت خارج الشاشة حتى لا يتأثر الناتج بعرض النافذة */
    host = document.createElement("div");
    host.style.cssText = "position:fixed;left:-10000px;top:0;width:760px;background:#fff";
    const clone = el.cloneNode(true); clone.removeAttribute("id"); host.appendChild(clone); document.body.appendChild(host);
    const canvas = await html2canvas(clone, { scale: 2, useCORS: true, backgroundColor: "#ffffff", logging: false, width: 760, windowWidth: 800 });
    if (btn) btn.style.display = "";
    host.remove(); host = null;
    canvas.toBlob(function (blob) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url; a.download = title + ".png"; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    }, "image/png");
  } catch (e) { if (host) host.remove(); const b = document.getElementById("shareActions"); if (b) b.style.display = ""; alert("خطأ في التصدير: " + e.message); }
}

function shareWhatsApp(title) {
  if (!can("export_share")) { alert("ليس لديك صلاحية المشاركة"); return; }
  const msg = encodeURIComponent("📊 " + title + " — صندوق أسرة أهل البدوي\n\nتم تصدير التقرير كصورة. يرجى مراجعته.");
  window.open("https://api.whatsapp.com/send?text=" + msg, "_blank");
}

function shareButtons(title) {
  if (!can("export_share")) return "";
  return `<div id="shareActions" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
  <button class="btn bp bsm" data-t="${esc(title)}" onclick="captureAndShare(this.dataset.t)">📥 تحميل كصورة</button>
  <button class="btn bs bsm" data-t="${esc(title)}" onclick="shareWhatsApp(this.dataset.t)" style="background:#25d366;color:#fff">📱 مشاركة واتساب</button></div>`;
}

/* ملخص شهري نصي لمجموعة العائلة: أرقام فقط بلا أسماء. الأرقام بلا فاصل آلاف لأن واتساب يقلبها داخل النص العربي */
function groupSummary(y, m) {
  const n = v => String(Math.round(v * 100) / 100);
  const act = activeMembers().length, pc = paidCount(y, m);
  const tI = CO.filter(c => c.year === y && c.month === m).reduce((s, c) => s + c.amount, 0);
  const tO = EX.filter(e => inYM(e.date, y, m)).reduce((s, e) => s + e.amount, 0);
  const link = typeof location !== "undefined" && /^https?:/.test(location.href) ? `\nللاطلاع على التفاصيل: ${location.origin}${location.pathname}` : "";
  return `📊 صندوق أسرة أهل البدوي — ملخص ${MN[m - 1]} ${y}\n💰 رصيد الصندوق: ${n(bal())} ${C}\n⬇️ وارد الشهر: ${n(tI)} ${C}\n⬆️ صادر الشهر: ${n(tO)} ${C}\n👥 دفع ${pc} من ${act} عضواً (${act ? Math.round(pc / act * 100) : 0}%)\n⏰ لم يدفع بعد: ${act - pc}${link}`;
}
function shareSummary(y, m) {
  if (!can("export_share")) { alert("ليس لديك صلاحية المشاركة"); return; }
  const text = groupSummary(y, m);
  try { navigator.clipboard.writeText(text).then(() => toast("نُسخ الملخص — اختر مجموعة العائلة في واتساب", "ok"), () => {}); } catch {}
  window.open("https://api.whatsapp.com/send?text=" + encodeURIComponent(text), "_blank");
}

function exportContribs(y, m) {
  if (!can("export_share")) { alert("ليس لديك صلاحية التصدير"); return; }
  let f = CO.filter(c => c.year === y); if (m > 0) f = f.filter(c => c.month === m);
  const rows = shown(f).map(c => { return [esc(payer(c)), MN[c.month - 1] + " " + c.year, fm(c.amount), esc(c.date || "—")]; });
  const t = f.reduce((s, c) => s + c.amount, 0);
  const title = `مساهمات ${m > 0 ? MN[m - 1] + " " : ""}${y}`;
  const sum = summaryBox("الإجمالي", fm(t) + " " + C, "#ecfdf5") + summaryBox("العدد", shown(f).length, "#eef2ff");
  oM(buildReportHTML(title, ["العضو", "الشهر", "المبلغ", "تاريخ الدفع"], rows, sum) + shareButtons(title));
}
/* y اختياري: نفس السنة المعروضة على الشاشة، وبدونه كل السنوات */
function exportArrears(y) {
  if (!can("export_share")) { alert("ليس لديك صلاحية التصدير"); return; }
  const rows = activeMembers().map(u => { const a = getArr(u.id).filter(x => !y || x.year === y); return { u, a, t: due(a) }; }).filter(r => r.a.length > 0);
  const data = rows.map(r => [esc(r.u.name), r.a.length + "", fm(r.t) + " " + C, esc(r.a.slice(0, 4).map(a => MN[a.month - 1] + " " + a.year).join("، ") + (r.a.length > 4 ? "..." : ""))]);
  const gt = rows.reduce((s, r) => s + r.t, 0);
  const sum = summaryBox("الإجمالي", fm(gt) + " " + C, "#fef2f2") + summaryBox("المتأخرون", rows.length, "#fef2f2");
  const title = y ? `تقرير المتأخرات ${y}` : "تقرير المتأخرات";
  oM(buildReportHTML(title, ["العضو", "الأشهر", "المبلغ", "التفاصيل"], data, sum) + shareButtons(title.replace(/ /g, "_")));
}
function exportMonthly(y, m) {
  if (!can("export_share")) { alert("ليس لديك صلاحية التصدير"); return; }
  const mc = CO.filter(c => c.year === y && c.month === m);
  const unpaid = activeMembers().filter(u => !isPaid(u.id, y, m));
  const paidRows = memberCos(mc).map(c => { return [esc(payer(c)), '<span style="color:#10b981;font-weight:600">دفع</span>', fm(c.amount), esc(c.date || "—")]; });
  const unpaidRows = unpaid.map(u => { const p = paidSum(u.id, y, m); return [esc(u.name), `<span style="color:#ef4444;font-weight:600">${p ? "المتبقي" : "لم يدفع"}</span>`, fm(A - p), "—"]; });
  const tI = mc.reduce((s, c) => s + c.amount, 0);
  const title = `تقرير ${MN[m - 1]} ${y}`;
  const sum = summaryBox("الوارد", fm(tI), "#ecfdf5") + summaryBox("دفعوا", memberCos(mc).length, "#ecfdf5") + summaryBox("لم يدفعوا", unpaid.length, "#fef2f2") + otherBox(mc);
  oM(buildReportHTML(title, ["العضو", "الحالة", "المبلغ", "تاريخ الدفع"], [...paidRows, ...unpaidRows], sum) + shareButtons(title));
}
function exportAnnual(y) {
  if (!can("export_share")) { alert("ليس لديك صلاحية التصدير"); return; }
  const yc = CO.filter(c => c.year === y), ye = EX.filter(e => inY(e.date, y));
  const tI = yc.reduce((s, c) => s + c.amount, 0), tO = ye.reduce((s, e) => s + e.amount, 0);
  const bd = []; for (let m = 1; m <= 12; m++) { const mc = yc.filter(c => c.month === m), me = ye.filter(e => (ymd(e.date) || {}).m === m); bd.push([MN[m - 1], fm(mc.reduce((s, c) => s + c.amount, 0)), fm(me.reduce((s, e) => s + e.amount, 0)), memberCos(mc).length + "/" + activeMembers().length]); }
  const title = `التقرير السنوي ${y}`;
  const sum = summaryBox("الوارد", fm(tI), "#ecfdf5") + summaryBox("الصادر", fm(tO), "#fef2f2") + summaryBox("الصافي", fm(tI - tO), "#eef2ff") + otherBox(yc);
  oM(buildReportHTML(title, ["الشهر", "الوارد", "الصادر", "المساهمون"], bd, sum) + shareButtons(title));
}
function exportMembers() {
  if (!can("export_share")) { alert("ليس لديك صلاحية التصدير"); return; }
  const ph = can("manage_mem"); /* الهواتف لمن يدير الأعضاء فقط */
  const rows = memberList().map((u, i) => { const n = getArr(u.id).length; return [i + 1 + "", esc(u.name), ph ? esc(u.phone || "—") : "—", esc(u.joinDate || "—"), esc(RN[u.role] || "عضو"), u.active === false ? '<span style="color:#ef4444">معطّل</span>' : (n ? `<span style="color:#ef4444">متأخر (${n})</span>` : '<span style="color:#10b981">منتظم</span>')]; });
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
  const bd = YEARS.filter(y => CO.some(c => c.year === y) || EX.some(e => inY(e.date, y))).map(y => {
    const yc = CO.filter(c => c.year === y), ye = EX.filter(e => inY(e.date, y));
    const tI = yc.reduce((s, c) => s + c.amount, 0), tO = ye.reduce((s, e) => s + e.amount, 0);
    return [y + "", fm(tI), fm(tO), fm(tI - tO), shown(yc).length + ""];
  });
  const tI = CO.reduce((s, c) => s + c.amount, 0), tO = EX.reduce((s, e) => s + e.amount, 0);
  const sum = summaryBox("إجمالي الوارد", fm(tI), "#ecfdf5") + summaryBox("إجمالي الصادر", fm(tO), "#fef2f2") + summaryBox("الرصيد", fm(tI - tO), "#eef2ff") + otherBox(CO);
  oM(buildReportHTML("التقرير العام الشامل", ["السنة", "الوارد", "الصادر", "الصافي", "المساهمات"], bd, sum) + shareButtons("التقرير_العام"));
}

function exportStatement() {
  if (!can("view_stmt") || !can("export_share")) { alert("ليس لديك صلاحية التصدير"); return; }
  const u = U.find(x => x.id === stmtUid); if (!u) return;
  const rows = stmtRows(u, stmtYear), paid = rows.filter(r => r.st === "paid");
  const data = rows.map(r => [r.name, `<span style="color:${STMT_CLR[r.st]};font-weight:600">${STMT_LBL[r.st]}</span>`, r.st === "before" || r.st === "future" ? "—" : fm(r.amount), esc(r.date)]);
  const sum = summaryBox("المدفوع", fm(stmtPaid(rows)) + " " + C, "#ecfdf5") + summaryBox("أشهر مدفوعة", paid.length + "/12", "#eef2ff") + summaryBox("المتأخر", fm(due(rows)) + " " + C, "#fef2f2");
  const title = `كشف حساب ${u.name} ${stmtYear}`;
  oM(buildReportHTML(title, ["الشهر", "الحالة", "المبلغ", "تاريخ الدفع"], data, sum) + shareButtons(title.replace(/ /g, "_")));
}

function exportReceipt(id) {
  if (!can("export_share")) { alert("ليس لديك صلاحية التصدير"); return; }
  const c = CO.find(x => x.id === id); if (!c) return;
  const u = U.find(x => x.id === c.memberId), by = U.find(x => x.id === c.by);
  const rows = [[isOther(c) ? "البيان" : "العضو", esc(payer(c))], [isOther(c) ? "شهر" : "عن شهر", MN[c.month - 1] + " " + c.year], ["المبلغ", fm(c.amount) + " " + C], ["تاريخ الدفع", esc(c.date || "—")], ["استلمها", esc(by && !isDeleted(by) ? by.name : "—")]];
  const title = "إيصال مساهمة";
  oM(buildReportHTML(title, ["البيان", "التفاصيل"], rows, summaryBox("المبلغ المدفوع", fm(c.amount) + " " + C, "#ecfdf5")) + shareButtons("إيصال_" + (u ? u.name.replace(/ /g, "_") : "") + "_" + c.year + "-" + c.month));
}
