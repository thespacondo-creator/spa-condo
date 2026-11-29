// ===== The Spa Condo settings (safe to edit) =====
window.SPA_CONDO = {
  // Web App URL from the Google Sheet script (see SETUP.md). Leave "" until it's set up.
  REQUESTS_URL: "https://script.google.com/macros/s/AKfycbypfhlwKakzTMmsn_tvqPPgAPHwc6yIYuEjLvi_Pucshg5yVLgRZQbNMn8D4iaeCxxm/exec",

  // Stays that are already booked: [check-in, check-out, first name], dates as "YYYY-MM-DD".
  // The check-out day itself stays free for the next guest to arrive.
  // You can also manage bookings in the Google Sheet instead.
  BOOKED: [
    // ["2026-12-24", "2026-12-28", "Anderson family"],
  ],
};
