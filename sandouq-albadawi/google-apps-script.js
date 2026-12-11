/**
 * صندوق أهل البدوي — Google Apps Script API
 * ============================================
 * خطوات التنصيب:
 * 1. افتح Google Sheets جديد
 * 2. اذهب إلى Extensions > Apps Script
 * 3. الصق هذا الكود
 * 4. اضغط Deploy > New Deployment
 * 5. اختر Web app
 * 6. Execute as: Me
 * 7. Who has access: Anyone
 * 8. اضغط Deploy وانسخ الرابط
 */

const SHEET_NAMES = {
  users: "الأعضاء",
  contribs: "المساهمات",
  expenses: "المصروفات",
  committees: "اللجان",
  emergencies: "الحالات المستعجلة",
  meetings: "الاجتماعات"
};

function doGet(e) {
  return handleRequest(e);
}

function doPost(e) {
  return handleRequest(e);
}

function handleRequest(e) {
  try {
    const params = e.parameter || {};
    const action = params.action || "";

    let result;
    switch (action) {
      case "init":
        result = initSheets();
        break;
      case "load":
        result = loadAll();
        break;
      case "save":
        const postData = JSON.parse(e.postData.contents);
        result = saveAll(postData);
        break;
      case "saveOne":
        const oneData = JSON.parse(e.postData.contents);
        result = saveSheet(oneData.sheet, oneData.data);
        break;
      default:
        result = { error: "Unknown action: " + action };
    }

    return ContentService
      .createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ error: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function getOrCreateSheet(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  return sheet;
}

function initSheets() {
  // Create all sheets with headers
  const headers = {
    [SHEET_NAMES.users]: ["id", "name", "username", "password", "role", "phone", "joinDate"],
    [SHEET_NAMES.contribs]: ["id", "memberId", "year", "month", "amount", "date", "by"],
    [SHEET_NAMES.expenses]: ["id", "desc", "ben", "amount", "date", "com", "notes", "by"],
    [SHEET_NAMES.committees]: ["id", "name", "role", "desc", "members"],
    [SHEET_NAMES.emergencies]: ["id", "title", "desc", "ben", "target", "date", "status", "don", "by"],
    [SHEET_NAMES.meetings]: ["id", "title", "date", "loc", "budget", "agenda", "status", "mc", "by"]
  };

  for (const [sheetName, cols] of Object.entries(headers)) {
    const sheet = getOrCreateSheet(sheetName);
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(cols);
      sheet.getRange(1, 1, 1, cols.length).setFontWeight("bold");
    }
  }

  // Insert default data if users sheet is empty (only headers)
  const usersSheet = getOrCreateSheet(SHEET_NAMES.users);
  if (usersSheet.getLastRow() <= 1) {
    usersSheet.appendRow(["u1", "محمدن محمد البدوي", "محمدن", "1234", "admin", "", "2026-01-01"]);

    // Default contributions for first 7 months
    const contribSheet = getOrCreateSheet(SHEET_NAMES.contribs);
    for (let m = 1; m <= 7; m++) {
      const id = Utilities.getUuid().slice(0, 10);
      contribSheet.appendRow([id, "u1", 2026, m, 1000, "2026-" + String(m).padStart(2, "0") + "-01", "system"]);
    }

    // Default committees
    const comSheet = getOrCreateSheet(SHEET_NAMES.committees);
    comSheet.appendRow(["c1", "لجنة معرفة الأحوال", "conditions", "متابعة أحوال الأسر ومعرفة الحالات الطارئة وإبلاغ لجنة التنفيذ", "[]"]);
    comSheet.appendRow(["c2", "لجنة التنفيذ", "execution", "إدارة الصرف واتخاذ القرارات المالية وتنفيذ أوامر الصندوق", "[]"]);
    comSheet.appendRow(["c3", "اللجنة الخارجية", "external", "إدارة العلاقات الخارجية مع باقي الأهل والعائلات", "[]"]);
  }

  return { success: true, message: "تم تهيئة الجداول بنجاح" };
}

function sheetToArray(sheetName) {
  const sheet = getOrCreateSheet(sheetName);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];

  const data = sheet.getRange(2, 1, lastRow - 1, sheet.getLastColumn()).getValues();
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];

  return data.map(row => {
    const obj = {};
    headers.forEach((h, i) => {
      let val = row[i];
      // Parse JSON arrays/objects stored as strings
      if (typeof val === "string" && (val.startsWith("[") || val.startsWith("{"))) {
        try { val = JSON.parse(val); } catch {}
      }
      // Convert numbers
      if (["year", "month", "amount", "target", "budget"].includes(h) && val !== "" && val !== null) {
        val = Number(val);
      }
      obj[h] = val === "" ? (["members", "don", "mc"].includes(h) ? [] : "") : val;
    });
    return obj;
  });
}

function loadAll() {
  return {
    success: true,
    data: {
      users: sheetToArray(SHEET_NAMES.users),
      contribs: sheetToArray(SHEET_NAMES.contribs),
      expenses: sheetToArray(SHEET_NAMES.expenses),
      committees: sheetToArray(SHEET_NAMES.committees),
      emergencies: sheetToArray(SHEET_NAMES.emergencies),
      meetings: sheetToArray(SHEET_NAMES.meetings)
    }
  };
}

function saveSheet(sheetKey, dataArray) {
  const sheetName = SHEET_NAMES[sheetKey] || sheetKey;
  const sheet = getOrCreateSheet(sheetName);

  // Get headers
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];

  // Clear data rows (keep headers)
  if (sheet.getLastRow() > 1) {
    sheet.deleteRows(2, sheet.getLastRow() - 1);
  }

  // Write data
  if (dataArray && dataArray.length > 0) {
    const rows = dataArray.map(obj => {
      return headers.map(h => {
        let val = obj[h];
        if (val === undefined || val === null) return "";
        if (Array.isArray(val) || (typeof val === "object" && !Array.isArray(val) && val !== null)) {
          return JSON.stringify(val);
        }
        return val;
      });
    });
    sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
  }

  return { success: true };
}

function saveAll(data) {
  const keys = ["users", "contribs", "expenses", "committees", "emergencies", "meetings"];
  for (const key of keys) {
    if (data[key]) {
      saveSheet(key, data[key]);
    }
  }
  return { success: true, message: "تم حفظ جميع البيانات" };
}
