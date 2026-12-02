module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  if (req.method !== 'GET') return res.status(405).json({ error:'Method not allowed' });
  const endpoint=process.env.APPS_SCRIPT_WEB_APP_URL, secret=process.env.APPS_SCRIPT_SHARED_SECRET;
  if(!endpoint||!secret)return res.status(500).json({error:'Google Apps Script connection is not configured.'});
  const hasDoor=Boolean(req.query && req.query.doorType), hasApproval=Boolean(req.query && req.query.approvalType);
  const payload=hasDoor&&hasApproval
    ? {action:'getThirdDropdownOptions',doorType:req.query.doorType,approvalType:req.query.approvalType,apiSecret:secret}
    : {action:'getFirstDropdownOptions',apiSecret:secret};
  try{
    const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(payload),redirect:'follow'});
    const data=await response.json();
    if(!response.ok||!data.success)throw new Error(data.error||'Google Apps Script request failed.');
    return res.status(200).json(hasDoor&&hasApproval?{options:data.options||[]}:{doorTypes:data.options||[]});
  }catch(error){console.error('Dropdown API error:',error);return res.status(502).json({error:error.message||'Unable to load dropdown options.'});}
};