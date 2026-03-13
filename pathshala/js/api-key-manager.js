    // MULTIPLE API KEYS PER PROVIDER
    // ════════════════════════════════════════════
    // Storage: sp_api_keys_gemini = [{id, label, key}]
    function loadApiKeys(provId) {
        try { return JSON.parse(localStorage.getItem('sp_api_keys_' + provId) || '[]'); } catch(e) { return []; }
    }
    function saveApiKeys(provId, keys) {
        try { localStorage.setItem('sp_api_keys_' + provId, JSON.stringify(keys)); } catch(e) {}
    }
    function getActiveKeyId(provId) { return localStorage.getItem('sp_active_key_' + provId) || ''; }
    function setActiveKeyId(provId, keyId) { localStorage.setItem('sp_active_key_' + provId, keyId); }

    // Override getAIApiKey to use multi-key system
    const _origGetAIApiKey = getAIApiKey;
    function getAIApiKey() {
        const keys = loadApiKeys(aiProvider);
        if (!keys.length) {
            // Fallback to old single-key storage
            return localStorage.getItem(AI_PROVIDERS[aiProvider]?.keyStorage || '') || '';
        }
        const activeId = getActiveKeyId(aiProvider);
        const active = keys.find(k => k.id === activeId) || keys[0];
        return active?.key || '';
    }

    function openApiKeyManager() {
        // Show in the key banner area as a full management UI
        const banner = document.getElementById('ai-api-key-banner');
        if (!banner) return;
        banner.classList.remove('hidden');
        renderApiKeyManager();
    }

    function renderApiKeyManager() {
        const banner = document.getElementById('ai-api-key-banner');
        if (!banner) return;
        const prov = AI_PROVIDERS[aiProvider];
        const keys = loadApiKeys(aiProvider);
        const activeId = getActiveKeyId(aiProvider);
        const isGemini = aiProvider === 'gemini';

        banner.innerHTML = `
            <div class="flex items-center justify-between mb-2">
                <span class="text-xs font-bold text-amber-700 dark:text-amber-300">${prov.emoji} ${prov.name} — API Keys</span>
                <button onclick="document.getElementById('ai-api-key-banner').classList.add('hidden')" class="text-xs text-gray-400 hover:text-gray-600 px-1">✕</button>
            </div>
            ${keys.length ? `<div class="space-y-1.5 mb-2 max-h-32 overflow-y-auto">
                ${keys.map(k => `
                    <div id="key-row-${k.id}">
                        <div class="flex items-center gap-1.5 px-2 py-1.5 rounded-lg ${k.id===activeId ? 'bg-green-50 dark:bg-green-900/20 border border-green-300 dark:border-green-700' : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700'}">
                            <button onclick="switchApiKey('${k.id}')" class="flex-grow text-left min-w-0">
                                <span class="text-xs font-semibold ${k.id===activeId ? 'text-green-700 dark:text-green-300' : 'text-gray-600 dark:text-gray-300'}">${k.label}</span>
                                <span class="text-[10px] text-gray-400 ml-1">${k.key.substring(0,8)}…</span>
                                ${k.id===activeId ? '<span class="text-[10px] text-green-600 ml-1">● সক্রিয়</span>' : ''}
                            </button>
                            <button onclick="editApiKey('${k.id}')" title="এডিট" class="flex-shrink-0 p-1 rounded text-gray-400 hover:text-amber-500 transition"><i data-lucide="pencil" class="h-3 w-3"></i></button>
                            <button onclick="deleteApiKey('${k.id}')" title="মুছুন" class="flex-shrink-0 p-1 rounded text-gray-300 hover:text-red-500 transition"><i data-lucide="x" class="h-3 w-3"></i></button>
                        </div>
                        <!-- Inline edit form (hidden by default) -->
                        <div id="key-edit-${k.id}" class="hidden mt-1 flex gap-1.5 px-1">
                            <input type="text" id="edit-label-${k.id}" value="${k.label}" placeholder="নাম" class="w-20 px-2 py-1 text-xs border border-amber-300 dark:border-amber-600 rounded-lg dark:bg-gray-800 dark:text-white outline-none focus:ring-1 focus:ring-amber-400">
                            <div class="flex-grow relative">
                                <input type="text" id="edit-key-${k.id}" value="${k.key}" placeholder="API Key" class="w-full pr-7 px-2 py-1 text-xs border border-amber-300 dark:border-amber-600 rounded-lg dark:bg-gray-800 dark:text-white outline-none focus:ring-1 focus:ring-amber-400 font-mono">
                                <button type="button" onclick="toggleKeyVisibility('edit-key-${k.id}', this)" class="absolute right-1.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                                    <i data-lucide="eye-off" class="h-3 w-3"></i>
                                </button>
                            </div>
                            <button onclick="saveEditedApiKey('${k.id}')" class="px-2 py-1 bg-amber-600 hover:bg-amber-700 text-white text-xs rounded-lg transition font-semibold flex-shrink-0">সেভ</button>
                            <button onclick="cancelEditApiKey('${k.id}')" class="px-2 py-1 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 text-gray-600 dark:text-gray-300 text-xs rounded-lg transition flex-shrink-0">বাতিল</button>
                        </div>
                    </div>`).join('')}
            </div>` : `<p class="text-xs text-gray-400 mb-2">কোনো key সংরক্ষিত নেই।<br><span class="text-[10px]">💡 ${prov.keyHint}</span></p>`}
            <div class="flex gap-1.5">
                <input type="text" id="api-key-label-input" placeholder="নাম (যেমন: Key 1)" class="w-20 px-2 py-1 text-xs border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-800 dark:text-white outline-none focus:ring-1 focus:ring-amber-400">
                <div class="relative flex-grow">
                    <input type="password" id="api-key-value-input" placeholder="${prov.keyPlaceholder}" class="w-full pr-7 px-2 py-1 text-xs border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-800 dark:text-white outline-none focus:ring-1 focus:ring-amber-400">
                    <button type="button" onclick="toggleKeyVisibility('api-key-value-input', this)" class="absolute right-1.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                        <i data-lucide="eye" class="h-3 w-3"></i>
                    </button>
                </div>
                <button onclick="addApiKey()" class="px-2.5 py-1 bg-amber-600 text-white text-xs rounded-lg hover:bg-amber-700 transition font-semibold flex-shrink-0">যোগ করুন</button>
            </div>
            ${isGemini ? `
            <div class="mt-2 pt-2 border-t border-amber-200 dark:border-amber-700">
                <button id="btn-load-gemini-models" onclick="fetchGeminiModels()" class="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition">
                    <i data-lucide="refresh-cw" class="h-3 w-3"></i> মডেল লোড করুন
                </button>
                <p class="text-[10px] text-gray-400 mt-1 text-center">API Key যোগ করে বাটনে চাপলে সাপোর্টেড মডেলগুলো সিলেক্টরে আসবে</p>
            </div>` : ''}`;
        // Gemini-only: মডেল লোড করুন button
        if (isGemini) {
            const loadBtn = document.getElementById('btn-load-gemini-models');
            if (loadBtn) lucide.createIcons({ nodes: [loadBtn] });
        }
        lucide.createIcons();
    }

    async function fetchGeminiModels() {
        const keys = loadApiKeys('gemini');
        const activeId = getActiveKeyId('gemini');
        const activeKey = keys.find(k => k.id === activeId);
        const inputKey = document.getElementById('api-key-value-input')?.value?.trim();
        const apiKey = activeKey?.key || inputKey;

        if (!apiKey) {
            addAIMessage('assistant', '⚠️ আগে একটি Gemini API Key যোগ করুন।');
            saveAIChatHistory();
            return;
        }

        const btn = document.getElementById('btn-load-gemini-models') || document.getElementById('btn-load-gemini-models-modal');
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<i data-lucide="loader-2" class="h-3 w-3 animate-spin inline-block mr-1"></i> লোড হচ্ছে...';
            lucide.createIcons({ nodes: [btn] });
        }

        try {
            const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.error?.message || 'API Error ' + res.status);
            }
            const data = await res.json();
            const supported = (data.models || []).filter(m =>
                m.supportedGenerationMethods?.includes('generateContent')
            );

            if (!supported.length) {
                addAIMessage('assistant', '⚠️ কোনো উপযুক্ত মডেল পাওয়া যায়নি।');
                saveAIChatHistory();
                return;
            }

            // Update model list
            AI_PROVIDERS.gemini.models = supported.map(m => ({
                id: m.name.replace('models/', ''),
                label: m.displayName || m.name.replace('models/', '')
            }));

            // Save fetched models
            try { localStorage.setItem('sp_gemini_fetched_models', JSON.stringify(AI_PROVIDERS.gemini.models)); } catch(e) {}

            // Repopulate selector
            populateModelSelector('gemini');

            addAIMessage('assistant', `✅ ${supported.length}টি Gemini মডেল লোড হয়েছে! মডেল সিলেক্টর থেকে পছন্দের মডেল বেছে নিন।`);
            saveAIChatHistory();
        } catch(e) {
            addAIMessage('assistant', `❌ মডেল লোড ব্যর্থ: ${e.message}`);
            saveAIChatHistory();
        } finally {
            const doneBtn = document.getElementById('btn-load-gemini-models') || document.getElementById('btn-load-gemini-models-modal');
            if (doneBtn) {
                doneBtn.disabled = false;
                doneBtn.innerHTML = '<i data-lucide="refresh-cw" class="h-3 w-3 inline-block mr-1"></i> মডেল লোড করুন';
                lucide.createIcons({ nodes: [doneBtn] });
            }
        }
    }

    function renderKeyButtons() {
        const container = document.getElementById('ai-key-buttons');
        if (!container) return;
        const keys = loadApiKeys(aiProvider);
        const activeId = getActiveKeyId(aiProvider);
        if (!keys.length) {
            container.innerHTML = '<span class="text-[10px] text-gray-400 whitespace-nowrap">কোনো key নেই 🔑</span>';
            return;
        }
        container.innerHTML = keys.map(k => {
            const isActive = k.id === activeId;
            return `<button onclick="quickSwitchKey('${k.id}')"
                class="flex-shrink-0 px-2 py-1 rounded-lg text-[10px] font-semibold transition-all whitespace-nowrap
                ${isActive
                    ? 'bg-green-500 text-white border border-green-500 shadow-sm'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-gray-700 hover:border-amber-400 hover:text-amber-600'}"
                title="${k.key.substring(0,12)}…">
                ${isActive ? '● ' : ''}${k.label}
            </button>`;
        }).join('');
    }

    function quickSwitchKey(keyId) {
        setActiveKeyId(aiProvider, keyId);
        renderKeyButtons();
        renderApiKeyManager();
    }

    function addApiKey() {
        const label = (document.getElementById('api-key-label-input')?.value || '').trim();
        const key   = (document.getElementById('api-key-value-input')?.value || '').trim();
        if (!key) return;
        const keys = loadApiKeys(aiProvider);
        const newKey = { id: 'key_' + Date.now(), label: label || ('Key ' + (keys.length + 1)), key: key };
        keys.push(newKey);
        saveApiKeys(aiProvider, keys);
        if (keys.length === 1) setActiveKeyId(aiProvider, newKey.id);
        renderApiKeyManager();
        renderKeyButtons();
        addAIMessage('assistant', `✅ ${AI_PROVIDERS[aiProvider].emoji} "${newKey.label}" সংরক্ষিত হয়েছে।`);
        saveAIChatHistory();
    }

    function switchApiKey(keyId) {
        setActiveKeyId(aiProvider, keyId);
        const keys = loadApiKeys(aiProvider);
        const k = keys.find(x => x.id === keyId);
        renderApiKeyManager();
        renderKeyButtons();
        addAIMessage('assistant', `🔄 "${k?.label}" সক্রিয় করা হয়েছে।`);
        saveAIChatHistory();
    }

    function deleteApiKey(keyId) {
        let keys = loadApiKeys(aiProvider).filter(k => k.id !== keyId);
        saveApiKeys(aiProvider, keys);
        if (getActiveKeyId(aiProvider) === keyId && keys.length) {
            setActiveKeyId(aiProvider, keys[0].id);
        }
        renderApiKeyManager();
        renderKeyButtons();
    }

    function toggleKeyVisibility(inputId, btn) {
        const input = document.getElementById(inputId);
        if (!input) return;
        const isHidden = input.type === 'password';
        input.type = isHidden ? 'text' : 'password';
        const icon = btn.querySelector('i');
        if (icon) {
            icon.setAttribute('data-lucide', isHidden ? 'eye-off' : 'eye');
            lucide.createIcons({ nodes: [icon] });
        }
    }

    function editApiKey(keyId) {
        // Hide any other open edit forms first
        document.querySelectorAll('[id^="key-edit-"]').forEach(el => el.classList.add('hidden'));
        const form = document.getElementById('key-edit-' + keyId);
        if (form) {
            form.classList.remove('hidden');
            form.style.display = 'flex';
            document.getElementById('edit-key-' + keyId)?.focus();
        }
    }

    function cancelEditApiKey(keyId) {
        const form = document.getElementById('key-edit-' + keyId);
        if (form) { form.classList.add('hidden'); form.style.display = ''; }
    }

    function saveEditedApiKey(keyId) {
        const newLabel = (document.getElementById('edit-label-' + keyId)?.value || '').trim();
        const newKey   = (document.getElementById('edit-key-' + keyId)?.value || '').trim();
        if (!newKey) return;
        const keys = loadApiKeys(aiProvider);
        const idx = keys.findIndex(k => k.id === keyId);
        if (idx >= 0) {
            keys[idx].label = newLabel || keys[idx].label;
            keys[idx].key   = newKey;
            saveApiKeys(aiProvider, keys);
        }
        renderApiKeyManager();
    }

    </script>
