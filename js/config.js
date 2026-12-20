/*
 * ============ APP SETTINGS / એપ સેટિંગ્સ ============
 * 1. ORG_NAME  – your organisation's name (shown in the header).
 * 2. API_URL   – where the shared data is kept:
 *      '/api'  (default) the Cloudflare Worker in worker/ – one database for every browser and phone.
 *              To test on your computer, run:  node dev/server.mjs
 *      ''      no server: each browser keeps its own separate data (old mode).
 *      or a Google Apps Script "Web app URL" (apps-script/Code.gs, see README.md).
 *    First login on a new database: admin / admin123 – change it straight away.
 */
window.APP_CONFIG = {
  ORG_NAME: { gu: 'સારથી ગોધર', en: 'Sarthi Godhar' },
  API_URL: '/api',
  // true = fill a new device with a made-up sample survey (for trying the app). Keep false for real use.
  SAMPLE_DATA: false,
  DEFAULT_LANG: 'gu'
};
