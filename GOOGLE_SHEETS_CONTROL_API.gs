/**
 * RojyoMart B2B public website settings bridge.
 * Exposes ONLY Settings!A3:B30 and PromoBanners rows marked Side=hero.
 * Deploy as Web App: Execute as Me; Who has access: Anyone.
 */
const SPREADSHEET_ID = "1Ru91hH4ZeeTpmpIL-cxDz2_e6fcwzIS5qVw_lkW6iN4";

function doGet(e) {
  const callback = String((e && e.parameter && e.parameter.callback) || "");
  if (!/^[A-Za-z_$][0-9A-Za-z_$]*$/.test(callback)) {
    return ContentService.createTextOutput("Invalid callback")
      .setMimeType(ContentService.MimeType.TEXT);
  }

  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const settingsSheet = ss.getSheetByName("Settings");
    const bannersSheet = ss.getSheetByName("PromoBanners");
    if (!settingsSheet || !bannersSheet) throw new Error("Required sheet tab not found");

    const settingsValues = settingsSheet.getRange("A3:B30").getDisplayValues();
    const settings = [];
    settingsValues.slice(1).forEach(row => {
      const key = String(row[0] || "").trim();
      if (key) settings.push({ Setting: key, Value: String(row[1] || "").trim() });
    });

    const bannerValues = bannersSheet.getDataRange().getDisplayValues();
    const headers = (bannerValues[0] || []).map(h => String(h || "").trim());
    const banners = bannerValues.slice(1).map(row => {
      const obj = {};
      headers.forEach((header, i) => { if (header) obj[header] = String(row[i] || "").trim(); });
      return obj;
    }).filter(row => String(row.Side || "").trim().toLowerCase() === "hero");

    const payload = { ok: true, settings: settings, banners: banners };
    return ContentService.createTextOutput(callback + "(" + JSON.stringify(payload) + ");")
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  } catch (err) {
    const payload = { ok: false, error: String(err && err.message || err) };
    return ContentService.createTextOutput(callback + "(" + JSON.stringify(payload) + ");")
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
}
