# Survey Portal / સર્વે પોર્ટલ

A survey website like Google Forms, made for NGO field staff who fill the forms themselves while visiting families.
Gujarati is the default language, and there is an English switch on every screen.

**What it does**
- **Staff logins.** Admins add staff, reset passwords and turn logins on or off. Staff fill surveys and create them.
- **Surveys.** Create, edit, duplicate, close or reopen a survey, and limit it to some villages.
  Question types: short answer, paragraph, number, single choice, multiple choice, dropdown, yes/no, date and mobile number.
- **Two kinds of survey.** You choose one when creating a survey:
  - **Family / clan data:** one response per family. Asks for the **village \***, the **family / clan (surname) \*** and the head of the family.
    Results can be compared between villages and between clans.
  - **Village data:** one response about the whole village (roads, water, school…). Asks only for the **village \***
    and, optionally, the person giving the information (for example, the Sarpanch). The clan columns are left out of
    its tables, charts and exports.
- **AI questions.** Type the topic, copy the ready-made instruction into ChatGPT, Gemini or Claude, then paste the reply back. The questions become fillable fields. There is no API key or cost.
- **Google Sheets by copy & paste.** The **Export** page copies responses in a ready format.
  Paste them into any Google Sheet and every answer lands in its own cell. Only new responses are copied each time.
  This needs no Google permissions or setup.
- **One shared database.** Logins, surveys, villages, clans and responses are kept on the server (Cloudflare),
  so every browser and phone sees the same data. Staff sign in anywhere with their own login.
- **Analytics.** Totals, responses by village, by clan, by staff and by day, a chart for each question, and a **comparison table** (for example, "Ration card type × Village"). You can export it to CSV.
- **Works without internet** while filling surveys. Responses wait on the phone and are sent automatically when the signal returns.
- **Responses screen.** Search, filter, view one response, and download a CSV that opens in Excel with Gujarati intact.

---

## 1. Start using it

1. Put the website online (see section 3), or run it on a computer (needs Node.js, nothing to install):
   ```bash
   node dev/server.mjs
   ```
   Then open http://localhost:8765. The local copy keeps its data in `dev/data.json`.
2. Sign in as **admin / admin123** and **change the password** right away (click your name at the top right).
3. Add your villages and clans (**ગામ અને કુટુંબ**), your staff logins (**સ્ટાફ**) and a survey (**સર્વે**).

A brand-new database always starts with just the login **admin / admin123**. Until it is changed, a red bar
reminds the admin to change it, because anyone who knows the link could try that password.

## 2. Getting the data into Google Sheets (Export page)

1. Open **નિકાસ (Sheets) / Export** and choose the survey.
2. Pick a **layout**:
   - **One row per family**: one column per question. Best for reading, filtering and printing.
   - **One row per answer**: columns *Question* and *Answer*. Best for **pivot tables** (for example, count
     "Has ration card? = No" per village). Multiple-choice answers get one row per option ticked.
3. Pick the sheet **language** (Gujarati or English).
4. Press **📋 Copy for Google Sheets**. Open your sheet, click cell **A1** (or the first empty cell in column A
   below your data), and press **Ctrl+V** (⌘V on a Mac).
5. Next time, "Only new responses" is ticked and the header row is switched off,
   so you just paste the new rows below the old ones. Use **one sheet tab per survey**.

**Download CSV** gives the same table as a file, for Excel or for *File → Import* in Google Sheets.

### Backups and old data

All staff phones share the server's data, so there is nothing to collect by hand.
- **Backup:** on the Export page, the admin presses **⬇ Download backup file** now and then and keeps the file safe.
  **⬆ Add a data file to the server** loads a backup or an old data file back in. Nothing is added twice, and
  existing logins on the server are never overwritten by a file.
- **Data from before the server:** if a browser still holds data from the old "on this device" version,
  the admin's Export page shows **☁️ Send this data to the server**. Open the site in that browser, sign in as admin and press it.
- Backup files contain staff logins (passwords in scrambled form only) and survey answers. Keep them private.

### Optional: automatic Google Sheets connection

If your Google account allows it, the files in `apps-script/` can save every response straight into a Google Sheet
with no copy and paste. Google sometimes blocks this ("app not verified"), which is why copy & paste is the main way.
<details><summary>Setup steps</summary>

1. Go to https://sheets.new and make a new Google Sheet.
2. Choose **Extensions → Apps Script**, paste in `apps-script/Code.gs`, and click **Save**.
3. Pick **`setup`** and click **Run**, then allow access.
4. Click **Deploy → New deployment → Web app** (Execute as: **Me**, Who has access: **Anyone**) and copy the URL.
5. Paste the URL into `API_URL` in `js/config.js`.

This replaces the Cloudflare database: set `API_URL` back to `'/api'` to use Cloudflare again.
</details>

## 3. Put the website online

Use **Cloudflare** (free). It hosts both the website and the shared database:
Workers & Pages → Create → connect the GitHub repo. Leave the build command empty and keep the deploy command
`npx wrangler deploy`. Every `git push` updates the site.
- `wrangler.jsonc` holds the settings: the website files, the `/api` Worker (`worker/index.js`) and its database
  (one Durable Object with SQLite storage, included in the free plan).
- `.assetsignore` lists the repository files that are not put online.
- The data lives in Cloudflare, not in GitHub, and a new deploy never erases it.

Plain static hosts (Netlify Drop, GitHub Pages) can't run the `/api` part. There, set `API_URL: ''` in `js/config.js`
to fall back to the old mode, where each browser keeps its own separate data.

On a phone, staff can open the link and choose **"Add to Home screen"** so it works like an app.

---

## How the data is stored in the Google Sheet (automatic connection only)

| Tab | Contents |
|---|---|
| `Staff` | username, name, role (admin/staff), mobile, active. Passwords are stored only as salted hashes. |
| `Surveys` | survey definitions (the questions are stored as JSON) |
| `Responses` | one row per response: survey, date, staff, village, clan, head of family, answers (JSON). The app and analytics read this tab. |
| `Villages`, `Clans` | master lists. A new clan typed during a survey is added automatically. |
| `📋 <survey name>` | an easy-to-read copy: one row per family and one column per question. If you add a question later, it gets a new column. |

Notes:
- Don't rename or reorder the columns in the first five tabs. You can edit the `📋` tabs freely; the app never reads them.
- When a survey is deleted, its `📋` tab is kept and renamed `🗑 …` as a backup.

## Roles

| | Staff | Admin |
|---|---|---|
| Fill surveys, create and edit surveys | ✅ | ✅ |
| See analytics | ✅ | ✅ |
| See responses | own only | all |
| Delete surveys or responses, manage villages, clans and staff | – | ✅ |

## Gujarati and English

- **Buttons, menus and messages** are translated in `js/i18n.js`. Change any line there to change the wording.
- **Your own content** (survey names, questions, answer options, village and clan names, staff names) has an optional
  **English** box next to the Gujarati one. When the app is switched to English, the English text is shown;
  if the English box is empty, the Gujarati text is shown.
  - The **✨ AI** button fills in the English translation automatically (choose "Gujarati + English translation").
  - When adding villages or clans in bulk, write the English name after a comma: `ગોધર, Godhar`.
- Answers are always **saved in Gujarati** (the Gujarati option), whichever language was on screen, so
  counts and charts stay correct.
- Free-text answers that staff type (for example, the head of family's name) are shown exactly as typed.
- Switching language while filling a form or editing a survey keeps everything already typed.

> Already set up Google Sheets with an older version of `Code.gs`? Paste in the new `Code.gs`, run `setup` once more
> (this adds the new English columns and does not touch your data), then deploy a **New version**.

## Works without internet / install as an app

- Once a phone has opened the site one time, it keeps a copy of the app (`sw.js`, a "service worker").
  After that, the app **opens with no internet** and shows the surveys from the last time it was online.
  Filled forms wait on the phone (the orange "pending" pill) and are sent automatically when the signal returns.
  This needs the site to be on **https** (Cloudflare is), or on `localhost`.
- On the phone, use the browser menu → **"Add to Home screen" / "Install app"** to get an app icon.
- Staff need to sign in once while online. After that they stay signed in for 30 days.
- ⚠️ Responses that are still "pending" exist only on that phone. Don't clear the browser's data before they are sent.

## Updating the website

After changing any file, raise **every** `?v=` number in `index.html`, including the one on `sw.js?v=`
(for example from `v=6` to `v=7`). Phones then load the new version instead of the old saved copy.
If you add a new `.js` file, also add it to the `FILES` list at the top of `sw.js`.

## Security notes

- **Change admin123 straight away.** The link is public, and the first password is written in this README.
- Every request is checked on the server: staff can't open admin actions, and a login locks for 10 minutes after
  8 wrong passwords. Changing a password signs that person out on their other devices.
- Passwords are stored only as salted SHA-256 hashes, never in plain text. Backup files carry only these hashes,
  but they still contain survey answers, so keep them private.
- Everything sent to the server is checked and trimmed. Records with unexpected ids or formats are refused.
- Text starting with `=`, `+`, `-` or `@` is exported as plain text, so it can't run as a spreadsheet formula.
- Renaming a village or clan also updates its existing responses.
- Deleted responses come back if an older backup file that still contains them is loaded again.

## Limits to know

- Google Apps Script is free but not instant: each save takes about 1–3 seconds.
  It works well for a few staff and tens of thousands of responses.
- The analytics screen loads all responses into the browser. That's fine up to about 20–30 thousand.
- Cloudflare's free plan allows about 100,000 requests a day and 5 GB of stored data, which is far more than a
  team of field staff needs.

---

### ગુજરાતીમાં ટૂંકમાં

1. વેબસાઇટ Cloudflare પર મૂકો અને લિંક સ્ટાફને મોકલો. બધો ડેટા સર્વર પર એક જગ્યાએ સચવાય છે – કોઈ પણ ફોન કે બ્રાઉઝરથી એ જ ડેટા દેખાય.
2. `admin` / `admin123` થી લોગિન કરો અને **તરત પાસવર્ડ બદલો**, પછી ગામો, કુટુંબ, સ્ટાફ અને સર્વે ઉમેરો.
3. **નિકાસ (Sheets)** પાનું ખોલો → "Google Sheets માટે કૉપી કરો" → Google Sheet માં A1 પર ક્લિક કરીને Ctrl+V.
4. ઇન્ટરનેટ ન હોય તો પણ સર્વે ભરી શકાય; નેટ આવતાં જવાબો આપોઆપ સર્વર પર જાય.
5. એડમિન ક્યારેક **બેકઅપ ફાઇલ** ડાઉનલોડ કરીને સાચવી રાખે.
# survey_sarthi
