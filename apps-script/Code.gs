// Google Apps Script for The Spa Condo stay requests.
// Paste this into Extensions > Apps Script in your Google Sheet. See SETUP.md.
// Columns: Submitted | Check-in | Check-out | Name | Phone | Email | Guests | Note | Status
// Status: "Requested" (new), change to "Booked" to confirm, or "Declined" to remove from the calendar.

const SHEET_NAME = "Requests";

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(["Submitted", "Check-in", "Check-out", "Name", "Phone", "Email", "Guests", "Note", "Status"]);
    sh.setFrozenRows(1);
  }
  return sh;
}

// Public feed for the website: dates, first name and status. Phones and emails are never sent.
function doGet() {
  const tz = Session.getScriptTimeZone();
  const day = v => v instanceof Date ? Utilities.formatDate(v, tz, "yyyy-MM-dd") : String(v).replace(/^'/, "");
  const entries = sheet_().getDataRange().getValues().slice(1)
    .filter(r => r[1] && r[2])
    .map(r => ({ checkin: day(r[1]), checkout: day(r[2]), name: String(r[3]).replace(/^'/, "").trim().split(/\s+/)[0].slice(0, 20), status: String(r[8] || "Requested") }));
  return ContentService.createTextOutput(JSON.stringify({ entries })).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const b = JSON.parse(e.postData.contents);
  const okDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || "");
  if (!okDate(b.checkin) || !okDate(b.checkout) || b.checkout <= b.checkin || !b.name || !b.phone) {
    return ContentService.createTextOutput("bad request");
  }
  // Leading apostrophe stores values as plain text (no formulas, no date reformatting).
  const t = v => "'" + String(v || "").slice(0, 300);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    sheet_().appendRow([new Date(), t(b.checkin), t(b.checkout), t(b.name), t(b.phone), t(b.email), t(b.guests), t(b.note), "Requested"]);
  } finally {
    lock.releaseLock();
  }
  return ContentService.createTextOutput("ok");
}
