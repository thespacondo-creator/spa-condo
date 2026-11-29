# Switching on shared week requests (about 5 minutes)

GitHub Pages can only show files, it can't save anything. So requests are stored in a Google Sheet that you own, and the site reads from it. No visitor needs an account.

1. Create a new Google Sheet (any name, for example "Spa Condo requests").
2. In the sheet, open **Extensions > Apps Script**.
3. Delete what's there, paste in everything from `apps-script/Code.gs`, and click **Save**.
4. Click **Deploy > New deployment**. Pick type **Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Click **Deploy**, approve the permissions Google asks for, and copy the **Web app URL** (ends in `/exec`).
6. Put that URL in `config.js` as `REQUESTS_URL` (or send it to Claude to do it).

## Managing requests
- New requests appear as rows in the **Requests** tab with Status `Requested`.
- Change Status to `Booked` to confirm a stay. Those days turn grey on the calendar.
- Change Status to `Declined` to take a request off the calendar.
- The calendar shows each guest's first name and dates. Phone numbers and emails stay in your sheet only.
- To show a stay you booked yourself, add a row with the dates, a name, and Status `Booked`.
