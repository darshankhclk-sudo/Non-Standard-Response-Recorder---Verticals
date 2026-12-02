const { getSheetsClient, SPREADSHEET_ID } = require('../lib/googleSheets');

const HEADERS = [
  'Timestamp', 'OPR NO', 'Region', 'Channel', 'Dealer Name', 'Client Name',
  'Email', 'Door Type', 'Approval Type', 'Specific Request',
  'Request Category', 'Request Specification', 'Remarks'
];

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

function createEmailBody(data) {
  const fields = [
    ['OPR NO', data.oprNo], ['Region', data.region], ['Channel', data.channel],
    ['Dealer Name', data.dealerName], ['Client Name', data.clientName],
    ['Email Address', data.email], ['Door Type', data.doorType],
    ['Approval Type', data.approvalType], ['Specific Request', data.specificRequest],
    ['Request Category', data.requestCategory],
    ['Request Specification', data.requestSpecification],
    ['Remarks', data.remarks || 'N/A'],
  ];
  const rows = fields.map(([label, value]) =>
    '<tr><td style="padding:12px;border:1px solid #ddd;">' + escapeHtml(label) +
    '</td><td style="padding:12px;border:1px solid #ddd;">' + escapeHtml(value) + '</td></tr>'
  ).join('');

  return '<div style="font-family:Arial,sans-serif;font-size:16px;color:#333;max-width:600px;margin:auto;border:1px solid #ddd;padding:20px;">' +
    '<h2 style="color:#0d6efd;">Thank you for your submission!</h2>' +
    '<p>We have received your approval request for <strong>OPR ' + escapeHtml(data.oprNo) +
    '</strong>. Here is a copy of the data you submitted:</p>' +
    '<table style="width:100%;border-collapse:collapse;margin-top:20px;">' +
    '<tr style="background-color:#f4f4f4;"><td style="padding:12px;border:1px solid #ddd;font-weight:bold;width:30%;">Field</td>' +
    '<td style="padding:12px;border:1px solid #ddd;font-weight:bold;">Submission</td></tr>' +
    rows + '</table><p style="margin-top:20px;font-size:14px;color:#777;">This is an automated message. Please do not reply.</p></div>';
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const data = req.body || {};
  const required = ['oprNo', 'region', 'channel', 'dealerName', 'clientName', 'email',
    'doorType', 'approvalType', 'specificRequest', 'requestCategory', 'requestSpecification'];
  const missing = required.filter(key => !String(data[key] || '').trim());
  if (missing.length) return res.status(400).json({ error: 'Please complete all required fields: ' + missing.join(', ') });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.email))) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  try {
    const sheets = await getSheetsClient();
    const meta = await sheets.spreadsheets.get({
      spreadsheetId: SPREADSHEET_ID,
      fields: 'sheets.properties.title',
    });
    const hasSubmissions = (meta.data.sheets || []).some(s => s.properties?.title === 'Submissions');

    if (!hasSubmissions) {
      await sheets.spreadsheets.batchUpdate({
        spreadsheetId: SPREADSHEET_ID,
        requestBody: { requests: [{ addSheet: { properties: { title: 'Submissions' } } }] },
      });
      await sheets.spreadsheets.values.update({
        spreadsheetId: SPREADSHEET_ID,
        range: "'Submissions'!A1:M1",
        valueInputOption: 'RAW',
        requestBody: { values: [HEADERS] },
      });
    }

    const timestamp = new Date().toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true,
    });
    const row = [
      timestamp, data.oprNo, data.region, data.channel, data.dealerName,
      data.clientName, data.email, data.doorType, data.approvalType,
      data.specificRequest, data.requestCategory, data.requestSpecification,
      data.remarks || '',
    ];

    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: "'Submissions'!A:M",
      valueInputOption: 'USER_ENTERED',
      insertDataOption: 'INSERT_ROWS',
      requestBody: { values: [row] },
    });

    // Send the confirmation only after Google Sheets confirms the row was saved.
    let emailSent = false;
    try {
      const apiKey = process.env.RESEND_API_KEY;
      const from = process.env.RESEND_FROM_EMAIL;
      if (!apiKey || !from) throw new Error('Resend is not configured.');
      const emailResponse = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: 'Approval Form System <' + from + '>',
          to: [data.email],
          subject: 'Approval Form Submission Received - OPR: ' + data.oprNo,
          html: createEmailBody(data),
        }),
      });
      if (!emailResponse.ok) {
        const detail = await emailResponse.text();
        throw new Error('Resend error: ' + detail);
      }
      emailSent = true;
    } catch (emailError) {
      console.error('Confirmation email failed after sheet save:', emailError);
    }

    return res.status(200).json({ success: true, emailSent });
  } catch (error) {
    console.error('Submission API error:', error);
    return res.status(500).json({ error: 'Could not save the submission to Google Sheets. ' + (error.message || '') });
  }
};
