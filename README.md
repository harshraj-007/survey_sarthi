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
- **Data files.** Without a server, each phone keeps its own data. Staff send a data file to the admin by WhatsApp or email,
  and the admin loads it to combine everyone's responses. The same response is never added twice.
- **Analytics.** Totals, responses by village, by clan, by staff and by day, a chart for each question, and a **comparison table** (for example, "Ration card type × Village"). You can export it to CSV.
- **Works without internet** while filling surveys. Data is saved on the phone.
- **Responses screen.** Search, filter, view one response, and download a CSV that opens in Excel with Gujarati intact.

---

## 1. Start using it

1. Put the website online (see section 3), or run it on a computer:
   ```bash
   python3 -m http.server 8765
   ```
   Then open http://localhost:8765
2. Sign in as **admin / admin123** and **change the password** right away (click your name at the top right).
3. Add your villages and clans (**ગામ અને કુટુંબ**), your staff logins (**સ્ટાફ**) and a survey (**સર્વે**).

Want to try it with made-up data first? Set `SAMPLE_DATA: true` in `js/config.js` on a fresh browser.
This adds a sample survey with 64 answers and the extra login `staff1` / `staff123`.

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

### Working with several staff phones

Each phone (or computer) keeps its own data in its browser.
- **Staff → Admin:** on the Export page, staff press **⬇ Download data file** and send it to the admin.
  The admin presses **⬆ Load a data file** for each one.
  The admin's device then has everyone's responses for analytics and for copying to Sheets.
- **Admin → Staff (new surveys and logins):** the admin unticks *with responses*, downloads their data file
  and sends it to staff. On a new phone, staff tap **📂 Set up this phone from a data file** on the login
  screen, then sign in with their own username.
- The data file contains staff logins, with passwords in scrambled form only. Share it only within your team.
- ⚠️ Staff should **not clear the browser's data** (history, site data) on their phone until they have sent their
  data file to the admin. Otherwise their responses are lost.

### Optional: automatic Google Sheets connection

If your Google account allows it, the files in `apps-script/` can save every response straight into a Google Sheet
with no copy and paste. Google sometimes blocks this ("app not verified"), which is why copy & paste is the main way.
<details><summary>Setup steps</summary>

1. Go to https://sheets.new and make a new Google Sheet.
2. Choose **Extensions → Apps Script**, paste in `apps-script/Code.gs`, and click **Save**.
3. Pick **`setup`** and click **Run**, then allow access.
4. Click **Deploy → New deployment → Web app** (Execute as: **Me**, Who has access: **Anyone**) and copy the URL.
5. Paste the URL into `API_URL` in `js/config.js`.

With this on, all phones share one set of data, so data files aren't needed.
</details>

## 3. Put the website online

The website is a set of plain files (`index.html`, `css/` and `js/`), so any free static host works:
- **Cloudflare (recommended, no bandwidth limit)**: Workers & Pages → Create → connect the GitHub repo. Leave the build command empty and keep the deploy command `npx wrangler deploy`. The settings are in `wrangler.jsonc`, and `.assetsignore` lists the files that are not put online. Every `git push` updates the site.
- **Netlify Drop** (easiest): go to https://app.netlify.com/drop and drag the project folder onto it. You get a link to share with staff.
- **GitHub Pages**: upload the folder to a GitHub repository, then turn on Settings → Pages.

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
  After that, the app **opens and works with no internet**, and responses are saved on the phone.
  This needs the site to be on **https** (Netlify and GitHub Pages are), or on `localhost`.
- On the phone, use the browser menu → **"Add to Home screen" / "Install app"** to get an app icon.
- Data is kept in the browser's IndexedDB storage, which holds hundreds of MB (thousands of responses).
  The app also asks the browser to keep it permanently.
- ⚠️ **iPhone / Safari:** Safari may delete a website's saved data if the site is not opened for about
  7 days. Installing it to the Home screen avoids this. Either way, ask staff to send their data file regularly.

## Updating the website

After changing any file, raise **every** `?v=` number in `index.html`, including the one on `sw.js?v=`
(for example from `v=6` to `v=7`). Phones then load the new version instead of the old saved copy.
If you add a new `.js` file, also add it to the `FILES` list at the top of `sw.js`.

## Security notes

- **No-server mode:** logins stop casual use of a shared phone, but the data sits inside that phone's browser.
  Anyone who can unlock the phone and knows browser developer tools could read it. Keep phones locked with a PIN.
- Passwords are stored only as salted SHA-256 hashes, never in plain text, and data files carry only these hashes.
  Data files still contain survey answers, so share them only within your team.
- Data loaded from a file is checked: records with unexpected ids or formats are skipped.
- Text starting with `=`, `+`, `-` or `@` is exported as plain text, so it can't run as a spreadsheet formula.
- Renaming a village or clan also updates its existing responses.
- Deleted responses come back if an older data file that still contains them is loaded again.

## Limits to know

- Google Apps Script is free but not instant: each save takes about 1–3 seconds.
  It works well for a few staff and tens of thousands of responses.
- The analytics screen loads all responses into the browser. That's fine up to about 20–30 thousand.
- Without the automatic connection, data lives in each phone's browser. Send data files to the admin regularly
  (for example, at the end of every field day) as a backup.

---

### ગુજરાતીમાં ટૂંકમાં

1. વેબસાઇટ Netlify / GitHub Pages પર મૂકો અને લિંક સ્ટાફને મોકલો.
2. `admin` / `admin123` થી લોગિન કરો, પાસવર્ડ બદલો, પછી ગામો, કુટુંબ, સ્ટાફ અને સર્વે ઉમેરો.
3. **નિકાસ (Sheets)** પાનું ખોલો → "Google Sheets માટે કૉપી કરો" → Google Sheet માં A1 પર ક્લિક કરીને Ctrl+V.
4. સ્ટાફ પોતાની **ડેટા ફાઇલ** WhatsApp થી એડમિનને મોકલે; એડમિન "ડેટા ફાઇલ લોડ કરો" થી બધું ભેગું કરે.
5. નવો સર્વે કે સ્ટાફ ઉમેર્યા પછી એડમિન પોતાની ડેટા ફાઇલ ("જવાબો સાથે" ની નિશાની કાઢીને) સ્ટાફને મોકલે.
# survey_sarthi
