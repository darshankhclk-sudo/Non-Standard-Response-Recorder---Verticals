const APPROVAL_TYPES = ['PROFILE', 'INFILL', 'ACCESSORIES/COMPONENTS', 'INSTALLATION'];
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const supabaseUrl = process.env.SUPABASE_URL, serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) return res.status(500).json({ error: 'Supabase environment variables are not configured.' });
  try {
    const url = `${supabaseUrl.replace(/\/$/, '')}/rest/v1/form_config?id=eq.approval_form&select=conditions`;
    const response = await fetch(url, { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` }, cache: 'no-store' });
    if (!response.ok) throw new Error(`Supabase returned ${response.status}`);
    const rows = await response.json();
    if (!rows.length || !rows[0].conditions) throw new Error('Approval form Conditions data was not found in Supabase.');
    const conditions = rows[0].conditions, { doorType, approvalType } = req.query || {};
    if (doorType !== undefined || approvalType !== undefined) {
      if (!doorType || !approvalType || !APPROVAL_TYPES.includes(String(approvalType).toUpperCase())) return res.status(200).json({ options: [] });
      return res.status(200).json({ options: conditions[String(doorType)]?.[String(approvalType).toUpperCase()] || [] });
    }
    return res.status(200).json({ doorTypes: Object.keys(conditions) });
  } catch (error) { console.error('Dropdown load error:', error); return res.status(500).json({ error: 'Unable to load dropdown options.' }); }
};