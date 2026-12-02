module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const endpoint = process.env.APPS_SCRIPT_WEB_APP_URL, secret = process.env.APPS_SCRIPT_SHARED_SECRET;
  if (!endpoint || !secret) return res.status(500).json({ error: 'Submission service is not configured yet.' });
  const data = req.body || {};
  const required = ['oprNo','region','channel','dealerName','clientName','email','doorType','approvalType','specificRequest','requestCategory','requestSpecification'];
  const missing = required.filter(key => !String(data[key] || '').trim());
  if (missing.length) return res.status(400).json({ error: `Please complete all required fields: ${missing.join(', ')}` });
  try {
    const response = await fetch(endpoint, { method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify({action:'submitFormData',apiSecret:secret,formData:data}), redirect:'follow' });
    const text = await response.text(); let result;
    try { result = JSON.parse(text); } catch { throw new Error('Google Apps Script did not return JSON. Check its Web App deployment and access settings.'); }
    if (!response.ok || !result.success) return res.status(502).json({error:result.error || 'Could not save the submission to Google Sheets.'});
    return res.status(200).json({success:true,emailSent:result.emailSent !== false});
  } catch (error) { console.error('Form submission error:',error); return res.status(502).json({error:error.message || 'Submission failed.'}); }
};