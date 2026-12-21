/**
 * Lumi → Google Sheets lead logger.
 *
 * Paste this into the Apps Script editor of the "Lumi Leads" Google Sheet
 * (Extensions → Apps Script), then deploy it as a Web app. Setup steps: docs/lumi/README.md
 * and the guide Lumi's developer gave you.
 *
 * The secret is NOT written in this code. It lives in Project Settings → Script Properties
 * under the name LUMI_SECRET, and must match GOOGLE_SHEETS_SECRET in the website's .env.
 */

const SHEET_NAME = "Leads";

// Column order in the sheet. Lumi sends these field names.
const COLUMNS = [
  ["timestamp", "Timestamp"],
  ["type", "Type"], // lead | demo | handoff
  ["channel", "Channel"], // web | whatsapp | form (contact page)
  ["name", "Name"],
  ["phone", "Phone / WhatsApp"],
  ["email", "Email"],
  ["interest", "Service or product"],
  ["organisation", "School / business"],
  ["need", "What they need"],
  ["summary", "Conversation summary"],
  ["conversationId", "Conversation ID"],
  ["status", "Status"], // the team updates this: New → Contacted → Won / Lost
];

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || "{}");

    const secret = PropertiesService.getScriptProperties().getProperty("LUMI_SECRET");
    if (!secret || body.secret !== secret) return reply({ ok: false, error: "unauthorised" });

    const lead = body.lead || {};
    const lock = LockService.getScriptLock();
    lock.waitLock(10000); // one write at a time, so rows never overlap
    try {
      const sheet = getSheet();
      const row = COLUMNS.map(([key]) => {
        if (key === "timestamp") return new Date();
        if (key === "status") return "New";
        return safe(lead[key]);
      });
      sheet.appendRow(row);
    } finally {
      lock.releaseLock();
    }
    return reply({ ok: true });
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  }
}

// Visiting the web app URL in a browser shows this, so you can check the deployment works.
function doGet() {
  return reply({ ok: true, service: "lumi-leads" });
}

function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(COLUMNS.map(([, header]) => header));
    sheet.getRange(1, 1, 1, COLUMNS.length).setFontWeight("bold");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

// Plain text only, max 2,000 characters. A leading = + - @ is escaped so nobody can
// slip a spreadsheet formula into the sheet through the chat.
function safe(value) {
  if (value === undefined || value === null) return "";
  let s = String(value).slice(0, 2000);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
