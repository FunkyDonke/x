    // ============================================================
    // AI MCQ QUIZ GENERATOR  (v2 — uses shared AI_PROVIDERS)
    // ============================================================
    let mcqQuestions = [];
    let mcqAnswered  = 0;
    let mcqScore     = 0;

    function openMCQModal() {
        mcqQuestions = []; mcqAnswered = 0; mcqScore = 0;
        const timerBar = document.getElementById('mcq-timer-bar');
        if (timerBar) timerBar.classList.add('hidden');
        const hasKey = !!getAIApiKey();
        const title  = document.getElementById('mcq-modal-title');
        const body   = document.getElementById('mcq-modal-body');
        if (title) title.textContent = currentChapterNode ? 'MCQ: ' + currentChapterNode.title : 'AI MCQ কুইজ';
        const provName = AI_PROVIDERS[aiProvider]?.name || 'AI';
        const provEmoji = AI_PROVIDERS[aiProvider]?.emoji || '';
        body.innerHTML = `
            <div class="flex flex-col items-center justify-center py-10 gap-4">
                <div class="text-center">
                    <p class="font-semibold text-gray-700 dark:text-gray-200 mb-1">কতটি প্রশ্ন চান?</p>
                    <p class="text-xs text-gray-400">${provEmoji} ${provName} দিয়ে অধ্যায় থেকে MCQ তৈরি হবে</p>
                </div>
                <div class="flex gap-2 flex-wrap justify-center">
                    <button onclick="generateMCQ(5)"  class="px-5 py-2.5 bg-green-600  text-white rounded-xl font-bold hover:bg-green-700  transition shadow">৫টি প্রশ্ন</button>
                    <button onclick="generateMCQ(10)" class="px-5 py-2.5 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition shadow">১০টি প্রশ্ন</button>
                    <button onclick="generateMCQ(15)" class="px-5 py-2.5 bg-purple-600 text-white rounded-xl font-bold hover:bg-purple-700 transition shadow">১৫টি প্রশ্ন</button>
                </div>
                ${!hasKey ? `<div class="w-full p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 rounded-xl text-sm text-amber-700 dark:text-amber-300 text-center">⚠️ AI টিউটর ট্যাবে API Key দিন।</div>` : ''}
                ${!currentChapterNode ? `<div class="w-full p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 rounded-xl text-sm text-blue-700 dark:text-blue-300 text-center">ℹ️ প্রথমে একটি অধ্যায় খুলুন।</div>` : ''}
            </div>`;
        lucide.createIcons();
        openModal('modal-mcq');
    }

    async function generateMCQ(count) {
        const apiKey = getAIApiKey();
        if (!apiKey) { openMCQModal(); return; }
        if (!currentChapterNode) { openMCQModal(); return; }

        const body = document.getElementById('mcq-modal-body');
        const provEmoji = AI_PROVIDERS[aiProvider]?.emoji || '';
        body.innerHTML = `<div class="flex flex-col items-center justify-center py-16 gap-4">
            <div class="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
            <p class="text-gray-500 dark:text-gray-400 text-sm">${provEmoji} ${count}টি MCQ তৈরি হচ্ছে…</p>
        </div>`;

        const chapterText = (currentChapterNode.content?.text || '').substring(0, 3000);
        const prompt = `নিচের তথ্য থেকে ঠিক ${count}টি MCQ প্রশ্ন তৈরি করো।
বিষয়বস্তু: ${chapterText || '(সাধারণ জ্ঞান থেকে প্রশ্ন করো)'}

শুধুমাত্র নিচের JSON ফরম্যাটে উত্তর দাও, অন্য কিছু লিখবে না:
{"questions":[{"q":"প্রশ্ন","options":["ক) বিকল্প১","খ) বিকল্প২","গ) বিকল্প৩","ঘ) বিকল্প৪"],"answer":0}]}
answer = সঠিক বিকল্পের index (0-3)`;

        try {
            const prov  = AI_PROVIDERS[aiProvider];
            const model = aiModel || prov.models[0].id;
            let raw = '';

            if (aiProvider === 'gemini') {
                const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
                const res = await fetch(url, {
                    method: 'POST', headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: [{ role: 'user', parts: [{ text: prompt }] }],
                        generationConfig: { maxOutputTokens: 2048, temperature: 0.4,
                            response_mime_type: 'application/json' }
                    })
                });
                const data = await res.json();
                if (!res.ok) throw new Error(data.error?.message || 'Gemini Error ' + res.status);
                raw = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
            } else {
                // Groq
                const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + apiKey },
                    body: JSON.stringify({
                        model: model,
                        messages: [{ role: 'user', content: prompt }],
                        max_tokens: 2048, temperature: 0.4,
                        response_format: { type: 'json_object' }
                    })
                });
                const data = await res.json();
                if (!res.ok) throw new Error(data.error?.message || 'Groq Error ' + res.status);
                raw = data.choices?.[0]?.message?.content || '{}';
            }

            // Clean and parse
            raw = raw.replace(/```json/g,'').replace(/```/g,'').trim();
            // Extract JSON object if wrapped in text
            const jsonMatch = raw.match(/\{[\s\S]*\}/);
            if (jsonMatch) raw = jsonMatch[0];

            const parsed = JSON.parse(raw);
            mcqQuestions = Array.isArray(parsed.questions) ? parsed.questions : [];
            if (!mcqQuestions.length) throw new Error('AI কোনো প্রশ্ন তৈরি করেনি। আবার চেষ্টা করুন।');
            mcqAnswered = 0; mcqScore = 0;
            // Save to history
            saveQuizToHistory(mcqQuestions, currentChapterNode?.title, currentSubject?.name);
            renderMCQQuestions();

        } catch(err) {
            body.innerHTML = `<div class="flex flex-col items-center py-10 gap-3">
                <div class="text-4xl">❌</div>
                <p class="text-sm text-red-500 text-center px-4">${err.message || 'প্রশ্ন তৈরিতে সমস্যা হয়েছে।'}</p>
                <button onclick="openMCQModal()" class="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 transition">আবার চেষ্টা করুন</button>
            </div>`;
            lucide.createIcons();
        }
    }

    function renderMCQQuestions() {
        const body = document.getElementById('mcq-modal-body');
        if (!mcqQuestions.length) {
            body.innerHTML = '<p class="text-center py-8 text-gray-400">কোনো প্রশ্ন তৈরি হয়নি।</p>';
            return;
        }
        const total = mcqQuestions.length;
        // ── Start screen ──
        body.innerHTML = `
            <div class="flex flex-col items-center justify-center py-10 px-6 gap-4 text-center">
                <div class="text-5xl">🧠</div>
                <h3 class="text-lg font-bold text-gray-800 dark:text-white">${total}টি MCQ প্রশ্ন প্রস্তুত!</h3>
                <div class="flex gap-4 text-sm text-gray-500 dark:text-gray-400">
                    <span>📝 ${total}টি প্রশ্ন</span>
                    <span>⏱️ ${total} মিনিট</span>
                </div>
                <p class="text-xs text-gray-400">প্রতিটি প্রশ্নের জন্য ১ মিনিট বরাদ্দ।</p>
                <button onclick="startPopupMCQTest()"
                    class="mt-2 px-8 py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-2xl text-base transition shadow-lg">
                    ▶ শুরু করুন
                </button>
                <button onclick="closeModal('modal-mcq')" class="text-xs text-gray-400 hover:text-red-500 transition">বাতিল করুন</button>
            </div>`;
    }

    let _popupTimer = null;

    function startPopupMCQTest() {
        mcqAnswered = 0; mcqScore = 0;
        const total = mcqQuestions.length;
        let secsLeft = total * 60;
        const body = document.getElementById('mcq-modal-body');
        const timerBar = document.getElementById('mcq-timer-bar');

        // Show timer bar
        if (timerBar) {
            timerBar.classList.remove('hidden');
            timerBar.innerHTML = `
                <div class="px-4 py-2 flex items-center justify-between border-b border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900">
                    <span id="popup-mcq-score-badge" class="text-sm font-bold text-indigo-600 dark:text-indigo-400">স্কোর: ০/${total}</span>
                    <div id="popup-timer-pill" class="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
                        <span>⏱️</span>
                        <span id="popup-timer-display" class="text-sm font-bold font-mono text-amber-600 dark:text-amber-400"></span>
                    </div>
                    <button onclick="openMCQModal()" class="text-xs px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded-lg text-gray-500 hover:bg-gray-200 transition">নতুন কুইজ</button>
                </div>`;
        }

        const isWide = window.innerWidth >= 768;
        body.innerHTML = `<div style="${isWide ? 'display:grid;grid-template-columns:1fr 1fr;gap:1rem;' : 'display:flex;flex-direction:column;gap:1rem;'}" class="p-3" id="mcq-questions-list"></div>`;
        const list = document.getElementById('mcq-questions-list');
        mcqQuestions.forEach((q, qi) => {
            const {options: sOpts, answer: sAns} = shuffleOptions(q);
            // Store shuffled answer for grading
            q._shuffledAnswer = sAns;
            const div = document.createElement('div');
            div.className = 'p-4 bg-gray-50 dark:bg-gray-800/60 rounded-xl border border-gray-100 dark:border-gray-700 mb-4';
            div.id = `mcq-q-${qi}`;
            div.innerHTML = `
                <p class="font-semibold text-gray-800 dark:text-gray-100 mb-3 text-sm leading-relaxed">${qi+1}. ${q.q}</p>
                <div class="space-y-2" id="mcq-opts-${qi}">
                    ${sOpts.map((opt, oi) => `
                        <div class="mcq-option px-3 py-2.5 rounded-lg bg-white dark:bg-gray-700 text-sm text-gray-700 dark:text-gray-200 border-2 border-gray-200 dark:border-gray-600 cursor-pointer select-none"
                             onclick="selectMCQOption(${qi}, ${oi})">${opt}</div>`).join('')}
                </div>`;
            list.appendChild(div);
        });

        // Start timer
        if (_popupTimer) clearInterval(_popupTimer);
        const updateTimer = () => {
            const m = Math.floor(secsLeft/60), s = secsLeft % 60;
            const el = document.getElementById('popup-timer-display');
            const pill = document.getElementById('popup-timer-pill');
            if (el) el.textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
            if (pill) {
                const red = secsLeft <= 30;
                pill.className = `flex items-center gap-1.5 px-3 py-1 rounded-lg border ${red ? 'bg-red-50 dark:bg-red-900/20 border-red-300 dark:border-red-700' : 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800'}`;
                if (el) el.className = `text-sm font-bold font-mono ${red ? 'text-red-600 dark:text-red-400' : 'text-amber-600 dark:text-amber-400'}`;
            }
        };
        updateTimer();
        _popupTimer = setInterval(() => {
            secsLeft--;
            updateTimer();
            if (secsLeft <= 0) {
                clearInterval(_popupTimer);
                _popupTimer = null;
                popupTimeUp();
            }
        }, 1000);

        lucide.createIcons();
    }

    function stopPopupTimer() {
        if (_popupTimer) { clearInterval(_popupTimer); _popupTimer = null; }
    }

    function popupTimeUp() {
        mcqQuestions.forEach((q, qi) => {
            const optsEl = document.getElementById(`mcq-opts-${qi}`);
            if (optsEl && !optsEl.dataset.answered) {
                optsEl.dataset.answered = 'timeout';
                optsEl.querySelectorAll('.mcq-option').forEach((el, i) => {
                    el.style.pointerEvents = 'none';
                    if (i === q.answer) { el.classList.add('correct'); }
                });
            }
        });
        const list = document.getElementById('mcq-questions-list');
        if (list) {
            const total = mcqQuestions.length;
            const pct = Math.round((mcqScore/total)*100);
            const res = document.createElement('div');
            res.className = 'mt-4 p-4 bg-gradient-to-br from-red-50 to-orange-50 dark:from-red-900/30 dark:to-orange-900/30 rounded-2xl text-center border border-red-200 dark:border-red-800';
            res.innerHTML = `<div class="text-3xl mb-1">⏰</div>
                <div class="text-lg font-black text-red-600 dark:text-red-400">সময় শেষ!</div>
                <div class="text-2xl font-black text-indigo-700 dark:text-indigo-300 mt-1">${mcqScore}<span class="text-sm font-normal">/${total}</span></div>
                <div class="text-xs text-gray-500 mt-1">${pct}% সঠিক</div>
                <button onclick="openMCQModal()" class="mt-3 px-4 py-2 bg-indigo-600 text-white text-sm rounded-xl font-bold hover:bg-indigo-700 transition">নতুন কুইজ</button>`;
            list.insertBefore(res, list.firstChild);
            res.scrollIntoView({ behavior:'smooth', block:'nearest' });
        }
    }

    function selectMCQOption(qi, selectedIdx) {
        const q = mcqQuestions[qi];
        if (!q) return;
        const correctIdx = (q._shuffledAnswer !== undefined) ? q._shuffledAnswer : q.answer;
        const optsEl = document.getElementById(`mcq-opts-${qi}`);
        if (!optsEl || optsEl.dataset.answered) return;
        optsEl.dataset.answered = '1';

        optsEl.querySelectorAll('.mcq-option').forEach((el, i) => {
            el.style.pointerEvents = 'none';
            if (i === correctIdx)    { el.classList.add('correct'); }
            else if (i === selectedIdx) { el.classList.add('wrong'); }
        });

        if (selectedIdx === correctIdx) mcqScore++;
        mcqAnswered++;

        const badge = document.getElementById('mcq-score-badge');
        if (badge) badge.textContent = `স্কোর: ${mcqScore}/${mcqQuestions.length}`;

        if (mcqAnswered >= mcqQuestions.length) {
            setTimeout(() => {
                const percent = Math.round((mcqScore / mcqQuestions.length) * 100);
                const emoji = percent >= 80 ? '🎉' : percent >= 60 ? '👍' : '📚';
                const list = document.getElementById('mcq-questions-list');
                if (list) {
                    const result = document.createElement('div');
                    result.className = 'my-4 p-5 bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-900/30 dark:to-purple-900/30 rounded-2xl text-center border border-indigo-100 dark:border-indigo-800';
                    result.innerHTML = `<div class="text-5xl mb-2">${emoji}</div>
                        <div class="text-3xl font-black text-indigo-700 dark:text-indigo-300">${mcqScore}<span class="text-lg font-normal">/${mcqQuestions.length}</span></div>
                        <div class="text-sm text-gray-500 mt-1">${percent}% সঠিক</div>
                        <button onclick="openMCQModal()" class="mt-4 px-6 py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition shadow">আবার খেলুন</button>`;
                    list.insertBefore(result, list.firstChild);
                    result.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }
            }, 300);
        }
    }

