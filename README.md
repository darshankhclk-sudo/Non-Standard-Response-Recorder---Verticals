# Aristo Non-Standard Approval Form

The original 12-field approval form interface and workflow are retained.

## Architecture (Vercel + Google Sheets + Resend; no Apps Script or Supabase)

- Vercel hosts the original form and its server-side API routes.
- Vercel reads the existing Google Sheet's `Conditions` tab for the dynamic Door Type and Specify Request dropdowns.
- Vercel appends each submission to the existing `Submissions` tab, preserving the original 13-column order (Timestamp + the 12 form fields).
- Resend sends the confirmation email after Google Sheets confirms that the submission has been saved.
- No Google Apps Script and no Supabase are used.

## One-time Google Sheets setup

1. In Google Cloud Console, create or select a project and enable the **Google Sheets API**.
2. Create a **service account** and generate a JSON key.
3. Share the existing Google spreadsheet with the service account's `client_email` as an **Editor**. Do not make the spreadsheet public.
4. Keep the complete service-account JSON private. Add it to Vercel as the `GOOGLE_SERVICE_ACCOUNT_JSON` environment variable.

The spreadsheet ID defaults to the existing sheet:
`1y2t5s85_XnAph3bAJQagzA9dKXSdvbb01temfzMFWlY`

Optionally set `GOOGLE_SHEET_ID` in Vercel if the spreadsheet ID changes.

The `Conditions` tab keeps the same layout as the original Apps Script:
- First row, columns B onward: Door Type names.
- Column A below the header: approval type section labels (PROFILE, INFILL, ACCESSORIES/COMPONENTS, INSTALLATION).
- Values in each door-type column are the corresponding Specify Request options.

Dropdown data is read from the sheet when requested; edits to Conditions do not require a Vercel redeployment.

## One-time Resend setup

1. Create a Resend account.
2. Verify a sender domain you control in Resend.
3. Add these Vercel environment variables:
   - `RESEND_API_KEY`: your Resend API key.
   - `RESEND_FROM_EMAIL`: a verified sender address on that domain (for example, `approvals@yourdomain.com`).

The confirmation email subject and content retain the original form's wording and submitted-field summary. The sender display name is **Approval Form System**.

## Vercel setup

1. Import this GitHub repository into Vercel.
2. Add the environment variables above to the Vercel project (Production, and Preview if you plan to test Preview deployments).
3. Deploy or redeploy after adding the variables.

Required environment variables:
- `GOOGLE_SERVICE_ACCOUNT_JSON`
- `RESEND_API_KEY`
- `RESEND_FROM_EMAIL`

Optional:
- `GOOGLE_SHEET_ID`

## Submission behavior

- The form validates required fields before submission.
- A row is appended to the existing `Submissions` tab.
- If that tab does not exist, Vercel creates it and adds the original headers.
- The confirmation email is attempted only after the sheet write succeeds.
- If the sheet save succeeds but email sending fails, the API reports that the submission was saved and the email was not sent. It does not discard the saved submission.

Existing historic submissions are not imported, overwritten, or changed.

## Test before sharing

- Confirm Door Type options load.
- Select Door Type and Approval Type; confirm Specify Request updates.
- Submit one test record.
- Verify the row appears in the existing `Submissions` tab.
- Verify the confirmation email arrives at the entered address.
