    // ============================================================
    // AI TUTOR — MULTI-PROVIDER: Gemini + Groq  (v3 — fixed)
    // ============================================================
    let aiChatHistory = [];
    let aiIsTyping    = false;
    let aiProvider    = localStorage.getItem('sp_ai_provider') || 'gemini';
    let aiModel       = '';  // set after provider selected

    // ── Provider + model catalogue ──
    const AI_PROVIDERS = {
        gemini: {
            name: 'Google Gemini', emoji: '🔵',
            keyStorage: 'sp_gemini_key',
            keyPlaceholder: 'AIza...',
            keyHint: 'aistudio.google.com/app/api-keys',
            models: [
                { id: 'gemini-2.5-flash-preview-04-17', label: 'Gemini 2.5 Flash (নতুন)' },
                { id: 'gemini-2.0-flash',         label: 'Gemini 2.0 Flash (দ্রুত)' },
                { id: 'gemini-2.0-flash-lite',     label: 'Gemini 2.0 Flash Lite (সবচেয়ে দ্রুত)' },
                { id: 'gemini-1.5-flash',          label: 'Gemini 1.5 Flash' },
                { id: 'gemini-1.5-pro',            label: 'Gemini 1.5 Pro (স্মার্ট)' },
            ],
            call: async (apiKey, model, messages, system) => {
                const gemMsgs = messages.map(m => ({
                    role: m.role === 'assistant' ? 'model' : 'user',
                    parts: [{ text: m.content }]
                }));
                const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
                const bodyObj = { contents: gemMsgs, generationConfig: { temperature: 0.7 } };
                if (system) bodyObj.system_instruction = { parts: [{ text: system }] };
                const res = await fetch(url, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(bodyObj)
                });
                const data = await res.json();
                if (!res.ok) throw new Error(data.error?.message || 'Gemini Error ' + res.status);
                return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
            }
        },
        groq: {
            name: 'Groq', emoji: '🟠',
            keyStorage: 'sp_groq_key',
            keyPlaceholder: 'gsk_...',
            keyHint: 'console.groq.com/keys',
            models: [
                { id: 'llama-3.3-70b-versatile',  label: 'Llama 3.3 70B (সেরা)' },
                { id: 'llama-3.1-8b-instant',      label: 'Llama 3.1 8B (দ্রুত)' },
                { id: 'gemma2-9b-it',              label: 'Gemma 2 9B' },
                { id: 'mixtral-8x7b-32768',        label: 'Mixtral 8x7B' },
            ],
            call: async (apiKey, model, messages, system) => {
                const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
                    body: JSON.stringify({
                        model: model,
                        messages: system ? [{ role: 'system', content: system }, ...messages] : messages,
                        temperature: 0.7
                    })
                });
                const data = await res.json();
                if (!res.ok) throw new Error(data.error?.message || 'Groq Error ' + res.status);
                return data.choices?.[0]?.message?.content || '';
            }
        }
    };

    // ── Helpers ──

    function getAIChatStoreKey() {
        const chId = currentChapterNode?.id || 'global';
        return `sp_chat_${aiProvider}_${chId}`;
    }

    // ── Persist chat history per chapter ──
    function saveAIChatHistory() {
        try { localStorage.setItem(getAIChatStoreKey(), JSON.stringify(aiChatHistory)); } catch(e) {}
        // NOTE: saveCurrentConversation is called explicitly after full exchange, not here
    }
    function loadAIChatHistory() {
        try {
            const raw = localStorage.getItem(getAIChatStoreKey());
            return raw ? JSON.parse(raw) : [];
        } catch(e) { return []; }
    }

    // ── Model selector ──
    function populateModelSelector(provId) {
        const sel = document.getElementById('ai-model-select');
        if (!sel) return;
        const prov = AI_PROVIDERS[provId];
        // Gemini: যদি আগে fetch করা models থাকে তাহলে সেগুলো ব্যবহার করো
        if (provId === 'gemini') {
            try {
                const saved = localStorage.getItem('sp_gemini_fetched_models');
                if (saved) {
                    const parsed = JSON.parse(saved);
                    if (parsed.length) AI_PROVIDERS.gemini.models = parsed;
                }
            } catch(e) {}
        }
        sel.innerHTML = prov.models.map(m => `<option value="${m.id}">${m.label}</option>`).join('');
        // Restore saved model
        const saved = localStorage.getItem('sp_ai_model_' + provId);
        if (saved) sel.value = saved;
        aiModel = sel.value;
    }

    function setAIModel(val) {
        aiModel = val;
        localStorage.setItem('sp_ai_model_' + aiProvider, val);
    }

    // ── Provider switch ──
    function selectAIProvider(provId) {
        aiProvider = provId;
        localStorage.setItem('sp_ai_provider', provId);
        const prov = AI_PROVIDERS[provId];

        // Pills UI
        document.querySelectorAll('.provider-pill').forEach(b => b.classList.remove('active'));
        document.getElementById('provider-pill-' + provId)?.classList.add('active');

        // Populate model dropdown
        populateModelSelector(provId);

        // Update key hint
        const hintEl = document.getElementById('ai-provider-hint-text');
        if (hintEl) hintEl.textContent = prov.keyHint;

        // Fill existing key if any
        const input = document.getElementById('ai-api-key-input');
        if (input) { input.placeholder = prov.keyPlaceholder; input.value = ''; }

        // If key panel is already open, re-render it for the new provider
        const banner = document.getElementById('ai-api-key-banner');
        if (banner && !banner.classList.contains('hidden')) {
            if (typeof renderApiKeyManager === 'function') renderApiKeyManager();
        }
        renderKeyButtons();
    }

    function toggleAIKeyPanel() {
        openApiKeyModal();
    }

    function openApiKeyModal() {
        _updateModalProviderPills(aiProvider);
        renderApiKeyManagerModal();
        openModal('modal-api-keys');
    }

    function switchModalProvider(provId) {
        selectAIProvider(provId);
        _updateModalProviderPills(provId);
        const prov = AI_PROVIDERS[provId];
        const subtitle = document.getElementById('api-key-modal-subtitle');
        if (subtitle) subtitle.textContent = prov.keyHint;
        renderApiKeyManagerModal();
    }

    function _updateModalProviderPills(provId) {
        document.querySelectorAll('.modal-provider-pill').forEach(b => {
            b.className = 'modal-provider-pill px-2.5 py-1 text-[11px] font-medium rounded-md transition-all text-gray-500 dark:text-gray-400';
        });
        const active = document.getElementById('modal-pill-' + provId);
        if (active) {
            active.className = 'modal-provider-pill px-2.5 py-1 text-[11px] font-medium rounded-md transition-all bg-white dark:bg-gray-700 text-gray-800 dark:text-white shadow-sm';
        }
        const subtitle = document.getElementById('api-key-modal-subtitle');
        if (subtitle) {
            const url = AI_PROVIDERS[provId]?.keyHint || '';
            subtitle.innerHTML = url ? `<a href="https://${url}" target="_blank" class="underline hover:text-amber-500 transition">${url}</a>` : '';
        }
    }

    function closeApiKeyModal(e) {
        // backdrop click closes
        if (!e || e.target === document.getElementById('modal-api-keys')) {
            closeModal('modal-api-keys');
        }
    }

    function renderApiKeyManagerModal() {
        const container = document.getElementById('api-key-modal-body');
        if (!container) return;
        const prov = AI_PROVIDERS[aiProvider];
        const keys = loadApiKeys(aiProvider);
        const activeId = getActiveKeyId(aiProvider);
        const isGemini = aiProvider === 'gemini';

        container.innerHTML = `
            ${keys.length ? `<div class="space-y-2 mb-4">
                ${keys.map(k => `
                    <div id="modal-key-row-${k.id}">
                        <div class="flex items-center gap-2 px-3 py-2.5 rounded-xl ${k.id===activeId ? 'bg-green-50 dark:bg-green-900/20 border border-green-300 dark:border-green-700' : 'bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700'}">
                            <button onclick="switchApiKeyModal('${k.id}')" class="flex-grow text-left min-w-0">
                                <span class="text-sm font-semibold ${k.id===activeId ? 'text-green-700 dark:text-green-300' : 'text-gray-700 dark:text-gray-200'}">${k.label}</span>
                                <p class="text-[10px] text-gray-400 font-mono mt-0.5 break-all">${k.key}</p>
                            </button>
                            <button onclick="editApiKeyModal('${k.id}')" title="এডিট" class="flex-shrink-0 p-1.5 rounded-lg text-gray-400 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20 transition"><i data-lucide="pencil" class="h-3.5 w-3.5"></i></button>
                            <button onclick="deleteApiKeyModal('${k.id}')" title="মুছুন" class="flex-shrink-0 p-1.5 rounded-lg text-gray-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition"><i data-lucide="trash-2" class="h-3.5 w-3.5"></i></button>
                        </div>
                        <div id="modal-key-edit-${k.id}" class="hidden mt-1.5 flex gap-1.5 px-1">
                            <input type="text" id="modal-edit-label-${k.id}" value="${k.label}" placeholder="নাম" class="w-20 px-2 py-1.5 text-xs border border-amber-300 dark:border-amber-600 rounded-lg dark:bg-gray-800 dark:text-white outline-none focus:ring-1 focus:ring-amber-400">
                            <div class="flex-grow relative">
                                <input type="text" id="modal-edit-key-${k.id}" value="${k.key}" placeholder="API Key" class="w-full pr-7 px-2 py-1.5 text-xs border border-amber-300 dark:border-amber-600 rounded-lg dark:bg-gray-800 dark:text-white outline-none focus:ring-1 focus:ring-amber-400 font-mono">
                                <button type="button" onclick="toggleKeyVisibility('modal-edit-key-${k.id}', this)" class="absolute right-1.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                                    <i data-lucide="eye-off" class="h-3 w-3"></i>
                                </button>
                            </div>
                            <button onclick="saveEditedApiKeyModal('${k.id}')" class="px-2.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs rounded-lg transition font-semibold flex-shrink-0">সেভ</button>
                            <button onclick="cancelEditApiKeyModal('${k.id}')" class="px-2.5 py-1.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-xs rounded-lg transition flex-shrink-0">বাতিল</button>
                        </div>
                    </div>`).join('')}
            </div>` : `<div class="text-center py-4"><p class="text-sm text-gray-400 mb-2">কোনো key সংরক্ষিত নেই।</p><a href="https://${prov.keyHint}" target="_blank" class="text-xs text-blue-500 hover:text-blue-600 underline">${prov.keyHint}</a></div>`}

            <!-- Add new key -->
            <div class="border-t border-gray-100 dark:border-gray-800 pt-3">
                <p class="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-2">নতুন Key যোগ করুন</p>
                <div class="flex gap-1.5 mb-1.5">
                    <input type="text" id="modal-api-key-label" placeholder="নাম (Key 1)" class="w-24 px-3 py-2 text-xs border border-gray-300 dark:border-gray-600 rounded-xl dark:bg-gray-800 dark:text-white outline-none focus:ring-2 focus:ring-amber-400">
                    <div class="relative flex-grow">
                        <input type="password" id="modal-api-key-value" placeholder="${prov.keyPlaceholder}" class="w-full pr-8 px-3 py-2 text-xs border border-gray-300 dark:border-gray-600 rounded-xl dark:bg-gray-800 dark:text-white outline-none focus:ring-2 focus:ring-amber-400 font-mono">
                        <button type="button" onclick="toggleKeyVisibility('modal-api-key-value', this)" class="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                            <i data-lucide="eye" class="h-3.5 w-3.5"></i>
                        </button>
                    </div>
                    <button onclick="addApiKeyModal()" class="px-3 py-2 bg-amber-600 text-white text-xs rounded-xl hover:bg-amber-700 transition font-semibold flex-shrink-0">যোগ করুন</button>
                </div>
            </div>

            ${isGemini ? `
            <div class="mt-3 pt-3 border-t border-gray-100 dark:border-gray-800">
                <button id="btn-load-gemini-models-modal" onclick="fetchGeminiModels()" class="w-full flex items-center justify-center gap-2 px-3 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl transition">
                    <i data-lucide="refresh-cw" class="h-3.5 w-3.5"></i> মডেল লোড করুন
                </button>
                <p class="text-[10px] text-gray-400 mt-1.5 text-center">Active key দিয়ে supported মডেলগুলো সিলেক্টরে আনবে</p>
            </div>` : ''}`;

        lucide.createIcons();
    }

    function switchApiKeyModal(keyId) {
        setActiveKeyId(aiProvider, keyId);
        const keys = loadApiKeys(aiProvider);
        const k = keys.find(x => x.id === keyId);
        renderApiKeyManagerModal();
        renderKeyButtons();
        addAIMessage('assistant', `🔄 "${k?.label}" সক্রিয় করা হয়েছে।`);
        saveAIChatHistory();
    }

    function addApiKeyModal() {
        const label = (document.getElementById('modal-api-key-label')?.value || '').trim();
        const key   = (document.getElementById('modal-api-key-value')?.value || '').trim();
        if (!key) return;
        const keys = loadApiKeys(aiProvider);
        const newKey = { id: 'key_' + Date.now(), label: label || ('Key ' + (keys.length + 1)), key };
        keys.push(newKey);
        saveApiKeys(aiProvider, keys);
        if (keys.length === 1) setActiveKeyId(aiProvider, newKey.id);
        renderApiKeyManagerModal();
        renderKeyButtons();
        addAIMessage('assistant', `✅ ${AI_PROVIDERS[aiProvider].emoji} "${newKey.label}" সংরক্ষিত হয়েছে।`);
        saveAIChatHistory();
    }

    function deleteApiKeyModal(keyId) {
        let keys = loadApiKeys(aiProvider).filter(k => k.id !== keyId);
        saveApiKeys(aiProvider, keys);
        if (getActiveKeyId(aiProvider) === keyId && keys.length) setActiveKeyId(aiProvider, keys[0].id);
        renderApiKeyManagerModal();
        renderKeyButtons();
    }

    function editApiKeyModal(keyId) {
        document.querySelectorAll('[id^="modal-key-edit-"]').forEach(el => { el.classList.add('hidden'); el.style.display = ''; });
        const form = document.getElementById('modal-key-edit-' + keyId);
        if (form) { form.classList.remove('hidden'); form.style.display = 'flex'; document.getElementById('modal-edit-key-' + keyId)?.focus(); }
    }

    function cancelEditApiKeyModal(keyId) {
        const form = document.getElementById('modal-key-edit-' + keyId);
        if (form) { form.classList.add('hidden'); form.style.display = ''; }
    }

    function saveEditedApiKeyModal(keyId) {
        const newLabel = (document.getElementById('modal-edit-label-' + keyId)?.value || '').trim();
        const newKey   = (document.getElementById('modal-edit-key-'   + keyId)?.value || '').trim();
        if (!newKey) return;
        const keys = loadApiKeys(aiProvider);
        const idx = keys.findIndex(k => k.id === keyId);
        if (idx >= 0) { keys[idx].label = newLabel || keys[idx].label; keys[idx].key = newKey; saveApiKeys(aiProvider, keys); }
        renderApiKeyManagerModal();
        renderKeyButtons();
    }

    function saveAIApiKey() {
        // Delegate to multi-key manager
        if (typeof addApiKey === 'function') { addApiKey(); return; }
        const key = (document.getElementById('ai-api-key-input')?.value || '').trim();
        if (!key) return;
        localStorage.setItem(AI_PROVIDERS[aiProvider].keyStorage, key);
        document.getElementById('ai-api-key-banner')?.classList.add('hidden');
        addAIMessage('assistant', `✅ ${AI_PROVIDERS[aiProvider].emoji} ${AI_PROVIDERS[aiProvider].name} Key সংরক্ষিত! এখন প্রশ্ন করুন।`);
        saveAIChatHistory();
    }

    // ── Init ──
    function initAIChat() {
        aiProvider = localStorage.getItem('sp_ai_provider') || 'gemini';
        aiSendMode = 'plain';

        // Set up provider pills + model dropdown
        selectAIProvider(aiProvider);

        // Show/hide key panel
        const hasKey = !!getAIApiKey();
        document.getElementById('ai-api-key-banner')?.classList.toggle('hidden', hasKey);

        // Chapter context bar
        const ctxEl = document.getElementById('ai-chapter-ctx-title');
        if (ctxEl) {
            ctxEl.textContent = currentChapterNode
                ? (currentSubject ? currentSubject.name + ' › ' : '') + currentChapterNode.title
                : 'কোন অধ্যায় নির্বাচিত নেই';
        }

        const container = document.getElementById('ai-chat-messages');
        const chapterId = currentChapterNode?.id || 'global';
        const allConvs = loadAllConversations();

        // If aiCurrentConvId is set but belongs to a DIFFERENT chapter — reset it
        const currentConv = allConvs.find(c => c.id === aiCurrentConvId);
        const currentBelongsHere = currentConv && (currentConv.chapterId === chapterId);

        if (!currentBelongsHere && aiCurrentConvId) {
            // Chapter changed — clear current session
            aiCurrentConvId = null;
            aiChatHistory = [];
        }

        if (currentBelongsHere) {
            // Already in the right conversation — just re-render if needed
            if (container && container.children.length <= 1) {
                container.innerHTML = '';
                aiChatHistory.forEach(m => {
                if (m._maEx) _renderMAExchange(m._maEx, container);
                else if (m.role !== 'assistant' || !m._maEx) _renderMessage(m.role, m.content, container);
            });
                container.scrollTop = container.scrollHeight;
            }
        } else if (!aiCurrentConvId) {
            // No active conversation — check if there's an existing one for this chapter
            const chapterConvs = allConvs.filter(c => c.chapterId === chapterId).sort((a,b) => (b.updatedAt||0) - (a.updatedAt||0));
            const existingConv = chapterConvs[0] || null;
            if (existingConv) {
                aiCurrentConvId = existingConv.id;
                aiChatHistory = existingConv.messages || [];
                if (container) {
                    container.innerHTML = '';
                    aiChatHistory.forEach(m => {
                if (m._maEx) _renderMAExchange(m._maEx, container);
                else if (m.role !== 'assistant' || !m._maEx) _renderMessage(m.role, m.content, container);
            });
                    container.scrollTop = container.scrollHeight;
                }
            } else {
                // Brand new
                aiCurrentConvId = 'conv_' + Date.now();
                aiChatHistory = [];
                if (container) {
                    container.innerHTML = `
                    <div class="flex gap-2 items-start">
                        <div class="w-7 h-7 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center flex-shrink-0 text-white text-[10px] font-bold shadow">AI</div>
                        <div class="bg-gray-100 dark:bg-gray-800 rounded-2xl rounded-tl-sm px-3 py-2.5 max-w-[88%]">
                            <p class="text-sm text-gray-700 dark:text-gray-200">আমি আপনার AI টিউটর! অধ্যায় নির্বাচন করে যেকোনো প্রশ্ন করুন। 📚</p>
                        </div>
                    </div>`;
                }
            }
        }
        // else: aiCurrentConvId set but for a different chapter — keep it as is (user manually navigated)

        const cb = document.getElementById('content-body');
        if (cb) cb.style.overflowY = 'hidden';
        const el = document.getElementById('tab-content-aichat');
        if (el) { el.classList.remove('hidden'); el.style.display = 'flex'; el.style.flexDirection = 'row'; }

        // Auto-load sidebar conversations and keep it open
        renderConversationsList();
        const sidebar = document.getElementById('ai-chat-sidebar-inline');
        if (sidebar) {
            sidebar.style.display = 'flex';
            sidebar.style.width = '160px';
            sidebar.style.minWidth = '160px';
            _aiSidebarCollapsed = false;
            sidebar.querySelectorAll('.ai-sidebar-label').forEach(el => el.style.display = '');
        }
        _updateSidebarToggleBtnStyle();

        lucide.createIcons();
        updateAIModeUI();
    }

    // ══════════════════════════════════════════════════════
    // AI SEND MODE — ৩টি মোড
    //  'plain'   — শুধু প্রম্পট (history নেই, context নেই)
    //  'text'    — প্রম্পট + source text (history নেই)
    //  'context' — প্রম্পট + source text + শেষ ৮টি history
    // ══════════════════════════════════════════════════════
    let aiSendMode = 'plain';

    function setAIMode(mode) {
        aiSendMode = mode;
        updateAIModeUI();
    }

    function updateAIModeUI() {
        const badge     = document.getElementById('ai-mode-badge');
        const badgeTxt  = document.getElementById('ai-mode-badge-text');
        const hint      = document.getElementById('ai-token-hint');
        const plusBtn   = document.querySelector('#ai-plus-wrapper > button');
        const chLen     = currentChapterNode?.content?.text?.length || 0;
        const chTok     = Math.round(chLen / 3.5);

        if (aiSendMode === 'plain') {
            if (badge) badge.style.display = 'none';
            if (plusBtn) { plusBtn.style.borderColor = ''; plusBtn.style.color = ''; plusBtn.style.background = ''; }
            const editBtn = document.getElementById('ai-source-edit-btn');
            if (editBtn) editBtn.style.display = 'none';
        } else {
            if (badge) badge.style.display = 'flex';
            const editBtn = document.getElementById('ai-source-edit-btn');
            if (aiSendMode === 'source') {
                const srcLen = _customSource !== null ? _customSource.length : (currentChapterNode?.content?.text?.length || 0);
                const srcTok = Math.round(srcLen / 3.5);
                const isCustom = _customSource !== null;
                if (badgeTxt) { badgeTxt.textContent = isCustom ? '📖 With Source ✏️' : '📖 With Source'; badgeTxt.style.cssText = isCustom ? 'background:#fef3c7;color:#d97706;' : 'background:#eef2ff;color:#4f46e5;'; }
                if (hint) { hint.textContent = srcLen ? `${isCustom ? 'কাস্টম সোর্স' : 'অধ্যায়ের লেখা'} (~${srcTok} token)` : '⚠️ লেখা নেই'; hint.style.color = srcLen ? (isCustom ? '#d97706' : '#6366f1') : '#f59e0b'; }
                if (plusBtn) { plusBtn.style.borderColor = '#818cf8'; plusBtn.style.color = '#4f46e5'; plusBtn.style.background = '#eef2ff'; }
                if (editBtn) { editBtn.style.display = 'flex'; lucide.createIcons(); }
            } else {
                if (badgeTxt) { badgeTxt.textContent = '💬 With Context'; badgeTxt.style.cssText = 'background:#f3e8ff;color:#7c3aed;'; }
                if (hint) { hint.textContent = chLen ? `লেখা (~${chTok} token) + history` : 'history আছে (লেখা নেই)'; hint.style.color = '#7c3aed'; }
                if (plusBtn) { plusBtn.style.borderColor = '#a78bfa'; plusBtn.style.color = '#7c3aed'; plusBtn.style.background = '#f3e8ff'; }
                if (editBtn) editBtn.style.display = 'none';
            }
        }
    }

    function toggleAISourceBox() {
        const box = document.getElementById('ai-source-box');
        const btn = document.getElementById('ai-plus-btn');
        if (!box) return;
        const isHidden = box.classList.contains('hidden');
        if (isHidden) {
            box.classList.remove('hidden');
            box.style.display = 'block';
            btn.style.borderColor = '#818cf8';
            btn.style.color = '#4f46e5';
            btn.style.background = '#eef2ff';
            document.getElementById('ai-source-textarea')?.focus();
            updateAISourceHint();
        } else {
            clearAISource();
        }
    }

    function clearAISource() {
        const box = document.getElementById('ai-source-box');
        const btn = document.getElementById('ai-plus-btn');
        const ta = document.getElementById('ai-source-textarea');
        const quickPrompts = document.getElementById('ai-quick-prompts');
        if (box) { box.classList.add('hidden'); box.style.display = ''; }
        if (ta) ta.value = '';
        if (btn) { btn.style.borderColor = ''; btn.style.color = ''; btn.style.background = ''; }
        if (quickPrompts) quickPrompts.style.display = 'none';
    }

    function updateAISourceHint() {
        const ta = document.getElementById('ai-source-textarea');
        const hint = document.getElementById('ai-source-token-hint');
        const quickPrompts = document.getElementById('ai-quick-prompts');
        if (ta && hint) {
            const len = ta.value.length;
            hint.textContent = len > 0 ? `~${Math.round(len / 3.5)} token` : '';
        }
        // Show quick prompts only when source has content
        if (quickPrompts) {
            const hasSource = ta && ta.value.trim().length > 0;
            quickPrompts.style.display = hasSource ? 'flex' : 'none';
        }
    }

    function getAISourceText() {
        const ta = document.getElementById('ai-source-textarea');
        return ta ? ta.value.trim() : '';
    }

    function toggleAIPlusMenu() { toggleAISourceBox(); }

    function setAIModeFromMenu(mode) {
        document.getElementById('ai-plus-menu')?.classList.add('hidden');
        setAIMode(mode);
    }

    // ── Custom source override ──
    let _customSource = null; // null = use chapter text, string = user-edited

    let _sourceEditorContext = 'ai'; // 'ai' or 'mcq'

    function openSourceEditor() {
        _sourceEditorContext = 'ai';
        const original = (currentChapterNode?.content?.text || '').trim();
        const current = _customSource !== null ? _customSource : original;
        _fillSourceEditor(current);
        openModal('modal-source-editor');
    }

    function openQnaMCQSourceEditor() {
        _sourceEditorContext = 'mcq';
        const original = (currentChapterNode?.content?.text || '').trim();
        const current = _qnaMCQCustomSource !== null ? _qnaMCQCustomSource : original;
        _fillSourceEditor(current);
        openModal('modal-source-editor');
    }

    function _fillSourceEditor(text) {
        const ta = document.getElementById('source-editor-textarea');
        if (ta) {
            ta.value = text;
            ta.oninput = () => {
                const hint = document.getElementById('source-editor-token-hint');
                if (hint) hint.textContent = `~${Math.round(ta.value.length / 3.5)} token`;
            };
            ta.oninput();
        }
        lucide.createIcons();
    }

    function closeSourceEditor() {
        closeModal('modal-source-editor');
    }

    function applySourceEdit() {
        const ta = document.getElementById('source-editor-textarea');
        if (!ta) return;
        const val = ta.value.trim();
        if (_sourceEditorContext === 'mcq') {
            _qnaMCQCustomSource = val;
            closeSourceEditor();
            updateQnaMCQSrcHint();
            const editBtn = document.getElementById('qna-mcq-edit-src-btn');
            if (editBtn) editBtn.classList.remove('hidden');
        } else {
            _customSource = val;
            closeSourceEditor();
            updateAIModeUI();
        }
    }

    function resetSourceToOriginal() {
        const original = (currentChapterNode?.content?.text || '').trim();
        const ta = document.getElementById('source-editor-textarea');
        if (ta) { ta.value = original; ta.oninput && ta.oninput(); }
        if (_sourceEditorContext === 'mcq') {
            _qnaMCQCustomSource = null;
            updateQnaMCQSrcHint();
        } else {
            _customSource = null;
            updateAIModeUI();
        }
    }

    function _getSourceBlock() {
        const chText = (_customSource !== null ? _customSource : (currentChapterNode?.content?.text || '')).trim();
        if (!chText) return '';
        const sub   = currentSubject?.name ? currentSubject.name + '\n' : '';
        const title = currentChapterNode?.title ? currentChapterNode.title + '\n' : '';
        return '\n\n--- Source Text ---\n' + sub + title + '\n' + chText.substring(0, 4000);
    }

    function buildAIPayload(userText) {
        const sourceText = getAISourceText();

        // সোর্স না থাকলে — শুধু ইউজারের প্রম্পট
        if (!sourceText) {
            return {
                system: '',
                messages: [{ role: 'user', content: userText }],
                tokenEstimate: Math.round(userText.length / 3.5)
            };
        }

        // সোর্স থাকলে — প্রম্পট + সোর্স
        const msg = userText + '\n\n--- Source Text ---\n' + sourceText.substring(0, 4000);
        return {
            system: 'নিচে দেওয়া Source Text-এর ভিত্তিতে প্রশ্নের উত্তর দাও।',
            messages: [{ role: 'user', content: msg }],
            tokenEstimate: Math.round(msg.length / 3.5)
        };
    }

    function clearAIChat() {
        aiChatHistory = [];
        saveAIChatHistory();
        const container = document.getElementById('ai-chat-messages');
        if (!container) return;
        container.innerHTML = `
            <div class="flex gap-2 items-start">
                <div class="w-7 h-7 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center flex-shrink-0 text-white text-[10px] font-bold shadow">AI</div>
                <div class="bg-gray-100 dark:bg-gray-800 rounded-2xl rounded-tl-sm px-3 py-2.5 max-w-[88%]">
                    <p class="text-sm text-gray-700 dark:text-gray-200">চ্যাট মুছে ফেলা হয়েছে। 🔄</p>
                </div>
            </div>`;
    }

    function deleteCurrentConversation() {
        if (!aiCurrentConvId) { newAIChat(); return; }
        showWarningModal({
            title: 'এই কনভারসেশন মুছবেন?',
            desc: 'বর্তমান চ্যাটটি স্থায়ীভাবে মুছে যাবে এবং একটি নতুন চ্যাট শুরু হবে।',
            confirmLabel: 'মুছুন',
            onConfirm: () => {
                const convs = loadAllConversations().filter(c => c.id !== aiCurrentConvId);
                saveAllConversations(convs);
                try { localStorage.removeItem(getAIChatStoreKey()); } catch(e) {}
                aiCurrentConvId = null;
                aiChatHistory = [];
                newAIChat();
            }
        });
    }

    function _formatMD(text) {
        if (!text) return '';
        if (typeof marked !== 'undefined') {
            // marked দিয়ে full markdown parse
            return marked.parse(text);
        }
        // Fallback যদি marked না থাকে
        return (text || '')
            .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
            .replace(/^### (.+)$/gm,'<h3 class="text-base font-bold mt-3 mb-1">$1</h3>')
            .replace(/^## (.+)$/gm,'<h2 class="text-lg font-bold mt-3 mb-1">$2</h2>')
            .replace(/^# (.+)$/gm,'<h1 class="text-xl font-bold mt-3 mb-1">$1</h1>')
            .replace(/^---+$/gm,'<hr class="border-gray-300 dark:border-gray-600 my-2">')
            .replace(/\*\*(.*?)\*\*/g,'<strong>$1</strong>')
            .replace(/\*(.*?)\*/g,'<em>$1</em>')
            .replace(/`([^`]+)`/g,'<code class="bg-gray-200 dark:bg-gray-700 px-1 rounded text-xs font-mono">$1</code>')
            .replace(/\n/g,'<br>');
    }

    function _renderMessage(role, text, container) {
        const isUser = role === 'user';
        const div = document.createElement('div');
        div.className = `flex gap-2 items-start group${isUser ? ' flex-row-reverse' : ''}`;
        const actions = `<div class="flex gap-1 mt-1.5 opacity-0 group-hover:opacity-100 transition-opacity ${isUser ? 'justify-end' : ''}">
            <button onclick="_copyNormalMsg(this)" data-msg="${(text||'').replace(/"/g,'&quot;')}"
                class="flex items-center gap-1 px-2 py-0.5 text-[10px] bg-gray-100 dark:bg-gray-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/30 text-gray-400 hover:text-indigo-600 rounded-lg transition">
                <i data-lucide="copy" class="h-3 w-3"></i> কপি
            </button>
            <button onclick="_deleteNormalMsg(this)"
                class="flex items-center gap-1 px-2 py-0.5 text-[10px] bg-gray-100 dark:bg-gray-800 hover:bg-red-100 dark:hover:bg-red-900/30 text-gray-400 hover:text-red-500 rounded-lg transition">
                <i data-lucide="trash-2" class="h-3 w-3"></i> মুছুন
            </button>
        </div>`;
        div.innerHTML = isUser
            ? `<div class="w-7 h-7 rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center flex-shrink-0 text-indigo-600 dark:text-indigo-300 text-[10px] font-bold">আপ</div>
               <div class="min-w-0 max-w-[88%]">
                   <div class="bg-indigo-600 text-white rounded-2xl rounded-tr-sm px-3 py-2.5 text-sm leading-relaxed">${_formatMD(text)}</div>
                   ${actions}
               </div>`
            : `<div class="w-7 h-7 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center flex-shrink-0 text-white text-[10px] font-bold shadow">AI</div>
               <div class="min-w-0 max-w-[88%] flex-1">
                   <div class="bg-gray-100 dark:bg-gray-800 rounded-2xl rounded-tl-sm px-3 py-2.5 text-sm text-gray-700 dark:text-gray-200 leading-relaxed prose prose-sm dark:prose-invert max-w-none prose-p:my-1 prose-headings:mt-2 prose-headings:mb-1 prose-hr:my-2 prose-ul:my-1 prose-ol:my-1 prose-li:my-0">${_formatMD(text)}</div>
                   ${actions}
               </div>`;
        container.appendChild(div);
        container.scrollTop = container.scrollHeight;
        lucide.createIcons({ nodes: [div] });
    }

    function _copyNormalMsg(btn) {
        const text = btn.dataset.msg || '';
        navigator.clipboard.writeText(text).then(() => {
            const orig = btn.innerHTML;
            btn.innerHTML = '<i data-lucide="check" class="h-3 w-3"></i> হয়েছে!';
            lucide.createIcons({ nodes: [btn] });
            setTimeout(() => { btn.innerHTML = orig; lucide.createIcons({ nodes: [btn] }); }, 1500);
        });
    }

    function _deleteNormalMsg(btn) {
        const row = btn.closest('.group');
        const isUser = row?.classList.contains('flex-row-reverse');
        if (isUser) {
            // user message মুছলে পরের AI reply-ও মুছো
            const next = row?.nextElementSibling;
            if (next && !next.classList.contains('flex-row-reverse')) next.remove();
        } else {
            // AI message মুছলে আগের user message-ও মুছো
            const prev = row?.previousElementSibling;
            if (prev?.classList.contains('flex-row-reverse')) prev.remove();
        }
        row?.remove();
        // aiChatHistory sync (index-based — rebuild from DOM নয়, এখানে শুধু remove)
    }

    function addAIMessage(role, text) {
        const container = document.getElementById('ai-chat-messages');
        if (container) _renderMessage(role, text, container);
    }

    function addAITypingIndicator() {
        const container = document.getElementById('ai-chat-messages');
        if (!container) return null;
        const prov = AI_PROVIDERS[aiProvider];
        const div = document.createElement('div');
        div.id = 'ai-typing-indicator';
        div.className = 'flex gap-2 items-start';
        div.innerHTML = `
            <div class="w-7 h-7 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center flex-shrink-0 text-white text-[10px]">${prov?.emoji || 'AI'}</div>
            <div class="bg-gray-100 dark:bg-gray-800 rounded-2xl rounded-tl-sm px-3 py-2.5 flex gap-1 items-center">
                <span class="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style="animation-delay:0ms"></span>
                <span class="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style="animation-delay:150ms"></span>
                <span class="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style="animation-delay:300ms"></span>
                <span class="ml-1.5 text-xs text-gray-400">${prov?.name || 'AI'}…</span>
            </div>`;
        container.appendChild(div);
        container.scrollTop = container.scrollHeight;
        return div;
    }

    async function sendMAMessage(text, input) {
        const container = document.getElementById('ai-chat-messages');
        if (!container) return;

        input.value = ''; input.style.height = '38px';
        aiIsTyping = true;
        const sendBtn = document.getElementById('ai-send-btn');
        if (sendBtn) { sendBtn.innerHTML = '<i data-lucide="loader-2" class="h-4 w-4 animate-spin"></i>'; lucide.createIcons(); }

        // history-তে user message
        aiChatHistory.push({ role: 'user', content: text });
        saveAIChatHistory();

        const payload = buildAIPayload(text);
        const exId = 'ma_' + Date.now();

        // typing indicators
        const typingEls = _maSelected.map((agent, i) =>
            _maAddTypingIndicator(container, agent.label, AI_PROVIDERS[agent.provId]?.emoji || '', i)
        );

        // সবগুলো agent-কে parallel-এ call করো
        const settled = await Promise.allSettled(
            _maSelected.map(agent => {
                const prov = AI_PROVIDERS[agent.provId];
                const model = prov.models[0].id;
                return prov.call(agent.key, model, payload.messages, payload.system);
            })
        );

        typingEls.forEach(el => el.remove());

        const responses = _maSelected.map((agent, i) => ({
            agentLabel: agent.label,
            agentEmoji: AI_PROVIDERS[agent.provId]?.emoji || '',
            provId: agent.provId,
            text: settled[i].status === 'fulfilled' ? settled[i].value : `❌ ${settled[i].reason?.message || 'Error'}`,
            colorIdx: i
        }));

        const ex = { id: exId, prompt: text, responses };

        // history-তে save করো (special format)
        const combinedReply = responses.map(r => `**${r.agentEmoji} ${r.agentLabel}:**\n${r.text}`).join('\n\n---\n\n');
        aiChatHistory.push({ role: 'assistant', content: combinedReply, _maEx: ex });
        saveAIChatHistory();
        saveCurrentConversation();
        renderConversationsList();

        _renderMAExchange(ex, container);

        aiIsTyping = false;
        if (sendBtn) { sendBtn.innerHTML = '<i data-lucide="send" class="h-4 w-4"></i>'; lucide.createIcons(); }
    }

    async function sendAIMessage() {
        if (aiIsTyping) return;
        const input = document.getElementById('ai-chat-input');
        const text = (input?.value || '').trim();
        if (!text) return;

        // Multi-agent mode — ২+ key selected থাকলে
        if (_maSelected.length >= 1) {
            await sendMAMessage(text, input);
            return;
        }

        const apiKey = getAIApiKey();
        if (!apiKey) {
            document.getElementById('ai-api-key-banner')?.classList.remove('hidden');
            selectAIProvider(aiProvider);
            return;
        }

        input.value = ''; input.style.height = 'auto';
        addAIMessage('user', text);
        aiChatHistory.push({ role: 'user', content: text });
        saveAIChatHistory();

        aiIsTyping = true;
        const sendBtn = document.getElementById('ai-send-btn');
        if (sendBtn) { sendBtn.innerHTML = '<i data-lucide="loader-2" class="h-4 w-4 animate-spin"></i>'; lucide.createIcons(); }
        const typingEl = addAITypingIndicator();

        // Build payload based on current mode (plain / text)
        const payload = buildAIPayload(text);

        // Show token estimate
        const hint = document.getElementById('ai-token-hint');
        if (hint) hint.textContent = `~${payload.tokenEstimate} token এই মেসেজে পাঠানো হচ্ছে`;

        try {
            const prov = AI_PROVIDERS[aiProvider];
            const model = aiModel || prov.models[0].id;
            const reply = await prov.call(apiKey, model, payload.messages, payload.system);
            typingEl?.remove();
            aiChatHistory.push({ role: 'assistant', content: reply });
            saveAIChatHistory();
            addAIMessage('assistant', reply);
            saveCurrentConversation();
            renderConversationsList();
        } catch(err) {
            typingEl?.remove();
            const msg = err.message || '';
            const isAuthErr = /401|api.?key|invalid.?key|authentication/i.test(msg);
            if (isAuthErr) {
                addAIMessage('assistant', `❌ API Key সঠিক নয়।\n💡 ${AI_PROVIDERS[aiProvider]?.keyHint}`);
                localStorage.removeItem(AI_PROVIDERS[aiProvider]?.keyStorage);
                document.getElementById('ai-api-key-banner')?.classList.remove('hidden');
            } else {
                addAIMessage('assistant', `❌ সমস্যা: ${msg || 'ইন্টারনেট সংযোগ চেক করুন।'}`);
            }
            saveCurrentConversation();
            renderConversationsList();
        }

        aiIsTyping = false;
        if (sendBtn) { sendBtn.innerHTML = '<i data-lucide="send" class="h-4 w-4"></i>'; lucide.createIcons(); }
    }

    function sendAIQuickPrompt(prompt) {
        const input = document.getElementById('ai-chat-input');
        if (input) { input.value = prompt; input.style.height = 'auto'; input.style.height = input.scrollHeight + 'px'; }
        sendAIMessage();
    }

    // ── Mobile nav show/hide logic ──
    function updateMobileNav() {
        const nav = document.getElementById('mobile-bottom-nav');
        if (!nav) return;
        const isMobile = window.innerWidth < 1024;
        nav.style.display = isMobile ? 'block' : 'none';
        if (isMobile) _syncMobNavBars();
    }

    function _syncMobNavBars() {
        const readerVisible = !document.getElementById('view-reader').classList.contains('hidden');
        const homeBar = document.getElementById('mob-nav-home-bar');
        const readerBar = document.getElementById('mob-nav-reader-bar');
        if (!homeBar || !readerBar) return;
        if (readerVisible) {
            homeBar.classList.add('hidden');
            readerBar.classList.remove('hidden');
            // sync active tab
            const tabMap = {text:'mob-rtab-text',pdf:'mob-rtab-pdf',video:'mob-rtab-video',qna:'mob-rtab-qna',aichat:'mob-rtab-aichat'};
            if (activeTab && tabMap[activeTab]) mobReaderTabActive(tabMap[activeTab]);
        } else {
            homeBar.classList.remove('hidden');
            readerBar.classList.add('hidden');
        }
    }

    function mobReaderTabActive(id) {
        document.querySelectorAll('.mob-rtab').forEach(b => {
            b.style.background = '';
            b.style.color = '';
            b.style.border = '';
            b.style.borderRadius = '';
            b.classList.remove('mob-rtab-on');
        });
        const el = document.getElementById(id);
        if (el) {
            const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#4f46e5';
            el.style.background = accent;
            el.style.color = 'white';
            el.style.border = 'none';
            el.style.borderRadius = '10px';
            el.classList.add('mob-rtab-on');
        }
    }

    window.addEventListener('resize', updateMobileNav);

    function _setMobNavActive(id) {
        // বিষয় লিস্টে active highlight দেখাবে না
        if (id === 'mob-nav-subjects') {
            document.querySelectorAll('.mob-nav-btn').forEach(b => b.classList.remove('mob-active'));
            return;
        }
        document.querySelectorAll('.mob-nav-btn').forEach(b => b.classList.remove('mob-active'));
        const btn = document.getElementById(id);
        if (btn) btn.classList.add('mob-active');
    }

    </script>
