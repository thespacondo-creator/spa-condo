// Google Apps Script for The Spa Condo week requests.
// Paste this into Extensions > Apps Script in your Google Sheet. See SETUP.md.
// Sheet columns: Submitted | Week | Name | Email | Guests | Note | Status
// Change Status to "Reserved" to confirm a week, or "Declined" to hide a request.

const SHEET_NAME = "Requests";

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(["Submitted", "Week", "Name", "Email", "Guests", "Note", "Status"]);
    sh.setFrozenRows(1);
  }
  return sh;
}

// Public list for the website. Email is never included.
function doGet() {
  const rows = sheet_().getDataRange().getValues().slice(1);
  const tz = Session.getScriptTimeZone();
  const entries = rows.filter(r => r[1]).map(r => ({
    week: r[1] instanceof Date ? Utilities.formatDate(r[1], tz, "yyyy-MM-dd") : String(r[1]),
    name: String(r[2]).slice(0, 40),
    note: String(r[5]).slice(0, 120),
    status: String(r[6] || "Requested"),
  }));
  return ContentService.createTextOutput(JSON.stringify({ entries })).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const b = JSON.parse(e.postData.contents);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.week || "") || !b.name || !b.email) {
    return ContentService.createTextOutput("bad request");
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    // Leading apostrophe keeps Sheets from turning the week into a date in another format, and blocks formulas.
    const clean = v => "'" + String(v || "").slice(0, 200);
    sheet_().appendRow([new Date(), b.week, clean(b.name), clean(b.email), clean(b.guests), clean(b.note), "Requested"]);
  } finally {
    lock.releaseLock();
  }
  return ContentService.createTextOutput("ok");
}
