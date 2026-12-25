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
- The calendar shows dates only. Names, phone numbers and emails stay in your sheet.
- To show a stay you booked yourself, add a row with the dates, a name, and Status `Booked`.

## Updating the script and turning on alerts
1. In the sheet, open **Extensions > Apps Script**, replace the code with `apps-script/Code.gs` and click **Save**.
2. Choose `testAlert` next to the Run button, click **Run**, and approve the email permission. A test email should arrive.
3. Click **Deploy > Manage deployments**, edit (pencil), set Version to **New version**, then **Deploy**. This keeps the same web address.
4. To alert more than one person: **Project Settings > Script properties**, add `ALERT_EMAILS` with the addresses separated by commas.
