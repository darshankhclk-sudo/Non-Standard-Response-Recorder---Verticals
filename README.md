# Aristo Non-Standard Approval Form

The original 12-field form layout is retained.

## Architecture (no Supabase)
- Vercel hosts the public form and server-side API routes.
- The existing Google Sheet remains the source of truth:
  - `Conditions` supplies the live dropdown options.
  - `Submissions` receives new submissions.
- Google Apps Script reads Conditions, appends submissions, and sends the confirmation email with MailApp.
- There is no Supabase database or Supabase account requirement.

## Google Apps Script setup
1. Open the existing Apps Script project associated with the current form.
2. Replace the server code with `apps-script/Code.gs`.
3. In Project Settings > Script Properties add:
   - `API_SECRET`: a long random secret value.
   - `SPREADSHEET_ID`: `1y2t5s85_XnAph3bAJQagzA9dKXSdvbb01temfzMFWlY` (optional; this is the default).
4. Deploy > New deployment > Web app.
5. Set Execute as: Me. Set Who has access: Anyone.
6. Authorize Google Sheets and Mail permissions.
7. Copy the deployed `/exec` URL.

The same Apps Script web app handles dropdown reads and form submissions. Vercel calls it server-side with the shared secret. Do not put the secret in browser code.

## Vercel setup
1. Import this GitHub repository.
2. Set project name to `aristo-non-standard-approval`.
3. Add these Production environment variables:
   - `APPS_SCRIPT_WEB_APP_URL`: the deployed Apps Script `/exec` URL.
   - `APPS_SCRIPT_SHARED_SECRET`: exactly the same value as Apps Script `API_SECRET`.
4. Deploy (or redeploy after adding environment variables).

Expected default URL: `https://aristo-non-standard-approval.vercel.app`, if that project name is available.

## Updating Conditions
Edit the existing Google Sheet's `Conditions` tab. Dropdown data is fetched from Apps Script; no Vercel redeployment is needed. Apps Script caches Conditions for 60 seconds. Run `clearCache()` in Apps Script to clear the cache immediately after a change.

## Test before sharing
- Confirm Door Type options load.
- Confirm Specify Request options update after selecting Door Type and Approval Type.
- Submit one test record.
- Verify it appears in the existing `Submissions` tab.
- Verify the confirmation email arrives at the entered email address.

Existing historic submissions are not imported, overwritten, or changed.
