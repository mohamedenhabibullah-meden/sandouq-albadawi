"use strict";
/* إدارة المستخدمين — لم تعد كلمات المرور تُعرض هنا؛ عرضها كان يكشفها
   لكل من يفتح هذه الصفحة أو يقرأ استجابة الـ API مباشرة. */
function pgU() {
  if (!can("manage_usr")) return denied();
  return `<div class="mh"><h1>إدارة المستخدمين</h1><button class="btn bp" onclick="oAM()">+ إضافة مستخدم</button></div>
  <div class="card"><div class="tw"><table><thead><tr><th>الاسم</th><th>اسم المستخدم</th><th>الدور</th><th>الحالة</th><th>إجراءات</th></tr></thead>
  <tbody>${U.map(u => `<tr><td style="font-weight:600">${esc(u.name)}</td><td>${esc(u.username)}</td>
  <td><span class="badge b-a">${esc(RN[u.role])}</span></td><td>${u.active === false ? '<span class="badge b-d">معطّل</span>' : '<span class="badge b-s">فعّال</span>'}</td>
  <td><button class="btn bg bsm" onclick="oEM('${u.id}')">تعديل</button> ${u.id !== cu.id ? `<button class="btn bg bsm" style="color:var(--danger)" onclick="toggleMember('${u.id}')">${u.active === false ? "تفعيل" : "تعطيل"}</button>` : ""}</td></tr>`).join("")}</tbody></table></div></div>
  <div class="alert al-w" style="margin-top:16px"><strong>ملاحظة:</strong> لإعادة تعيين كلمة مرور عضو استخدم زر "تعديل" ثم أدخل كلمة مرور جديدة. كلمات المرور الحالية لا تُعرض لأي أحد لحمايتها.</div>
  ${API_URL ? `<div class="card" style="margin-top:16px"><h3 style="font-size:14px;font-weight:600;margin-bottom:8px">إعدادات Google Sheets</h3>
  <p style="font-size:12px;color:var(--text-sec);margin-bottom:8px">النظام متصل بـ Google Sheets. البيانات مشتركة بين جميع المستخدمين.</p>
  <button class="btn bp bsm" onclick="loadFromSheets().then(()=>go(cp))">🔄 تحديث من Sheets</button></div>`
      : `<div class="card" style="margin-top:16px;border:2px dashed var(--warning)"><h3 style="font-size:14px;font-weight:600;margin-bottom:8px;color:var(--warning)">⚠️ وضع محلي</h3>
  <p style="font-size:12px;color:var(--text-sec)">البيانات محفوظة في هذا المتصفح فقط. لربط النظام بـ Google Sheets وجعل البيانات مشتركة، اتبع دليل الإعداد.</p></div>`}`;
}
