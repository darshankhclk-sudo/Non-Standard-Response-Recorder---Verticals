const { getSheetsClient, SPREADSHEET_ID } = require('../lib/googleSheets');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const sheets = await getSheetsClient();
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "'Conditions'!A:ZZ",
    });
    const rows = response.data.values || [];
    if (!rows.length) return res.status(200).json({ doorTypes: [], options: [] });

    const doorTypes = rows[0].slice(1).map(v => String(v || '').trim()).filter(Boolean);
    const structured = {};
    doorTypes.forEach(type => {
      structured[type] = {
        'PROFILE': [],
        'INFILL': [],
        'ACCESSORIES/COMPONENTS': [],
        'INSTALLATION': [],
      };
    });

    const validTypes = new Set(Object.keys(structured[doorTypes[0] || ''] || {}));
    let currentApprovalType = '';

    for (let i = 1; i < rows.length; i++) {
      const row = rows[i] || [];
      const firstCell = String(row[0] || '').trim().toUpperCase();
      if (validTypes.has(firstCell)) currentApprovalType = firstCell;

      if (!currentApprovalType) continue;
      for (let j = 1; j < row.length; j++) {
        const doorType = doorTypes[j - 1];
        const value = String(row[j] || '').trim();
        if (doorType && value && structured[doorType] &&
            !structured[doorType][currentApprovalType].includes(value)) {
          structured[doorType][currentApprovalType].push(value);
        }
      }
    }

    const doorType = String(req.query.doorType || '');
    const approvalType = String(req.query.approvalType || '').toUpperCase();
    if (doorType && approvalType) {
      return res.status(200).json({ options: structured[doorType]?.[approvalType] || [] });
    }
    return res.status(200).json({ doorTypes });
  } catch (error) {
    console.error('Dropdown API error:', error);
    return res.status(500).json({ error: 'Unable to load dropdown options from Google Sheets.' });
  }
};
