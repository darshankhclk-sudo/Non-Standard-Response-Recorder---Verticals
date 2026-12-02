/**
 * Set Script Properties:
 * API_SECRET = same secret as APPS_SCRIPT_SHARED_SECRET in Vercel
 * SPREADSHEET_ID = 1y2t5s85_XnAph3bAJQagzA9dKXSdvbb01temfzMFWlY
 */
const DEFAULT_SPREADSHEET_ID = '1y2t5s85_XnAph3bAJQagzA9dKXSdvbb01temfzMFWlY';
const SUBMISSION_SHEET_NAME = 'Submissions';
function doPost(e) {
  try {
    const payload=JSON.parse((e&&e.postData&&e.postData.contents)||'{}');
    const expected=PropertiesService.getScriptProperties().getProperty('API_SECRET');
    if(!expected||payload.apiSecret!==expected)return jsonResponse({success:false,error:'Unauthorized request.'});
    const d=payload.formData||{};
    const required=['oprNo','region','channel','dealerName','clientName','email','doorType','approvalType','specificRequest','requestCategory','requestSpecification'];
    const missing=required.filter(k=>!String(d[k]||'').trim());
    if(missing.length)return jsonResponse({success:false,error:'Missing required fields: '+missing.join(', ')});
    const id=PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID')||DEFAULT_SPREADSHEET_ID;
    const ss=SpreadsheetApp.openById(id);let sh=ss.getSheetByName(SUBMISSION_SHEET_NAME);
    const headers=['Timestamp','OPR NO','Region','Channel','Dealer Name','Client Name','Email','Door Type','Approval Type','Specific Request','Request Category','Request Specification','Remarks'];
    if(!sh){sh=ss.insertSheet(SUBMISSION_SHEET_NAME);sh.appendRow(headers);sh.getRange(1,1,1,headers.length).setFontWeight('bold');sh.setFrozenRows(1);}
    sh.appendRow([new Date(),d.oprNo,d.region,d.channel,d.dealerName,d.clientName,d.email,d.doorType,d.approvalType,d.specificRequest,d.requestCategory,d.requestSpecification,d.remarks||'']);
    let emailSent=true,emailError='';
    try{MailApp.sendEmail({to:d.email,subject:'Approval Form Submission Received - OPR: '+d.oprNo,htmlBody:createEmailBody(d),name:'Approval Form System'});}
    catch(mailErrorValue){emailSent=false;emailError=String(mailErrorValue);console.error('Confirmation email failed: '+emailError);}
    return jsonResponse({success:true,emailSent,emailError});
  }catch(error){console.error('Submission failed: '+error);return jsonResponse({success:false,error:String(error)});}
}
function jsonResponse(value){return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);}
function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function createEmailBody(d){
  const fields=[['OPR NO',d.oprNo],['Region',d.region],['Channel',d.channel],['Dealer Name',d.dealerName],['Client Name',d.clientName],['Email Address',d.email],['Door Type',d.doorType],['Approval Type',d.approvalType],['Specific Request',d.specificRequest],['Request Category',d.requestCategory],['Request Specification',d.requestSpecification],['Remarks',d.remarks||'N/A']];
  const rows=fields.map(f=>'<tr><td style="padding:12px;border:1px solid #ddd;">'+esc(f[0])+'</td><td style="padding:12px;border:1px solid #ddd;">'+esc(f[1])+'</td></tr>').join('');
  return '<div style="font-family:Arial,sans-serif;font-size:16px;color:#333;max-width:600px;margin:auto;border:1px solid #ddd;padding:20px;"><h2 style="color:#0d6efd;">Thank you for your submission!</h2><p>We have received your approval request for <strong>OPR '+esc(d.oprNo)+'</strong>. Here is a copy of the data you submitted:</p><table style="width:100%;border-collapse:collapse;margin-top:20px;"><tr style="background:#f4f4f4;"><td style="padding:12px;border:1px solid #ddd;font-weight:bold;">Field</td><td style="padding:12px;border:1px solid #ddd;font-weight:bold;">Submission</td></tr>'+rows+'</table><p style="margin-top:20px;font-size:14px;color:#777;">This is an automated message. Please do not reply.</p></div>';
}