# Aristo Non-Standard Approval Form

Keeps the original form layout and 12 fields.

## Data flow
- Vercel hosts the public form and API routes.
- Supabase stores only the live Conditions/dropdown data.
- Google Sheets continues to receive new rows in the existing Submissions tab.
- Google Apps Script sends the existing-style confirmation email using MailApp.

## Supabase
1. Run supabase/schema.sql in Supabase SQL Editor.
2. Run supabase/seed_conditions.sql.
3. Keep the Supabase service-role key private. Vercel reads it only server-side.
4. To update dropdowns later, edit public.form_config row id=approval_form, column conditions. No Vercel redeployment is needed.

## Google Apps Script
1. Open the existing Apps Script project and replace its server code with apps-script/Code.gs.
2. In Project Settings > Script Properties set API_SECRET (a long random value) and SPREADSHEET_ID (existing sheet ID).
3. Deploy > New deployment > Web app; Execute as Me; Who has access Anyone.
4. Authorize Google Sheets and Mail permissions, then copy the /exec URL.
5. The endpoint checks the shared secret; do not publish that secret in client code.

## Vercel
Import this GitHub repository and set project name aristo-non-standard-approval.
Add Production environment variables:
- SUPABASE_URL
- SUPABASE_SERVICE_ROLE_KEY
- APPS_SCRIPT_WEB_APP_URL
- APPS_SCRIPT_SHARED_SECRET (must match Apps Script API_SECRET)
Redeploy after adding environment variables.
Expected URL: https://aristo-non-standard-approval.vercel.app (if available).

## Test before sharing
Load dropdowns, submit one test record, verify it appears in the existing Submissions tab, and verify the confirmation email arrives.
Existing historical rows are not imported, overwritten, or changed.
