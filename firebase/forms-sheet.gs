// Bind to the restricted leads spreadsheet and set INGEST_SECRET in Script Properties.
const LEAD_TABS = { callback: "Callbacks", consultation: "Consultations" };
const LEAD_COLUMNS = ["Request ID", "Submitted at (UTC)", "Full name", "Phone", "Email", "ZIP", "County", "Service interest", "Lead source", "Page", "Consent", "Consent version"];

function doPost(event) {
  const response = accepted => ContentService.createTextOutput(JSON.stringify({ accepted })).setMimeType(ContentService.MimeType.JSON);
  let lock;
  try {
    const { secret, record } = JSON.parse(event.postData.contents);
    const properties = PropertiesService.getScriptProperties();
    const expected = properties.getProperty("INGEST_SECRET");
    const sheetId = properties.getProperty("SPREADSHEET_ID");
    if (!expected || !sheetId || expected !== secret || !record || !Object.hasOwn(LEAD_TABS, record.type)) return response(false);
    lock = LockService.getScriptLock();
    lock.waitLock(10000);
    const sheet = SpreadsheetApp.openById(sheetId).getSheetByName(LEAD_TABS[record.type]);
    if (!sheet) return response(false);
    if (!sheet.getLastRow()) sheet.appendRow(LEAD_COLUMNS);
    const rows = sheet.getLastRow();
    if (rows > 1 && sheet.getRange(2, 1, rows - 1, 1).createTextFinder(record.id).matchEntireCell(true).findNext()) return response(true);
    const safe = value => typeof value === "string" && /^[=+@-]/.test(value) ? "'" + value : value;
    const values = [record.id, record.time, record.name, record.phone, record.email, record.zip, record.county,
      record.service, record.source, record.page, record.consent, record.consentVersion];
    sheet.getRange(rows + 1, 1, 1, LEAD_COLUMNS.length).setNumberFormat("@").setValues([values.map(safe)]);
    SpreadsheetApp.flush();
    return response(true);
  } catch {
    return response(false);
  } finally {
    if (lock && lock.hasLock()) lock.releaseLock();
  }
}
