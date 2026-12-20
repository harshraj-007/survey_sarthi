/* Gujarati (default) + English strings. Add/edit translations here. */
const I18N = {
  gu: {
    appName: 'સર્વે પોર્ટલ',
    langSwitch: 'English',
    // nav
    home: 'મુખ્ય પાનું', surveys: 'સર્વે', fillSurvey: 'સર્વે ભરો', responses: 'જવાબો', analytics: 'વિશ્લેષણ',
    masters: 'ગામ અને કુટુંબ', staff: 'સ્ટાફ', logout: 'બહાર નીકળો', tutorial: 'ઉપયોગ માર્ગદર્શિકા (PDF)', changePassword: 'પાસવર્ડ બદલો',
    // login
    login: 'સ્ટાફ લોગિન', loginSub: 'તમારું વપરાશકર્તા નામ અને પાસવર્ડ દાખલ કરો',
    username: 'વપરાશકર્તા નામ', password: 'પાસવર્ડ', signIn: 'પ્રવેશ કરો', signingIn: 'પ્રવેશ થઈ રહ્યો છે...',
    demoMode: 'ડેમો મોડ: ડેટા ફક્ત આ બ્રાઉઝરમાં સચવાય છે. Google Sheets જોડવા માટે js/config.js માં API_URL મૂકો.',
    demoLogin: 'ડેમો લોગિન: admin / admin123',
    // common
    save: 'સાચવો', cancel: 'રદ કરો', delete: 'કાઢી નાખો', edit: 'ફેરફાર', add: 'ઉમેરો', close: 'બંધ કરો',
    search: 'શોધો', all: 'બધા', yes: 'હા', no: 'ના', loading: 'લોડ થઈ રહ્યું છે...', saved: 'સચવાઈ ગયું',
    deleted: 'કાઢી નાખ્યું', confirmDelete: 'શું તમે ખરેખર કાઢી નાખવા માંગો છો?', actions: 'ક્રિયાઓ',
    required: 'ફરજિયાત', requiredMsg: 'આ પ્રશ્નનો જવાબ ફરજિયાત છે', optional: 'વૈકલ્પિક', name: 'નામ',
    date: 'તારીખ', from: 'તારીખથી', to: 'તારીખ સુધી', export: 'CSV ડાઉનલોડ', refresh: 'તાજું કરો',
    back: '← પાછા', status: 'સ્થિતિ', active: 'ચાલુ', closed: 'બંધ', role: 'ભૂમિકા', admin: 'એડમિન', staffRole: 'સ્ટાફ',
    error: 'કંઈક ખોટું થયું', noData: 'હજુ કોઈ ડેટા નથી', total: 'કુલ', count: 'સંખ્યા', percent: 'ટકા',
    // home
    welcome: 'નમસ્તે, {name}', homeSub: 'આજે કયો સર્વે ભરવો છે?',
    kpiResponses: 'કુલ જવાબો', kpiToday: 'આજના જવાબો', kpiVillages: 'ગામો આવરી લીધા', kpiClans: 'કુટુંબો / અટક', kpiSurveys: 'ચાલુ સર્વે', kpiMine: 'મારા જવાબો',
    qFill: 'સર્વે ભરો', qFillSub: 'ગામ અને કુટુંબ પ્રમાણે ડેટા દાખલ કરો',
    qCreate: 'નવો સર્વે બનાવો', qCreateSub: 'જાતે અથવા AI ની મદદથી પ્રશ્નો બનાવો',
    qAnalytics: 'વિશ્લેષણ જુઓ', qAnalyticsSub: 'ગામ અને કુટુંબ પ્રમાણે આંકડા',
    pendingSync: '{n} જવાબ મોકલવાના બાકી', syncNow: 'હમણાં મોકલો', synced: '{n} જવાબ મોકલાયા', offlineSaved: 'ઇન્ટરનેટ નથી – જવાબ ફોનમાં સાચવ્યો. નેટ આવતાં આપમેળે મોકલાશે.',
    // surveys
    surveysSub: 'બધા સર્વે – બનાવો, ફેરફાર કરો અથવા ભરો',
    newSurvey: '+ નવો સર્વે', editSurvey: 'સર્વેમાં ફેરફાર', surveyTitle: 'સર્વેનું નામ', surveyDesc: 'વર્ણન / સૂચના',
    targetVillages: 'કયા ગામો માટે?', targetVillagesHint: 'કોઈ પસંદ ન કરો તો બધા ગામો માટે ચાલુ રહેશે',
    questions: 'પ્રશ્નો', question: 'પ્રશ્ન', addQuestion: '+ પ્રશ્ન ઉમેરો', qType: 'જવાબનો પ્રકાર',
    qOptions: 'વિકલ્પો (દરેક લીટીમાં એક)', noQuestions: 'હજુ કોઈ પ્રશ્ન નથી. ઉપર "પ્રશ્ન ઉમેરો" અથવા "AI થી પ્રશ્નો" વાપરો.',
    questionsCount: '{n} પ્રશ્નો', responsesCount: '{n} જવાબો', createdBy: 'બનાવનાર', allVillages: 'બધા ગામો',
    fillNow: 'ભરો', duplicate: 'નકલ', open: 'ખોલો', closeSurvey: 'બંધ કરો', reopen: 'ફરી ચાલુ કરો',
    titleRequired: 'સર્વેનું નામ લખો', needQuestion: 'ઓછામાં ઓછો એક પ્રશ્ન ઉમેરો', emptyLabel: 'પ્રશ્ન {n} ખાલી છે',
    needOptions: 'પ્રશ્ન {n} માટે ઓછામાં ઓછા 2 વિકલ્પ લખો', moveUp: 'ઉપર', moveDown: 'નીચે',
    standardFields: 'દરેક સર્વેમાં આપમેળે પૂછાશે: ગામ, કુટુંબ / અટક, કુટુંબના વડાનું નામ',
    // types
    t_text: 'ટૂંકો જવાબ', t_paragraph: 'લાંબો જવાબ', t_number: 'સંખ્યા', t_radio: 'એક વિકલ્પ પસંદ કરો',
    t_checkbox: 'એકથી વધુ વિકલ્પ', t_dropdown: 'ડ્રોપડાઉન યાદી', t_yesno: 'હા / ના', t_date: 'તારીખ', t_phone: 'મોબાઇલ નંબર',
    // AI
    aiBtn: '✨ AI થી પ્રશ્નો', aiTitle: 'AI ની મદદથી પ્રશ્નો બનાવો',
    aiStep1: 'સર્વેનો વિષય લખો', aiTopicPh: 'દા.ત. વિધવા સહાય યોજના, રેશન કાર્ડ, આયુષ્માન કાર્ડ, ખેતીની સ્થિતિ...',
    aiCount: 'કેટલા પ્રશ્નો?', aiLang: 'પ્રશ્નોની ભાષા', aiLangGu: 'ફક્ત ગુજરાતી', aiLangEn: 'ફક્ત અંગ્રેજી', aiLangBoth: 'ગુજરાતી + અંગ્રેજી અનુવાદ (ભલામણ)',
    aiStep2: 'આ સૂચના કૉપી કરો અને ChatGPT / Gemini / Claude માં મૂકો', copyPrompt: '📋 સૂચના કૉપી કરો', copied: 'કૉપી થઈ ગયું',
    openChatGPT: 'ChatGPT ખોલો', openGemini: 'Gemini ખોલો', openClaude: 'Claude ખોલો',
    aiStep3: 'AI નો જવાબ અહીં પેસ્ટ કરો', aiPastePh: 'AI એ આપેલો આખો જવાબ અહીં પેસ્ટ કરો (JSON અથવા સામાન્ય યાદી બંને ચાલશે)',
    aiPreview: 'તપાસો', aiFound: '{n} પ્રશ્નો મળ્યા', aiNone: 'કોઈ પ્રશ્ન ઓળખાયો નહીં. કૃપા કરીને AI નો આખો જવાબ પેસ્ટ કરો.',
    aiAdd: 'આ પ્રશ્નો સર્વેમાં ઉમેરો', aiAdded: '{n} પ્રશ્નો ઉમેરાયા',
    aiManualTip: 'ટીપ: તમે જાતે પણ લખી શકો – દરેક પ્રશ્ન એક લીટીમાં, વિકલ્પો "-" થી શરૂ કરો, અને પ્રકાર [હા/ના], [સંખ્યા], [એકથી વધુ] કૌંસમાં લખો. ફરજિયાત માટે અંતે * મૂકો.',
    // fill
    chooseSurvey: 'ભરવા માટે સર્વે પસંદ કરો', noActiveSurveys: 'હાલ કોઈ ચાલુ સર્વે નથી',
    village: 'ગામ', clan: 'કુટુંબ / અટક', familyHead: 'કુટુંબના વડાનું નામ', selectVillage: '-- ગામ પસંદ કરો --',
    clanHint: 'યાદીમાંથી પસંદ કરો અથવા નવું નામ લખો', select: '-- પસંદ કરો --',
    familyDetails: 'કુટુંબની વિગત', submit: 'જમા કરો', submitting: 'મોકલાઈ રહ્યું છે...',
    submitted: 'જવાબ સફળતાપૂર્વક જમા થયો!', fillAnother: 'આ જ ગામમાં બીજું કુટુંબ ભરો', fixErrors: 'લાલ નિશાનવાળા પ્રશ્નો ભરો',
    yourAnswer: 'તમારો જવાબ', phoneInvalid: '10 અંકનો મોબાઇલ નંબર લખો', filledBy: 'ભરનાર',
    // responses
    responsesSub: 'જમા થયેલા બધા જવાબો', survey: 'સર્વે', allSurveys: 'બધા સર્વે', viewResponse: 'જવાબ જુઓ',
    rowsShown: '{n} જવાબો દેખાય છે', submittedAt: 'જમા કર્યાનો સમય',
    // analytics
    analyticsSub: 'ગામ અને કુટુંબ પ્રમાણે આંકડાકીય વિશ્લેષણ',
    byVillage: 'ગામ પ્રમાણે જવાબો', byClan: 'કુટુંબ / અટક પ્રમાણે જવાબો', overTime: 'સમય પ્રમાણે જવાબો', byStaff: 'સ્ટાફ પ્રમાણે જવાબો',
    perDay: 'દરરોજ જમા થયેલા જવાબો', topN: 'ટોચના {n}', questionAnalysis: 'પ્રશ્ન પ્રમાણે વિશ્લેષણ',
    pickSurveyForQ: 'પ્રશ્ન પ્રમાણે વિશ્લેષણ જોવા ઉપર એક સર્વે પસંદ કરો',
    answered: 'જવાબ આપ્યા', avg: 'સરેરાશ', min: 'ન્યૂનતમ', max: 'મહત્તમ', sum: 'સરવાળો',
    latestAnswers: 'તાજેતરના જવાબો', crossTab: 'સરખામણી કોષ્ટક', crossTabSub: 'કોઈ એક પ્રશ્નના જવાબો ગામ કે કુટુંબ પ્રમાણે સરખાવો',
    compareBy: 'પ્રમાણે સરખાવો', pickQuestion: 'પ્રશ્ન પસંદ કરો', showCount: 'સંખ્યા', showPct: 'ટકા',
    chart: 'ચાર્ટ', table: 'કોષ્ટક', noChoiceQ: 'આ સર્વેમાં પસંદગીવાળો (વિકલ્પ / હા-ના) પ્રશ્ન નથી',
    others: 'અન્ય', noAnswer: '(જવાબ નથી)', rowPctNote: 'દરેક હરોળમાં ટકા = તે ગામ/કુટુંબના કુલ જવાબોમાંથી',
    // masters
    mastersSub: 'ગામો અને કુટુંબ / અટકની યાદી', villages: 'ગામો', clans: 'કુટુંબ / અટક', taluka: 'તાલુકો',
    addVillage: '+ ગામ ઉમેરો', addClan: '+ કુટુંબ / અટક ઉમેરો', bulkAdd: 'એક સાથે ઘણા ઉમેરો – દરેક લીટીમાં એક. અંગ્રેજી નામ સાથે: ગોધર, Godhar',
    nameEn: 'અંગ્રેજી નામ', nameGu: 'ગુજરાતી નામ', editName: 'નામ બદલો',
    qGu: 'પ્રશ્ન (ગુજરાતી)', qEn: 'અંગ્રેજીમાં પ્રશ્ન (વૈકલ્પિક)', optsGu: 'વિકલ્પો – ગુજરાતી (દરેક લીટીમાં એક)', optsEn: 'અંગ્રેજીમાં વિકલ્પો (એ જ ક્રમમાં, વૈકલ્પિક)',
    titleEn: 'સર્વેનું નામ – અંગ્રેજીમાં (વૈકલ્પિક)', descEn: 'વર્ણન – અંગ્રેજીમાં (વૈકલ્પિક)', copySuffix: ' (નકલ)',
    enHint: 'અંગ્રેજી લખાણ ત્યારે દેખાશે જ્યારે એપ English માં હોય. ખાલી રાખો તો ગુજરાતી જ દેખાશે.',
    // staff
    staffSub: 'સ્ટાફ સભ્યોના લોગિન બનાવો અને સંભાળો', addStaff: '+ સ્ટાફ ઉમેરો', editStaff: 'સ્ટાફ ફેરફાર',
    newPassword: 'નવો પાસવર્ડ', passwordKeep: 'બદલવો ન હોય તો ખાલી રાખો', isActive: 'લોગિન ચાલુ',
    confirmPassword: 'નવો પાસવર્ડ ફરીથી લખો', pwMismatch: 'બંને નવા પાસવર્ડ સરખા નથી', pwSame: 'નવો પાસવર્ડ જૂના કરતાં અલગ રાખો',
    e_BAD_OLD_PASSWORD: 'હાલનો પાસવર્ડ ખોટો છે', showPassword: 'પાસવર્ડ બતાવો',
    oldPassword: 'હાલનો પાસવર્ડ', passwordChanged: 'પાસવર્ડ બદલાઈ ગયો', mobile: 'મોબાઇલ',
    you: '(તમે)', inactive: 'બંધ', pwMin: 'પાસવર્ડ ઓછામાં ઓછા 6 અક્ષરનો રાખો',
    // errors
    e_AUTH: 'લોગિન સમાપ્ત થયું, ફરી પ્રવેશ કરો', e_BAD_LOGIN: 'વપરાશકર્તા નામ અથવા પાસવર્ડ ખોટો છે', e_FORBIDDEN: 'આ કામ માટે પરવાનગી નથી',
    // export & data files
    exportNav: 'નિકાસ (Sheets)', exportTitle: 'Google Sheets માં ડેટા મૂકો',
    exportSub: 'જવાબો કૉપી કરો અને Google Sheet માં પેસ્ટ કરો – દરેક જવાબ પોતાના અલગ ખાનામાં જશે.',
    layout: 'કોષ્ટકની રચના', layoutWide: 'દરેક કુટુંબની એક હરોળ', layoutLong: 'દરેક જવાબની એક હરોળ (Pivot table માટે)',
    exportLang: 'શીટની ભાષા', langGu: 'ગુજરાતી', langEn: 'English',
    onlyNew: 'ફક્ત નવા જવાબો (પહેલાં કૉપી ન કરેલા)', withHeader: 'પહેલી હરોળમાં મથાળાં (કૉલમના નામ)',
    headerHint: 'નવી શીટમાં પહેલી વાર પેસ્ટ કરો ત્યારે મથાળાં રાખો. પછી ફક્ત નવા જવાબો મથાળાં વગર છેલ્લી હરોળ નીચે ઉમેરો.',
    rowsReady: '{n} હરોળ તૈયાર', copySheets: '📋 Google Sheets માટે કૉપી કરો', openSheets: 'Google Sheets ખોલો ↗',
    copiedRows: '{n} હરોળ કૉપી થઈ. હવે Google Sheet માં ખાનું પસંદ કરીને પેસ્ટ કરો.',
    howToPaste: 'Google Sheet માં કેવી રીતે પેસ્ટ કરવું',
    paste1: 'ઉપરનું "કૉપી કરો" બટન દબાવો.',
    paste2: 'Google Sheet ખોલો. નવી શીટ હોય તો A1 ખાનું પસંદ કરો; પહેલેથી ડેટા હોય તો છેલ્લી હરોળ પછીના કૉલમ A ના પહેલા ખાલી ખાના પર ક્લિક કરો.',
    paste3: 'Ctrl+V દબાવો (Mac પર ⌘V; મોબાઇલ પર ખાનું દબાવી રાખો → Paste). દરેક જવાબ અલગ ખાનામાં આવી જશે.',
    paste4: 'દરેક સર્વે માટે અલગ શીટ (tab) રાખો, જેથી કૉલમ હંમેશા મેળ ખાય.',
    preview: 'પૂર્વાવલોકન (પહેલી 5 હરોળ)', resetMarks: 'કૉપી થયેલાની નોંધ ભૂંસો',
    resetMarksConfirm: 'બધા જવાબો ફરીથી "નવા" ગણાશે. ચાલુ રાખવું?', exportedCount: 'આ ઉપકરણ પરથી {n} જવાબ પહેલાં કૉપી થયા છે',
    nothingNew: 'કૉપી કરવા માટે કોઈ નવો જવાબ નથી', questionCol: 'પ્રશ્ન', answerCol: 'જવાબ',
    shareTitle: 'ફોન વચ્ચે ડેટા મોકલો / ભેગો કરો',
    shareSub: 'સર્વર વગર, દરેક ફોનમાં ડેટા અલગ સચવાય છે. ડેટા ફાઇલથી બધું એક જગ્યાએ ભેગું કરો.',
    shareStep1: 'સ્ટાફ: "ડેટા ફાઇલ ડાઉનલોડ કરો" દબાવી ફાઇલ WhatsApp / ઇમેઇલથી એડમિનને મોકલો.',
    shareStep2: 'એડમિન: દરેક ફાઇલ "ડેટા ફાઇલ લોડ કરો" થી ખોલો. બધા જવાબો ભેગા થશે (એક જ જવાબ બે વાર નહીં ઉમેરાય). પછી વિશ્લેષણ જુઓ અને Google Sheets માં કૉપી કરો.',
    shareStep3: 'નવો સર્વે કે નવો સ્ટાફ ઉમેર્યા પછી, એડમિન પોતાની ડેટા ફાઇલ ("જવાબો સાથે" ની નિશાની કાઢીને) સ્ટાફને મોકલે, જેથી સર્વે અને લોગિન તેમના ફોનમાં આવી જાય.',
    includeResponses: 'જવાબો સાથે', downloadData: '⬇ ડેટા ફાઇલ ડાઉનલોડ કરો', loadData: '⬆ ડેટા ફાઇલ લોડ કરો',
    importDone: 'ઉમેરાયું: {r} જવાબ, {s} સર્વે, {u} સ્ટાફ, {v} ગામ/કુટુંબ', importBad: 'આ સાચી ડેટા ફાઇલ નથી',
    setupFromFile: '📂 આ ફોનને ડેટા ફાઇલથી તૈયાર કરો', setupFromFileHint: 'એડમિને મોકલેલી ફાઇલ ખોલો, પછી તમારા પોતાના લોગિનથી પ્રવેશ કરો.',
    dataFileWarn: 'આ ફાઇલમાં સ્ટાફના લોગિન છે (પાસવર્ડ ગુપ્ત રીતે સાચવેલા). ફક્ત તમારી ટીમ સાથે જ શેર કરો.',
    localMode: 'ડેટા આ ઉપકરણમાં સચવાય છે. Google Sheets માં મૂકવા "નિકાસ" વિભાગ વાપરો.',
    firstLogin: 'પહેલી વાર: admin / admin123 (પછી પાસવર્ડ બદલો)',
    e_LOCKED: 'ઘણી વાર ખોટો પાસવર્ડ. 10 મિનિટ પછી ફરી પ્રયાસ કરો.', e_SERVER: 'સર્વરમાં ભૂલ. થોડી વાર પછી ફરી પ્રયાસ કરો.',
    delSurveyTitle: 'સર્વે કાઢી નાખો', delSurveyCount: 'આ સર્વેમાં સર્વર પર <b>{n}</b> જવાબ છે.',
    delSurveyWarn: '⚠️ સર્વે કાઢવાથી તેના બધા જવાબ કાયમ માટે ભૂંસાઈ જશે – પાછા નહીં આવે. પહેલાં તપાસો:',
    delSurveyStep1: 'નિકાસ પાનેથી આ સર્વેના બધા જવાબ Google Sheet માં કૉપી થયા છે.',
    delSurveyStep2: 'Google Sheet ના ખાલી ખાનામાં <code>=COUNTUNIQUE(B2:B)</code> લખો – જવાબ બરાબર <b>{n}</b> આવવો જોઈએ.',
    delSurveyStep3: 'સંખ્યા મેળ ન ખાય તો સર્વે <b>કાઢશો નહીં</b> – પહેલાં ખૂટતા જવાબ ફરી કૉપી કરો.',
    delSurveyType: 'Sheet ની સંખ્યા {n} સાથે મેળ ખાય છે? ખાતરી માટે અહીં {n} લખો', delSurveyBtn: 'કાયમ માટે કાઢી નાખો',
    defaultPwWarn: '⚠️ તમે હજી શરૂઆતનો પાસવર્ડ (admin123) વાપરો છો – કોઈ પણ લોગિન કરી શકે. અહીં ક્લિક કરીને હમણાં બદલો.',
    backupTitle: 'બેકઅપ અને જૂનો ડેટા', backupSub: 'બધો ડેટા હવે સર્વર પર એક જગ્યાએ સચવાય છે. સલામતી માટે ક્યારેક બેકઅપ ફાઇલ ડાઉનલોડ કરો.',
    downloadBackup: '⬇ બેકઅપ ફાઇલ ડાઉનલોડ કરો', restoreBackup: '⬆ ડેટા ફાઇલ સર્વર પર ઉમેરો',
    oldDataFound: 'આ બ્રાઉઝરમાં જૂનો (સર્વર પહેલાંનો) ડેટા મળ્યો: {s} સર્વે, {r} જવાબ, {u} સ્ટાફ.', oldDataBtn: '☁️ આ ડેટા સર્વર પર મોકલો', oldDataDone: 'જૂનો ડેટા સર્વર પર મોકલાઈ ગયો',
    surveyScope: 'આ સર્વે શેના વિશે છે?', badgeFamily: 'કુટુંબ', badgeVillage: 'ગામ',
    scopeFamily: '👨‍👩‍👧 કુટુંબ / અટકની માહિતી', scopeFamilyHint: 'દરેક કુટુંબ માટે અલગ જવાબ. પૂછાશે: ગામ *, કુટુંબ / અટક *, કુટુંબના વડાનું નામ',
    scopeVillage: '🏘️ ગામની માહિતી', scopeVillageHint: 'આખા ગામ વિશે એક જવાબ (રસ્તા, પાણી, શાળા...). પૂછાશે: ગામ *, માહિતી આપનારનું નામ',
    respondent: 'માહિતી આપનારનું નામ (દા.ત. સરપંચ)', respondentShort: 'માહિતી આપનાર', villageDetails: 'ગામની વિગત', fillAnotherVillage: 'બીજા ગામ માટે ભરો',
    e_NOT_FOUND: 'મળ્યું નહીં', e_EXISTS: 'આ વપરાશકર્તા નામ પહેલેથી છે', e_VALIDATION: 'માહિતી અધૂરી છે', e_NETWORK: 'ઇન્ટરનેટ જોડાણ નથી',
    e_STORAGE: 'ડેટા સાચવી શકાયો નહીં – ફોનમાં જગ્યા ઓછી છે. ડેટા ફાઇલ એડમિનને મોકલો અને ફોનમાં જગ્યા કરો.',
    surveyClosed: 'આ સર્વે બંધ છે', showingFirst: '(પહેલા {n} દેખાય છે – બધા માટે CSV ડાઉનલોડ કરો)'
  },
  en: {
    appName: 'Survey Portal',
    langSwitch: 'ગુજરાતી',
    home: 'Home', surveys: 'Surveys', fillSurvey: 'Fill survey', responses: 'Responses', analytics: 'Analytics',
    masters: 'Villages & Clans', staff: 'Staff', logout: 'Log out', tutorial: 'How to use – tutorial (PDF)', changePassword: 'Change password',
    login: 'Staff login', loginSub: 'Enter your username and password',
    username: 'Username', password: 'Password', signIn: 'Sign in', signingIn: 'Signing in...',
    demoMode: 'Demo mode: data is saved only in this browser. Set API_URL in js/config.js to connect Google Sheets.',
    demoLogin: 'Demo login: admin / admin123',
    save: 'Save', cancel: 'Cancel', delete: 'Delete', edit: 'Edit', add: 'Add', close: 'Close',
    search: 'Search', all: 'All', yes: 'Yes', no: 'No', loading: 'Loading...', saved: 'Saved',
    deleted: 'Deleted', confirmDelete: 'Are you sure you want to delete this?', actions: 'Actions',
    required: 'Required', requiredMsg: 'This question is required', optional: 'Optional', name: 'Name',
    date: 'Date', from: 'From date', to: 'To date', export: 'Download CSV', refresh: 'Refresh',
    back: '← Back', status: 'Status', active: 'Active', closed: 'Closed', role: 'Role', admin: 'Admin', staffRole: 'Staff',
    error: 'Something went wrong', noData: 'No data yet', total: 'Total', count: 'Count', percent: 'Percent',
    welcome: 'Hello, {name}', homeSub: 'Which survey are we filling today?',
    kpiResponses: 'Total responses', kpiToday: 'Responses today', kpiVillages: 'Villages covered', kpiClans: 'Families / clans', kpiSurveys: 'Active surveys', kpiMine: 'My responses',
    qFill: 'Fill a survey', qFillSub: 'Enter data village- and family-wise',
    qCreate: 'Create a survey', qCreateSub: 'Write questions yourself or with AI',
    qAnalytics: 'View analytics', qAnalyticsSub: 'Statistics by village and clan',
    pendingSync: '{n} pending to send', syncNow: 'Send now', synced: '{n} responses sent', offlineSaved: 'No internet – response saved on this device. It will be sent automatically.',
    surveysSub: 'All surveys – create, edit or fill',
    newSurvey: '+ New survey', editSurvey: 'Edit survey', surveyTitle: 'Survey name', surveyDesc: 'Description / instructions',
    targetVillages: 'For which villages?', targetVillagesHint: 'Leave empty to make it available for all villages',
    questions: 'Questions', question: 'Question', addQuestion: '+ Add question', qType: 'Answer type',
    qOptions: 'Options (one per line)', noQuestions: 'No questions yet. Use "Add question" or "Questions with AI" above.',
    questionsCount: '{n} questions', responsesCount: '{n} responses', createdBy: 'Created by', allVillages: 'All villages',
    fillNow: 'Fill', duplicate: 'Duplicate', open: 'Open', closeSurvey: 'Close', reopen: 'Reopen',
    titleRequired: 'Enter a survey name', needQuestion: 'Add at least one question', emptyLabel: 'Question {n} is empty',
    needOptions: 'Question {n} needs at least 2 options', moveUp: 'Up', moveDown: 'Down',
    standardFields: 'Always asked automatically: Village, Family / Clan, Head of family',
    t_text: 'Short answer', t_paragraph: 'Paragraph', t_number: 'Number', t_radio: 'Single choice',
    t_checkbox: 'Multiple choice', t_dropdown: 'Dropdown', t_yesno: 'Yes / No', t_date: 'Date', t_phone: 'Mobile number',
    aiBtn: '✨ Questions with AI', aiTitle: 'Create questions with AI',
    aiStep1: 'Describe the survey topic', aiTopicPh: 'e.g. widow pension scheme, ration card, Ayushman card, farming status...',
    aiCount: 'How many questions?', aiLang: 'Question language', aiLangGu: 'Gujarati only', aiLangEn: 'English only', aiLangBoth: 'Gujarati + English translation (recommended)',
    aiStep2: 'Copy this instruction and paste it into ChatGPT / Gemini / Claude', copyPrompt: '📋 Copy instruction', copied: 'Copied',
    openChatGPT: 'Open ChatGPT', openGemini: 'Open Gemini', openClaude: 'Open Claude',
    aiStep3: 'Paste the AI answer here', aiPastePh: 'Paste the full AI reply here (JSON or a plain list both work)',
    aiPreview: 'Check', aiFound: '{n} questions found', aiNone: 'No questions recognised. Please paste the full AI reply.',
    aiAdd: 'Add these questions to the survey', aiAdded: '{n} questions added',
    aiManualTip: 'Tip: you can also type it yourself – one question per line, options start with "-", type in brackets like [yes/no], [number], [multiple]. End with * for required.',
    chooseSurvey: 'Choose a survey to fill', noActiveSurveys: 'No active surveys right now',
    village: 'Village', clan: 'Family / Clan', familyHead: 'Head of family name', selectVillage: '-- Select village --',
    clanHint: 'Pick from the list or type a new name', select: '-- Select --',
    familyDetails: 'Family details', submit: 'Submit', submitting: 'Submitting...',
    submitted: 'Response submitted successfully!', fillAnother: 'Fill another family in this village', fixErrors: 'Please answer the questions marked in red',
    yourAnswer: 'Your answer', phoneInvalid: 'Enter a 10-digit mobile number', filledBy: 'Filled by',
    responsesSub: 'All submitted responses', survey: 'Survey', allSurveys: 'All surveys', viewResponse: 'View response',
    rowsShown: '{n} responses shown', submittedAt: 'Submitted at',
    analyticsSub: 'Statistical analysis by village and family / clan',
    byVillage: 'Responses by village', byClan: 'Responses by family / clan', overTime: 'Responses over time', byStaff: 'Responses by staff',
    perDay: 'Responses submitted per day', topN: 'Top {n}', questionAnalysis: 'Question-wise analysis',
    pickSurveyForQ: 'Pick one survey above to see question-wise analysis',
    answered: 'Answered', avg: 'Average', min: 'Min', max: 'Max', sum: 'Sum',
    latestAnswers: 'Latest answers', crossTab: 'Comparison table', crossTabSub: 'Compare answers to one question across villages or clans',
    compareBy: 'Compare by', pickQuestion: 'Pick a question', showCount: 'Count', showPct: 'Percent',
    chart: 'Chart', table: 'Table', noChoiceQ: 'This survey has no choice / yes-no questions',
    others: 'Others', noAnswer: '(no answer)', rowPctNote: 'Row percent = share of that village/clan\'s responses',
    mastersSub: 'Lists of villages and families / clans', villages: 'Villages', clans: 'Families / Clans', taluka: 'Taluka',
    addVillage: '+ Add village', addClan: '+ Add family / clan', bulkAdd: 'Add many at once – one per line. With English name: ગોધર, Godhar',
    nameEn: 'English name', nameGu: 'Gujarati name', editName: 'Edit name',
    qGu: 'Question (Gujarati)', qEn: 'Question in English (optional)', optsGu: 'Options – Gujarati (one per line)', optsEn: 'Options in English (same order, optional)',
    titleEn: 'Survey name in English (optional)', descEn: 'Description in English (optional)', copySuffix: ' (copy)',
    enHint: 'English text is shown when the app is switched to English. If left empty, the Gujarati text is shown.',
    staffSub: 'Create and manage staff logins', addStaff: '+ Add staff', editStaff: 'Edit staff',
    newPassword: 'New password', passwordKeep: 'Leave empty to keep current password', isActive: 'Login enabled',
    confirmPassword: 'Type the new password again', pwMismatch: 'The two new passwords do not match', pwSame: 'The new password must be different from the current one',
    e_BAD_OLD_PASSWORD: 'Current password is wrong', showPassword: 'Show passwords',
    oldPassword: 'Current password', passwordChanged: 'Password changed', mobile: 'Mobile',
    you: '(you)', inactive: 'Disabled', pwMin: 'Password must be at least 6 characters',
    e_AUTH: 'Session expired, please sign in again', e_BAD_LOGIN: 'Wrong username or password', e_FORBIDDEN: 'You do not have permission for this',
    exportNav: 'Export', exportTitle: 'Put data into Google Sheets',
    exportSub: 'Copy responses and paste them into a Google Sheet – every answer lands in its own cell.',
    layout: 'Layout', layoutWide: 'One row per family', layoutLong: 'One row per answer (for pivot tables)',
    exportLang: 'Sheet language', langGu: 'ગુજરાતી', langEn: 'English',
    onlyNew: 'Only new responses (not copied before)', withHeader: 'Include header row (column names)',
    headerHint: 'Keep the header the first time you paste into a new sheet. Later, add only new responses without the header, below the last row.',
    rowsReady: 'Rows ready: {n}', copySheets: '📋 Copy for Google Sheets', openSheets: 'Open Google Sheets ↗',
    copiedRows: '{n} rows copied. Now click a cell in your Google Sheet and paste.',
    howToPaste: 'How to paste into Google Sheets',
    paste1: 'Press the "Copy" button above.',
    paste2: 'Open your Google Sheet. For a new sheet click cell A1; if it already has data, click the first empty cell in column A below the last row.',
    paste3: 'Press Ctrl+V (⌘V on a Mac; on a phone long-press the cell → Paste). Every answer goes into its own cell.',
    paste4: 'Keep one sheet tab per survey so the columns always line up.',
    preview: 'Preview (first 5 rows)', resetMarks: 'Forget what was copied',
    resetMarksConfirm: 'All responses will count as "new" again. Continue?', exportedCount: '{n} responses were already copied from this device',
    nothingNew: 'No new responses to copy', questionCol: 'Question', answerCol: 'Answer',
    shareTitle: 'Share / combine data between phones',
    shareSub: 'Without a server, each phone keeps its own data. Use a data file to bring everything together.',
    shareStep1: 'Staff: press "Download data file" and send the file to the admin by WhatsApp or email.',
    shareStep2: 'Admin: open each file with "Load a data file". All responses are combined (the same response is never added twice). Then view analytics and copy to Google Sheets.',
    shareStep3: 'After adding a survey or a staff member, the admin sends their own data file (untick "with responses") to staff, so the surveys and logins appear on their phones.',
    includeResponses: 'with responses', downloadData: '⬇ Download data file', loadData: '⬆ Load a data file',
    importDone: 'Added: {r} responses, {s} surveys, {u} staff, {v} villages/clans', importBad: 'This is not a valid data file',
    setupFromFile: '📂 Set up this phone from a data file', setupFromFileHint: 'Open the file the admin sent you, then sign in with your own login.',
    dataFileWarn: 'This file contains staff logins (passwords stored in scrambled form). Share it only within your team.',
    localMode: 'Data is saved on this device. Use the Export section to put it into Google Sheets.',
    firstLogin: 'First time: admin / admin123 (then change the password)',
    e_LOCKED: 'Too many wrong passwords. Try again in 10 minutes.', e_SERVER: 'Server problem. Please try again in a moment.',
    delSurveyTitle: 'Delete survey', delSurveyCount: 'This survey has <b>{n}</b> responses on the server.',
    delSurveyWarn: '⚠️ Deleting a survey also deletes all its responses for good – they cannot be brought back. First check:',
    delSurveyStep1: 'All responses of this survey are copied into your Google Sheet from the Export page.',
    delSurveyStep2: 'In an empty cell of the Google Sheet, type <code>=COUNTUNIQUE(B2:B)</code> – the answer must be exactly <b>{n}</b>.',
    delSurveyStep3: 'If the numbers do not match, <b>do not delete</b> – copy the missing responses first.',
    delSurveyType: 'Does the Sheet match {n}? Type {n} here to confirm', delSurveyBtn: 'Delete for good',
    defaultPwWarn: '⚠️ You are still using the first password (admin123) – anyone could sign in. Click here to change it now.',
    backupTitle: 'Backup and old data', backupSub: 'All data is now kept in one place on the server. Download a backup file now and then, to be safe.',
    downloadBackup: '⬇ Download backup file', restoreBackup: '⬆ Add a data file to the server',
    oldDataFound: 'Old data from before the server was found in this browser: {s} surveys, {r} responses, {u} staff.', oldDataBtn: '☁️ Send this data to the server', oldDataDone: 'Old data sent to the server',
    surveyScope: 'What is this survey about?', badgeFamily: 'Family', badgeVillage: 'Village',
    scopeFamily: '👨‍👩‍👧 Family / clan data', scopeFamilyHint: 'One response per family. Asks: Village *, Family / clan *, Head of family',
    scopeVillage: '🏘️ Village data', scopeVillageHint: 'One response about the whole village (roads, water, school...). Asks: Village *, Name of person giving the information',
    respondent: 'Person giving the information (e.g. Sarpanch)', respondentShort: 'Informant', villageDetails: 'Village details', fillAnotherVillage: 'Fill for another village',
    e_NOT_FOUND: 'Not found', e_EXISTS: 'This username already exists', e_VALIDATION: 'Some information is missing', e_NETWORK: 'No internet connection',
    e_STORAGE: 'Could not save – the device is running out of space. Send your data file to the admin and free up space.',
    surveyClosed: 'This survey is closed', showingFirst: '(first {n} shown – download CSV for all)'
  }
};

const Lang = {
  current: localStorage.getItem('svp_lang') || (window.APP_CONFIG && APP_CONFIG.DEFAULT_LANG) || 'gu',
  set(l) { this.current = l; localStorage.setItem('svp_lang', l); document.documentElement.lang = l; },
  toggle() { this.set(this.current === 'gu' ? 'en' : 'gu'); }
};
document.documentElement.lang = Lang.current;

function t(key, vars) {
  let s = (I18N[Lang.current] && I18N[Lang.current][key]) ?? I18N.en[key] ?? key;
  if (vars) for (const k in vars) s = s.split('{' + k + '}').join(vars[k]);
  return s;
}

/* ---- Bilingual content helpers: data is stored in Gujarati, with optional English (_en) versions ---- */
function L(gu, en) { return Lang.current === 'en' && en ? en : (gu ?? ''); }
function qLabel(q) { return L(q.label, q.label_en); }
function sTitle(s) { return s ? L(s.title, s.title_en) : ''; }
function sDesc(s) { return L(s.description, s.description_en); }
/** stored answer value (always the Gujarati option) -> text in the current language */
function optLabel(q, v) {
  if (q && q.type === 'yesno') return v === 'હા' ? t('yes') : v === 'ના' ? t('no') : v;
  const i = q ? (q.options || []).indexOf(v) : -1;
  return i >= 0 ? L(v, (q.options_en || [])[i]) : v;
}
/** village / clan stored name -> name in the current language */
function placeName(kind, name) {
  const it = ((typeof State !== 'undefined' && State[kind]) || []).find(x => x.name === name);
  return it ? L(it.name, it.name_en) : (name ?? '');
}
/** staff username -> display name */
function personName(username, fallback) {
  const p = ((typeof State !== 'undefined' && State.people) || []).find(x => x.username === username);
  return p ? L(p.name, p.name_en) : (fallback || username || '');
}

/* ---- Survey type: 'family' (village + clan + head of family) or 'village' (village only) ---- */
function isVillageSurvey(s) { return !!s && s.scope === 'village'; }
/** long = form label with an example; short = column header */
function headLabel(s, long) { return isVillageSurvey(s) ? t(long ? 'respondent' : 'respondentShort') : t('familyHead'); }
