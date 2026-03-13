# স্মার্ট পাঠশালা — ফাইল স্ট্রাকচার গাইড

মূল `reference.html` (৯৪৪৫ লাইন) কে ছোট ছোট ফিচার-ভিত্তিক ফাইলে ভাগ করা হয়েছে।
প্রতিটি ফাইল স্বতন্ত্র একটি ফিচার বা লেয়ার রিপ্রেজেন্ট করে।

---

## ফোল্ডার স্ট্রাকচার

```
pathshala/
│
├── index.html              ← মূল এন্ট্রি পয়েন্ট (সব CSS + JS লিঙ্ক করা)
├── body_clean.html         ← শুধু HTML মার্কআপ (body-র ভেতরের অংশ)
├── youtube-player.html     ← YouTube/Video ট্যাবের React অ্যাপ (আলাদা iframe)
│
├── css/
│   ├── theme-colors.css    ← CSS ভেরিয়েবল + থিম ক্লাস
│   ├── mobile.css          ← মোবাইল লেআউট + বটম নেভ
│   └── reader-book.css     ← রিডার + বুক মোড স্টাইল
│
└── js/
    ├── tailwind-config.js  ← Tailwind কাস্টম কনফিগ
    ├── data-init.js        ← ডেটা + ইনিশিয়ালাইজেশন
    ├── navigation-render.js← নেভিগেশন + রেন্ডার ফাংশন
    ├── reader-content.js   ← রিডার ট্যাব + কন্টেন্ট লোডিং
    ├── import-export.js    ← ইম্পোর্ট / এক্সপোর্ট
    ├── statistics-charts.js← স্ট্যাটিস্টিক্স + Chart.js
    ├── theme.js            ← কালার থিম সিস্টেম
    ├── mcq.js              ← MCQ কুইজ জেনারেটর
    ├── mobile-nav.js       ← মোবাইল নেভ + সেটিংস
    ├── api-key-manager.js  ← API কী ম্যানেজমেন্ট
    └── ai-chat.js          ← AI চ্যাট (Gemini + Groq)
```

---

## CSS ফাইলের বিবরণ

### `css/theme-colors.css`
**কী আছে:** CSS কাস্টম প্রপার্টি (ভেরিয়েবল) এবং থিম ক্লাস।
```css
:root { --accent, --accent-light, --accent-dark, --accent-text }
.theme-indigo / .theme-rose / .theme-emerald / .theme-amber / .theme-sky / .theme-purple
.tab-active, .compact-tab-btn.tab-active
.mcq-option.correct / .mcq-option.wrong (light + dark)
```
**কখন ব্যবহার করবেন:** যদি নতুন কালার থিম যোগ করতে চান বা অ্যাকসেন্ট কালার পরিবর্তন করতে চান।

---

### `css/mobile.css`
**কী আছে:** মোবাইল রেসপন্সিভ লেআউট।
```css
@media (max-width: 1023px) — main-container height, compact tab bar, sidebar hide
#mobile-bottom-nav — display logic
.mob-nav-btn, .mob-nav-btn.mob-active
Mobile full-bleed reader layout
AI Chat sidebar transition
.provider-pill.active
General: body, .gradient-text, .card-hover, .fade-in
.accordion-content, .custom-checkbox
.flashcard-container, .flashcard, .flashcard-face
.toolbar-btn, input[type="range"] custom styling
.dragging, .drag-over, .is-hidden-subject
.focus-mode
```
**কখন ব্যবহার করবেন:** মোবাইল UI পরিবর্তন, নতুন অ্যানিমেশন, কাস্টম স্ক্রোলবার।

---

### `css/reader-book.css`
**কী আছে:** রিডার স্ক্রোল মোড এবং দুই-পাতার বুক স্প্রেড।
```css
#reader-scroll-view
#book-mode-wrapper, #book-spread, .book-page
.book-page.left-page / .right-page
.book-page-content-area, .book-page-num
@media (max-width: 640px) — single page mobile
#book-measure-probe
#auto-import-overlay
```
**কখন ব্যবহার করবেন:** বুক মোড ডিজাইন পরিবর্তন করতে।

---

## JS ফাইলের বিবরণ

### `js/tailwind-config.js`
**কী আছে:** Tailwind CDN-এর জন্য কাস্টম কনফিগ।
```js
tailwind.config = { darkMode: 'class', theme: { fontFamily, animation, keyframes } }
```
**নির্ভরতা:** Tailwind CDN লোড হওয়ার পরেই রান হয়।

---

### `js/data-init.js`
**কী আছে:** অ্যাপের মূল ডেটা স্ট্রাকচার এবং ইনিশিয়ালাইজেশন।
**মূল ভেরিয়েবল:**
```js
DEFAULT_DATA_FILES, subjectsData, progressData, statsData
currentClass, currentSubject, currentChapterNode
isEditMode, dragSrcId
```
**মূল ফাংশন:**
```js
init()                    // অ্যাপ শুরু
fetchDefaultData()        // সার্ভার থেকে ডেটা লোড
saveData()               // localStorage-এ সেভ
resetData()              // ডেটা রিসেট
parseAndImportData()     // টেক্সট পার্স করে সাবজেক্ট/চ্যাপ্টার বানানো
normalizeChapters()      // চ্যাপ্টার স্ট্রাকচার নর্মালাইজ
simpleHash(), generateShortId()
```

---

### `js/navigation-render.js`
**কী আছে:** ভিউ নেভিগেশন এবং UI রেন্ডার।
**মূল ফাংশন:**
```js
hideAllViews(), goHome()
selectClass(clsId, clsName)
showSubjects()
renderClassCards()
renderSubjects(), renderSubjectSection()
updateGroup(), toggleOptionalSubjects()
handleSubjectDrop()      // সাবজেক্ট ড্র্যাগ-ড্রপ
openReader(sub)          // রিডার খোলা
renderChapters()
createChapterNode(node, depth)
clickChapter(id)
handleChapDrop()         // চ্যাপ্টার ড্র্যাগ-ড্রপ
expandAllChapters()
```

---

### `js/reader-content.js`
**কী আছে:** রিডারের ৫টি ট্যাবের কন্টেন্ট লোড ও রেন্ডারিং।
**মূল ফাংশন:**
```js
switchTab(tab)           // text|pdf|video|qna|aichat
loadChapterContent()     // চ্যাপ্টার কন্টেন্ট লোড
renderTextContent()      // Markdown রেন্ডার
applyFontSize(val)
applyLineHeight(val)

// বুক মোড
toggleBookMode()
splitContentIntoPages()
renderBookPage()
navigateBookPage()

// PDF ট্যাব
loadPDF(), renderPDFList()

// Q&A ট্যাব
loadQnA(), renderQnA()
renderFlashcards()
flipFlashcard()

// Edit content modal
openEditContentModal()
saveEditedContent()
```

---

### `js/import-export.js`
**কী আছে:** ডেটা ইম্পোর্ট ও এক্সপোর্ট ফিচার।
**মূল ফাংশন:**
```js
openImportModal()
importFromFile(file)
importFromText(text)
exportSubject(subId)
exportAll()
downloadJSON(data, filename)
openEditContentModal(type)  // text|pdf|video|qna
saveEditedContent()
```

---

### `js/statistics-charts.js`
**কী আছে:** পড়ার পরিসংখ্যান এবং Chart.js গ্রাফ।
**মূল ফাংশন:**
```js
renderStatsView()
renderProgressChart()        // সাবজেক্ট-ওয়াইজ প্রোগ্রেস বার
renderMonthlyChart()         // মাসিক পড়ার chart
renderHeatmap()              // ক্যালেন্ডার হিটম্যাপ
updateProgress(chapterId)
calcSubjectProgress(sub)
recordStudySession()
```

---

### `js/theme.js`
**কী আছে:** কালার থিম সুইচার।
**মূল ফাংশন:**
```js
COLOR_THEMES = ['indigo','rose','emerald','amber','sky','purple']
applyColorTheme(theme)
loadSavedTheme()
```

---

### `js/mcq.js`
**কী আছে:** MCQ কুইজ জেনারেটর (AI + ম্যানুয়াল)।
**মূল স্টেট:**
```js
mcqQuestions[], mcqAnswered, mcqScore
_manualInputMode ('json'|'text')
```
**মূল ফাংশন:**
```js
openQnaMCQPanel()
showMCQImportScreen()
generateMCQFromQna(count)    // AI দিয়ে Q&A থেকে MCQ বানানো
importManualMCQ()
renderInlineMCQ(questions)
startInlineMCQTest()
selectInlineMCQ(qi, selectedIdx, correctIdx)
saveQuizToHistory()
openTimedQuiz(quizId)
renderMCQQuestionsWithTimer()
viewMCQAsTestPaper(quizId)
```
**নির্ভরতা:** `AI_PROVIDERS` (ai-chat.js লোড হওয়া লাগবে)

---

### `js/mobile-nav.js`
**কী আছে:** মোবাইল বটম নেভিগেশন + সেটিংস প্যানেল।
**মূল ফাংশন:**
```js
mobNavSubjects()
mobNavStats()
mobNavSettings()
updateMobileNav()
_syncMobNavBars()
mobReaderTabActive(id)
_setMobNavActive(id)

// Settings panel
openSettings()
applyFontSettings()
applyThemeSettings()
applyLayoutSettings()

// TOC (Table of Contents) for mobile
renderMobTOC()
createMobTOCNode()
mobTOCClickChapter()
openChapterFromTOC()
```

---

### `js/api-key-manager.js`
**কী আছে:** একাধিক API কী সংরক্ষণ ও পরিচালনা।
**মূল ফাংশন:**
```js
loadApiKeys(provId)
saveApiKeys(provId, keys)
getAIApiKey()              // active কী রিটার্ন করে
getActiveKeyId(provId)
setActiveKeyId(provId, keyId)
openApiKeyManager()
renderApiKeyManager()
addApiKey()
deleteApiKey(keyId)
switchApiKey(keyId)
editApiKey(keyId)
saveEditedApiKey(keyId)
toggleKeyVisibility(inputId, btn)
fetchGeminiModels()        // Gemini API থেকে মডেল লিস্ট আনা
```

---

### `js/ai-chat.js`
**কী আছে:** সম্পূর্ণ AI চ্যাট ফিচার (Gemini + Groq, multi-agent)।
**মূল স্টেট:**
```js
aiChatHistory[], aiIsTyping
aiProvider ('gemini'|'groq')
aiModel
aiCurrentConvId
_maSelected[]              // multi-agent selected providers
```
**মূল ফাংশন:**
```js
// Provider management
AI_PROVIDERS catalogue     // gemini, groq config + API call functions
selectAIProvider(provId)
populateModelSelector(provId)
setAIModel(val)

// Chat core
initAIChat()
sendAIMessage()            // single provider
sendMAMessage()            // multi-agent parallel
buildAIPayload(userText)
setAIMode(mode)            // 'plain'|'text'|'source'

// Message rendering
addAIMessage(role, text)
addAITypingIndicator()
_renderMessage(role, text, container)
_formatMD(text)            // Markdown ফরম্যাট

// Conversation management
newAIChat()
saveCurrentConversation()
loadConversation(convId)
deleteConversation(convId)
renderConversationsList()

// Source editor
openSourceEditor()
applySourceEdit()
resetSourceToOriginal()

// Sidebar
openAIChatSidebar()
closeAIChatSidebar()
toggleAIChatSidebar()
```

---

### `youtube-player.html` (আলাদা iframe অ্যাপ)
**কী আছে:** YouTube/Google Drive/Local Video প্লেয়ার — React + Babel দিয়ে বানানো।
**ফিচার:**
- YouTube iframe API (playlist সহ)
- Google Drive embed
- Local file (.mp4) সাপোর্ট
- Watch history (localStorage)
- Hover preview player
- Sidebar toggle (grid/list view)
- Video add/remove/rename

**মূল কম্পোনেন্ট:**
```jsx
<App />           // root component
<HoverPlayer />   // hover-এ preview
<SidebarToggle /> // collapsible sidebar
```
**কীভাবে লিঙ্ক:** `index.html`-এ `<iframe src="youtube-player.html">` দিয়ে লোড হয়।

---

## লোড অর্ডার (গুরুত্বপূর্ণ)

```
1. tailwind-config.js    ← Tailwind config আগে দরকার
2. data-init.js          ← সব ডেটা স্ট্রাকচার ডিফাইন হয়
3. navigation-render.js  ← data-init এর ভেরিয়েবল ব্যবহার করে
4. reader-content.js     ← navigation এর পরে
5. import-export.js      ← reader এর পরে
6. statistics-charts.js  ← স্বাধীন, যেকোনো জায়গায় চলে
7. theme.js              ← স্বাধীন
8. mcq.js                ← ai-chat.js এর AI_PROVIDERS দরকার (তাই আগে)
9. mobile-nav.js         ← সব navigation ফাংশন দরকার
10. api-key-manager.js   ← ai-chat.js এর আগে দরকার
11. ai-chat.js           ← সবার শেষে (সব কিছুর উপর নির্ভরশীল)
```

---

## নতুন AI টুলে ফিচার দেওয়ার উদাহরণ

| যদি বলতে চান | তাহলে দিন |
|---|---|
| "MCQ ফিচার কিভাবে কাজ করে?" | `js/mcq.js` |
| "AI চ্যাটের prompt কিভাবে বানানো?" | `js/ai-chat.js` |
| "থিম সিস্টেম কিভাবে কাজ করে?" | `css/theme-colors.css` + `js/theme.js` |
| "রিডারের বুক মোড কিভাবে কাজ করে?" | `css/reader-book.css` + `js/reader-content.js` |
| "API কী ম্যানেজমেন্ট?" | `js/api-key-manager.js` |
| "ভিডিও প্লেয়ার?" | `youtube-player.html` |
| "ডেটা কিভাবে সেভ হয়?" | `js/data-init.js` |
