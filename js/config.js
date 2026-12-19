/*
 * ============ APP SETTINGS / એપ સેટિંગ્સ ============
 * 1. ORG_NAME  – your organisation's name (shown in the header).
 * 2. API_URL   – paste the Google Apps Script "Web app URL" here after you deploy
 *                apps-script/Code.gs (see README.md). Example:
 *                'https://script.google.com/macros/s/AKfycb.../exec'
 *    Leave it EMPTY ('') to run WITHOUT a server: data is stored on each device and you
 *    put it into Google Sheets with the Export section (copy & paste). First login: admin / admin123
 */
window.APP_CONFIG = {
  ORG_NAME: { gu: 'સારથી ગોધર', en: 'Sarthi Godhar' },
  API_URL: '',
  // true = fill a new device with a made-up sample survey (for trying the app). Keep false for real use.
  SAMPLE_DATA: false,
  DEFAULT_LANG: 'gu'
};
