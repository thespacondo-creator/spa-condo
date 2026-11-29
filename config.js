// ===== Spa Condo site settings (safe for Pat to edit) =====
window.SPA_CONDO = {
  // Paste the Web App URL from your Google Apps Script here (see SETUP.md).
  // Until it's set, the request form can't save, and only RESERVED_WEEKS below show on the calendar.
  REQUESTS_URL: "",

  // Day each rental week starts. 0 = Sunday ... 6 = Saturday. [GUESS: Saturday to Saturday]
  WEEK_START_DAY: 6,

  // How many weeks ahead the calendar shows.
  WEEKS_AHEAD: 52,

  // Weeks that are already reserved, by the date the week starts ("YYYY-MM-DD").
  // Once the Google Sheet is connected you can manage these there instead.
  RESERVED_WEEKS: [
    // "2026-12-26",
  ],
};
