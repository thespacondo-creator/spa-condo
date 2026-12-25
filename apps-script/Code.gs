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

// Spam limits. Raise them if real guests are ever turned away.
const MAX_PER_HOUR = 10;
const MAX_PER_DAY = 30;
const MAX_PER_PERSON_PER_DAY = 3;
const MAX_NIGHTS = 60;

// Public feed for the website: dates and status only. Names, phones and emails are never sent.
function doGet() {
  const tz = Session.getScriptTimeZone();
  const day = v => v instanceof Date ? Utilities.formatDate(v, tz, "yyyy-MM-dd") : String(v).replace(/^'/, "");
  const entries = sheet_().getDataRange().getValues().slice(1)
    .filter(r => r[1] && r[2])
    .map(r => ({ checkin: day(r[1]), checkout: day(r[2]), status: String(r[8] || "Requested") }));
  return ContentService.createTextOutput(JSON.stringify({ entries })).setMimeType(ContentService.MimeType.JSON);
}

const reply_ = text => ContentService.createTextOutput(text);
const clean_ = v => String(v == null ? "" : v).replace(/^'/, "").trim();
const digits_ = v => clean_(v).replace(/\D/g, "");

// Returns true only for a believable request.
function valid_(b) {
  const day = s => /^\d{4}-\d{2}-\d{2}$/.test(s || "") ? Date.parse(s + "T00:00:00Z") : NaN;
  const start = day(b.checkin), end = day(b.checkout), now = Date.now(), DAY = 864e5;
  if (!(end > start) || (end - start) / DAY > MAX_NIGHTS) return false;
  if (start < now - 2 * DAY || start > now + 550 * DAY) return false;
  const name = clean_(b.name), phone = digits_(b.phone);
  if (!name || name.length > 60 || phone.length < 7 || phone.length > 15) return false;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean_(b.email))) return false;
  if (/https?:\/\/|www\.|<[a-z\/]/i.test(name + " " + clean_(b.note))) return false;
  return true;
}

function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (err) { return reply_("bad request"); }
  // Hidden field that people never see. Only bots fill it in, so drop those quietly.
  if (b && b.website) return reply_("ok");
  if (!b || !valid_(b)) return reply_("bad request");

  // Leading apostrophe stores values as plain text (no formulas, no date reformatting).
  const t = v => "'" + String(v || "").slice(0, 300);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = sheet_();
    const rows = sh.getDataRange().getValues().slice(1);
    const now = Date.now();
    const within = (r, ms) => now - new Date(r[0]).getTime() < ms;
    const samePerson = r => digits_(r[4]) === digits_(b.phone) || clean_(r[5]).toLowerCase() === clean_(b.email).toLowerCase();
    const sameDates = r => clean_(r[1]) === b.checkin && clean_(r[2]) === b.checkout;
    // Sent twice (double tap or retry): keep one row.
    if (rows.some(r => samePerson(r) && sameDates(r) && !/declin|cancel/i.test(r[8]))) return reply_("ok");
    if (rows.filter(r => within(r, 36e5)).length >= MAX_PER_HOUR ||
        rows.filter(r => within(r, 864e5)).length >= MAX_PER_DAY ||
        rows.filter(r => within(r, 864e5) && samePerson(r)).length >= MAX_PER_PERSON_PER_DAY) {
      return reply_("busy");
    }
    sh.appendRow([new Date(), t(b.checkin), t(b.checkout), t(b.name), t(b.phone), t(b.email), t(b.guests), t(b.note), "Requested"]);
  } finally {
    lock.releaseLock();
  }
  // The request is already saved, so a mail problem must not look like a failure to the guest.
  try { alert_(b); } catch (err) { console.error("Alert email failed: " + err); }
  return reply_("ok");
}

// Emails the owners. Goes to the sheet owner's account, or to the addresses in the
// ALERT_EMAILS script property (comma separated). Addresses stay out of the public code.
function alert_(b) {
  const to = PropertiesService.getScriptProperties().getProperty("ALERT_EMAILS") || Session.getEffectiveUser().getEmail();
  const oneLine = v => clean_(v).replace(/\s+/g, " ").slice(0, 300);
  MailApp.sendEmail(to,
    "New Spa Condo request: " + oneLine(b.checkin) + " to " + oneLine(b.checkout),
    ["Name: " + oneLine(b.name), "Check-in: " + oneLine(b.checkin), "Check-out: " + oneLine(b.checkout),
     "Guests: " + oneLine(b.guests), "Phone: " + oneLine(b.phone), "Email: " + oneLine(b.email),
     "Note: " + oneLine(b.note), "", "Confirm or decline it in the sheet:",
     SpreadsheetApp.getActiveSpreadsheet().getUrl()].join("\n"));
}

// Run this once from the Apps Script editor to approve email and check that alerts arrive.
function testAlert() {
  alert_({ checkin: "TEST", checkout: "TEST", name: "Test alert", guests: "1", phone: "-", email: "-", note: "No action needed" });
}
