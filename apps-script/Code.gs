/**
 * Existing Google Sheet remains the source of truth.
 * Script Properties:
 * API_SECRET = same value as APPS_SCRIPT_SHARED_SECRET in Vercel
 * SPREADSHEET_ID = 1y2t5s85_XnAph3bAJQagzA9dKXSdvbb01temfzMFWlY
 */
const DEFAULT_SPREADSHEET_ID = '1y2t5s85_XnAph3bAJQagzA9dKXSdvbb01temfzMFWlY';
const CONDITIONS_SHEET_NAME = 'Conditions';
const SUBMISSION_SHEET_NAME = 'Submissions';
const VALID_APPROVAL_TYPES = ['PROFILE','INFILL','ACCESSORIES/COMPONENTS','INSTALLATION'];

function doPost(e) {
  try {
    const payload = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const expected = PropertiesService.getScriptProperties().getProperty('API_SECRET');
    if (!expected || payload.apiSecret !== expected) return jsonResponse({ success:false, error:'Unauthorized request.' });

    if (payload.action === 'getFirstDropdownOptions') return jsonResponse({ success:true, options:getFirstDropdownOptions() });
    if (payload.action === 'getThirdDropdownOptions') return jsonResponse({ success:true, options:getThirdDropdownOptions(payload.doorType, payload.approvalType) });
    if (payload.action === 'submitFormData') return jsonResponse(submitFormData(payload.formData || {}));
    return jsonResponse({ success:false, error:'Unknown action.' });
  } catch (error) {
    console.error('Request failed: ' + error);
    return jsonResponse({ success:false, error:String(error) });
  }
}
function getSpreadsheet_() {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID') || DEFAULT_SPREADSHEET_ID;
  return SpreadsheetApp.openById(id);
}
function getSheetData() {
  const cache = CacheService.getScriptCache();
  const cached = cache.get('sheetData');
  if (cached) return JSON.parse(cached);
  const sheet = getSpreadsheet_().getSheetByName(CONDITIONS_SHEET_NAME);
  if (!sheet) throw new Error("Could not find a sheet named '" + CONDITIONS_SHEET_NAME + "'.");
  const values = sheet.getDataRange().getValues();
  const structured = {};
  const doorTypes = values[0].slice(1);
  doorTypes.forEach(type => { if (String(type).trim()) structured[type] = { PROFILE:[], INFILL:[], 'ACCESSORIES/COMPONENTS':[], INSTALLATION:[] }; });
  let current = '';
  for (let i=1;i<values.length;i++) {
    const row=values[i], first=String(row[0] || '').trim().toUpperCase();
    if (VALID_APPROVAL_TYPES.includes(first)) current=first;
    if (current) for (let j=1;j<row.length;j++) {
      const door=doorTypes[j-1], value=String(row[j] == null ? '' : row[j]).trim();
      if (door && value && structured[door] && structured[door][current] && !structured[door][current].includes(value)) structured[door][current].push(value);
    }
  }
  cache.put('sheetData', JSON.stringify(structured), 60);
  return structured;
}
function getFirstDropdownOptions() { return Object.keys(getSheetData()); }
function getThirdDropdownOptions(doorType, approvalType) {
  if (!doorType || !approvalType) return [];
  const data=getSheetData();
  return data[doorType] && data[doorType][String(approvalType).toUpperCase()] || [];
}
function submitFormData(d) {
  const required=['oprNo','region','channel','dealerName','clientName','email','doorType','approvalType','specificRequest','requestCategory','requestSpecification'];
  const missing=required.filter(k=>!String(d[k] || '').trim());
  if(missing.length) return {success:false,error:'Missing required fields: '+missing.join(', ')};
  const ss=getSpreadsheet_(); let sheet=ss.getSheetByName(SUBMISSION_SHEET_NAME);
  const headers=['Timestamp','OPR NO','Region','Channel','Dealer Name','Client Name','Email','Door Type','Approval Type','Specific Request','Request Category','Request Specification','Remarks'];
  if(!sheet){sheet=ss.insertSheet(SUBMISSION_SHEET_NAME);sheet.appendRow(headers);sheet.getRange(1,1,1,headers.length).setFontWeight('bold');sheet.setFrozenRows(1);}
  sheet.appendRow([new Date(),d.oprNo,d.region,d.channel,d.dealerName,d.clientName,d.email,d.doorType,d.approvalType,d.specificRequest,d.requestCategory,d.requestSpecification,d.remarks || '']);
  let emailSent=true;
  try { MailApp.sendEmail({to:d.email,subject:'Approval Form Submission Received - OPR: '+d.oprNo,htmlBody:createEmailBody(d),name:'Approval Form System'}); }
  catch(err) { emailSent=false; console.error('Confirmation email failed: '+err); }
  return {success:true,emailSent:emailSent};
}
function clearCache() { CacheService.getScriptCache().remove('sheetData'); }
function jsonResponse(value) { return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON); }
function esc(value) { return String(value == null ? '' : value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function createEmailBody(d) {
  const fields=[['OPR NO',d.oprNo],['Region',d.region],['Channel',d.channel],['Dealer Name',d.dealerName],['Client Name',d.clientName],['Email Address',d.email],['Door Type',d.doorType],['Approval Type',d.approvalType],['Specific Request',d.specificRequest],['Request Category',d.requestCategory],['Request Specification',d.requestSpecification],['Remarks',d.remarks || 'N/A']];
  const rows=fields.map(f=>'<tr><td style="padding:12px;border:1px solid #ddd;">'+esc(f[0])+'</td><td style="padding:12px;border:1px solid #ddd;">'+esc(f[1])+'</td></tr>').join('');
  return '<div style="font-family:Arial,sans-serif;font-size:16px;color:#333;max-width:600px;margin:auto;border:1px solid #ddd;padding:20px;"><h2 style="color:#0d6efd;">Thank you for your submission!</h2><p>We have received your approval request for <strong>OPR '+esc(d.oprNo)+'</strong>. Here is a copy of the data you submitted:</p><table style="width:100%;border-collapse:collapse;margin-top:20px;"><tr style="background:#f4f4f4;"><td style="padding:12px;border:1px solid #ddd;font-weight:bold;">Field</td><td style="padding:12px;border:1px solid #ddd;font-weight:bold;">Submission</td></tr>'+rows+'</table><p style="margin-top:20px;font-size:14px;color:#777;">This is an automated message. Please do not reply.</p></div>';
}