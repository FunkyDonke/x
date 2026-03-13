    // ============================================================
    // MOBILE NAV — active state + nav functions
    // ============================================================
    function mobNavSubjects() {
        _setMobNavActive('mob-nav-subjects');
        if (currentClass) showSubjects();
        else { hideAllViews(); document.getElementById('view-classes').classList.remove('hidden'); }
    }
    function mobNavStats() {
        openStatsModal();
        // modal/popup বন্ধ হলে closeModal-এ clear হবে, এখানে highlight করব না
    }
    function mobNavTools() {
        const readerVisible = !document.getElementById('view-reader').classList.contains('hidden');
        const btn = document.getElementById('mob-reader-tools-btn') || document.getElementById('mob-nav-tools-btn');
        const r = btn ? btn.getBoundingClientRect() : null;
        const bottomPos = (r && r.width > 0) ? (window.innerHeight - r.top + 8) + 'px' : '90px';

        if (readerVisible) {
            const p = document.getElementById('tools-menu-panel');
            if (!p) return;
            if (p.style.display === 'block') { closeToolsMenu(); return; }
            p.style.bottom = bottomPos; p.style.top = 'auto';
            p.style.right = '12px'; p.style.left = 'auto';
            p.style.display = 'block'; _toolsMenuOpen = true;
        } else {
            const p = document.getElementById('tools-menu-panel-subjects');
            if (!p) return;
            if (p.style.display === 'block') { closeToolsMenuSubjects(); return; }
            p.style.bottom = bottomPos; p.style.top = 'auto';
            p.style.right = '12px'; p.style.left = 'auto';
            p.style.display = 'block'; _toolsMenuSubjectsOpen = true;
            lucide.createIcons();
        }
    }

    // ════════════════════════════════════════════
    // সূচিপত্র POPUP — full sidebar clone
    // ════════════════════════════════════════════
    function openMobTOC() {
        if (!currentSubject) {
            // Subjects page — সব বিষয়ের সূচিপত্র দেখাও
            renderSubjectsTOC();
            openModal('modal-subjects-toc');
            return;
        }
        renderMobTOC();
        openModal('modal-mob-toc');
    }

    function renderSubjectsTOC() {
        const body = document.getElementById('subjects-toc-body');
        const subtitle = document.getElementById('subjects-toc-subtitle');
        if (!body || !currentClass) return;

        const subjects = subjectsData[currentClass.id] || [];
        if (subtitle) subtitle.textContent = `${currentClass.name} · ${subjects.length}টি বিষয়`;

        body.innerHTML = subjects.length ? subjects.map(sub => {
            const chapters = sub.chapters || [];
            const total = _countLeafChapters(chapters);
            return `
            <div class="rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
                <button onclick="toggleSubjectsTOCAccordion('stoc-${sub.id}')"
                    class="w-full flex items-center justify-between px-3 py-2.5 bg-gray-50 dark:bg-gray-800 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-all text-left gap-2">
                    <div class="flex items-center gap-2.5 min-w-0">
                        <div class="w-7 h-7 rounded-lg bg-indigo-100 dark:bg-indigo-900/40 flex items-center justify-center flex-shrink-0">
                            <i data-lucide="book" class="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400"></i>
                        </div>
                        <span class="text-sm font-semibold text-gray-800 dark:text-white truncate">${sub.name}</span>
                    </div>
                    <div class="flex items-center gap-1.5 flex-shrink-0">
                        <span class="text-[10px] text-gray-400">${total}টি</span>
                        <i data-lucide="chevron-down" class="h-3.5 w-3.5 text-gray-400 transition-transform stoc-chevron-${sub.id}"></i>
                    </div>
                </button>
                <div id="stoc-${sub.id}" class="hidden px-2 py-1.5 space-y-0.5 bg-white dark:bg-gray-900">
                    ${_renderSubjectsTOCChapters(sub, chapters, 0)}
                </div>
            </div>`;
        }).join('') : '<p class="text-center text-sm text-gray-400 py-8">কোনো বিষয় নেই।</p>';

        lucide.createIcons();
    }

    function _countLeafChapters(chapters) {
        let count = 0;
        (chapters || []).forEach(ch => {
            if (!ch.children || ch.children.length === 0) count++;
            else count += _countLeafChapters(ch.children);
        });
        return count;
    }

    function _renderSubjectsTOCChapters(sub, chapters, depth) {
        return (chapters || []).map(ch => {
            const hasChildren = ch.children && ch.children.length > 0;
            const indent = depth * 12;
            if (hasChildren) {
                return `
                <div>
                    <div class="flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-gray-500 dark:text-gray-400 text-xs font-semibold" style="padding-left:${8 + indent}px">
                        <i data-lucide="folder" class="h-3 w-3 flex-shrink-0"></i>
                        <span class="truncate">${ch.title}</span>
                    </div>
                    ${_renderSubjectsTOCChapters(sub, ch.children, depth + 1)}
                </div>`;
            }
            return `
            <button onclick="openChapterFromSubjectsTOC('${sub.id}','${ch.id}')"
                class="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-900/20 text-left transition group" style="padding-left:${8 + indent}px">
                <i data-lucide="file-text" class="h-3 w-3 text-gray-300 dark:text-gray-600 group-hover:text-indigo-500 flex-shrink-0"></i>
                <span class="text-xs text-gray-700 dark:text-gray-300 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 truncate">${ch.title}</span>
            </button>`;
        }).join('');
    }

    function toggleSubjectsTOCAccordion(id) {
        const panel = document.getElementById(id);
        if (!panel) return;
        const subId = id.replace('stoc-', '');
        const chevron = document.querySelector(`.stoc-chevron-${subId}`);
        const isOpen = !panel.classList.contains('hidden');
        panel.classList.toggle('hidden', isOpen);
        if (chevron) chevron.style.transform = isOpen ? '' : 'rotate(180deg)';
    }

    function openChapterFromSubjectsTOC(subjectId, chapterId) {
        closeModal('modal-subjects-toc');
        const sub = subjectsData[currentClass?.id]?.find(s => s.id === subjectId);
        if (!sub) return;
        // chapter pre-select করো যাতে openReader সেটাই load করে
        currentChapterNode = _findChapterById(sub.chapters, chapterId);
        // openReader দিয়ে পুরো subject load করো — এটা view-reader দেখাবে
        openReader(sub);
    }

    // ══════════════════════════════════════════
    // SPLIT MODE — Gemini vs Groq পাশাপাশি
    // ══════════════════════════════════════════


    // ══════════════════════════════════════════════════════════
    // MULTI-AGENT SYSTEM
    // ══════════════════════════════════════════════════════════

    // selected keys: [{provId, keyId, label, key}]
    // localStorage থেকে restore
    let _maSelected = (() => {
        try { return JSON.parse(localStorage.getItem('sp_ma_selected') || '[]'); } catch(e) { return []; }
    })();
    let _maDropdownOpen = false;

    // BG colors for agents (cycling)
    const _MA_COLORS = [
        { bg: 'bg-blue-50 dark:bg-blue-900/20',   border: 'border-blue-200 dark:border-blue-800',   tag: 'bg-blue-500',   text: 'text-blue-700 dark:text-blue-300'   },
        { bg: 'bg-orange-50 dark:bg-orange-900/20', border: 'border-orange-200 dark:border-orange-800', tag: 'bg-orange-500', text: 'text-orange-700 dark:text-orange-300' },
        { bg: 'bg-green-50 dark:bg-green-900/20',  border: 'border-green-200 dark:border-green-800',  tag: 'bg-green-500',  text: 'text-green-700 dark:text-green-300'  },
        { bg: 'bg-purple-50 dark:bg-purple-900/20', border: 'border-purple-200 dark:border-purple-800', tag: 'bg-purple-500', text: 'text-purple-700 dark:text-purple-300' },
        { bg: 'bg-rose-50 dark:bg-rose-900/20',    border: 'border-rose-200 dark:border-rose-800',    tag: 'bg-rose-500',   text: 'text-rose-700 dark:text-rose-300'    },
        { bg: 'bg-teal-50 dark:bg-teal-900/20',    border: 'border-teal-200 dark:border-teal-800',    tag: 'bg-teal-500',   text: 'text-teal-700 dark:text-teal-300'    },
    ];

    function _saveMASelected() {
        try { localStorage.setItem('sp_ma_selected', JSON.stringify(_maSelected)); } catch(e) {}
    }

    function toggleMADropdown() {
        _maDropdownOpen = !_maDropdownOpen;
        const panel = document.getElementById('ma-dropdown');
        if (!panel) return;
        if (_maDropdownOpen) {
            _renderMAKeyList();
            panel.classList.remove('hidden');
        } else {
            panel.classList.add('hidden');
        }
    }

    function _renderMAKeyList() {
        const list = document.getElementById('ma-key-list');
        if (!list) return;
        const allKeys = [];
        ['gemini', 'groq'].forEach(provId => {
            const prov = AI_PROVIDERS[provId];
            const keys = loadApiKeys(provId);
            keys.forEach(k => allKeys.push({ provId, keyId: k.id, label: k.label, key: k.key, provName: prov.name, emoji: prov.emoji }));
        });

        // selected keys re-sync (key data হয়তো বদলেছে)
        _maSelected = _maSelected.filter(s =>
            allKeys.some(k => k.provId === s.provId && k.keyId === s.keyId)
        ).map(s => {
            const fresh = allKeys.find(k => k.provId === s.provId && k.keyId === s.keyId);
            return fresh ? { provId: fresh.provId, keyId: fresh.keyId, label: fresh.label, key: fresh.key } : s;
        });

        if (!allKeys.length) {
            list.innerHTML = '<p class="text-xs text-gray-400 text-center py-4">কোনো API Key নেই।<br>🔑 বাটনে যোগ করুন।</p>';
            return;
        }
        list.innerHTML = allKeys.map((k, i) => {
            const isSelected = _maSelected.some(s => s.provId === k.provId && s.keyId === k.keyId);
            return `<div onclick="maToggleKey('${k.provId}','${k.keyId}','${k.label.replace(/'/g,"\\'")}','${k.key.replace(/'/g,"\\'")}')"
                class="flex items-center gap-2.5 px-2.5 py-2 rounded-xl cursor-pointer transition select-none
                    ${isSelected ? 'bg-indigo-50 dark:bg-indigo-900/30 ring-1 ring-indigo-300 dark:ring-indigo-700' : 'hover:bg-gray-50 dark:hover:bg-gray-800'}">
                <span class="text-sm">${k.emoji}</span>
                <div class="flex-1 min-w-0">
                    <div class="text-xs font-semibold ${isSelected ? 'text-indigo-700 dark:text-indigo-300' : 'text-gray-700 dark:text-gray-200'} truncate">${k.label}</div>
                    <div class="text-[10px] text-gray-400">${k.provName}</div>
                </div>
                ${isSelected ? '<svg class="w-3.5 h-3.5 text-indigo-500 flex-shrink-0" viewBox="0 0 12 12" fill="none"><polyline points="2,6 5,9 10,3" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' : ''}
            </div>`;
        }).join('');
        _updateMABadge();
    }

    function maToggleKey(provId, keyId, label, key) {
        const idx = _maSelected.findIndex(s => s.provId === provId && s.keyId === keyId);
        if (idx >= 0) {
            _maSelected.splice(idx, 1);
        } else {
            _maSelected.push({ provId, keyId, label, key });
        }
        _saveMASelected();
        _updateMABadge();
        _renderMAKeyList();
    }

    function maSelectAll() {
        _maSelected = [];
        ['gemini', 'groq'].forEach(provId => {
            loadApiKeys(provId).forEach(k => _maSelected.push({ provId, keyId: k.id, label: k.label, key: k.key }));
        });
        _saveMASelected();
        _updateMABadge();
        _renderMAKeyList();
    }

    function maToggleSelectAll() {
        const allKeys = [];
        ['gemini', 'groq'].forEach(provId => loadApiKeys(provId).forEach(k => allKeys.push({ provId, keyId: k.id })));
        const allSelected = allKeys.length > 0 && allKeys.every(k => _maSelected.some(s => s.provId === k.provId && s.keyId === k.keyId));
        if (allSelected) {
            maDeselectAll();
        } else {
            maSelectAll();
        }
    }

    function maDeselectAll() {
        _maSelected = [];
        _saveMASelected();
        _updateMABadge();
        _renderMAKeyList();
    }

    function _updateMABadge() {
        const badge = document.getElementById('ma-count-badge');
        const btn   = document.getElementById('ma-selector-btn');
        if (!badge) return;
        const n = _maSelected.length;
        if (n > 0) {
            badge.textContent = n;
            badge.classList.remove('hidden');
            btn?.classList.add('border-indigo-400','text-indigo-600','bg-indigo-50','dark:bg-indigo-900/20');
        } else {
            badge.classList.add('hidden');
            btn?.classList.remove('border-indigo-400','text-indigo-600','bg-indigo-50','dark:bg-indigo-900/20');
        }
        // toggle button label
        const toggleBtn = document.getElementById('ma-select-all-btn');
        if (toggleBtn) {
            const allKeys = [];
            ['gemini', 'groq'].forEach(provId => loadApiKeys(provId).forEach(k => allKeys.push({ provId, keyId: k.id })));
            const allSelected = allKeys.length > 0 && allKeys.every(k => _maSelected.some(s => s.provId === k.provId && s.keyId === k.keyId));
            toggleBtn.textContent = allSelected ? 'সব বাদ' : 'সব';
            toggleBtn.className = `text-[10px] font-medium transition ${allSelected ? 'text-red-400 hover:text-red-600' : 'text-indigo-500 hover:text-indigo-700'}`;
        }
    }

    // close dropdown on outside click — ma-dropdown নিজে click করলে বন্ধ হবে না
    document.addEventListener('mousedown', e => {
        if (_maDropdownOpen && !e.target.closest('#ma-selector-wrapper') && !e.target.closest('#ma-dropdown')) {
            _maDropdownOpen = false;
            document.getElementById('ma-dropdown')?.classList.add('hidden');
        }
    });

    // ── Multi-agent message rendering ──

    // exchange: {id, prompt, responses:[{agentLabel, agentEmoji, provId, text, colorIdx}]}
    function _renderMAExchange(ex, container) {
        // user prompt
        const userDiv = document.createElement('div');
        userDiv.className = 'flex gap-2 items-start flex-row-reverse group';
        userDiv.dataset.maPrompt = 'true';
        userDiv.innerHTML = `
            <div class="w-7 h-7 rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center flex-shrink-0 text-indigo-600 dark:text-indigo-300 text-[10px] font-bold">আপ</div>
            <div class="min-w-0 max-w-[88%]">
                <div class="bg-indigo-600 text-white rounded-2xl rounded-tr-sm px-3 py-2.5 text-sm leading-relaxed">${_formatMD(ex.prompt)}</div>
                <div class="flex gap-1 mt-1.5 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onclick="_copyNormalMsg(this)" data-msg="${(ex.prompt||'').replace(/"/g,'&quot;')}"
                        class="flex items-center gap-1 px-2 py-0.5 text-[10px] bg-gray-100 dark:bg-gray-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/30 text-gray-400 hover:text-indigo-600 rounded-lg transition">
                        <i data-lucide="copy" class="h-3 w-3"></i> কপি
                    </button>
                </div>
            </div>`;
        container.appendChild(userDiv);

        // responses wrapper
        const respWrapper = document.createElement('div');
        respWrapper.className = 'ma-exchange-block flex gap-2 items-start';
        respWrapper.dataset.exId = ex.id;
        respWrapper.dataset.responses = JSON.stringify(ex.responses);
        respWrapper.dataset.view = 'single'; // 'single' or 'all'
        respWrapper.dataset.activeIdx = '0';

        const aiIcon = `<div class="w-7 h-7 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center flex-shrink-0 text-white text-[10px] font-bold shadow mt-0.5">AI</div>`;

        respWrapper.innerHTML = aiIcon + `<div class="flex-1 min-w-0" id="ma-resp-inner-${ex.id}"></div>`;
        container.appendChild(respWrapper);
        _renderMAResponseInner(ex.id, ex.responses, 'single', 0);
        container.scrollTop = container.scrollHeight;
        lucide.createIcons({ nodes: [userDiv] });
    }

    function _renderMAResponseInner(exId, responses, view, activeIdx) {
        const inner = document.getElementById('ma-resp-inner-' + exId);
        if (!inner) return;
        if (!responses || !responses.length) { inner.innerHTML = ''; return; }
        const n = responses.length;

        if (view === 'all') {
            inner.innerHTML = responses.map((r, i) => {
                return `<div class="mb-2 rounded-2xl bg-gray-100 dark:bg-gray-800 overflow-hidden">
                    <div class="flex items-center gap-1.5 px-3 py-1.5 border-b border-gray-200 dark:border-gray-700">
                        <span class="text-[10px] font-bold text-gray-500 dark:text-gray-400">${r.agentEmoji || ''} ${r.agentLabel}</span>
                        <div class="ml-auto flex gap-1">
                            <button onclick="_maCopyResponse('${exId}',${i})"
                                class="flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] hover:bg-indigo-100 dark:hover:bg-indigo-900/30 text-gray-400 hover:text-indigo-600 rounded-lg transition">
                                <i data-lucide="copy" class="h-2.5 w-2.5"></i> কপি
                            </button>
                            <button onclick="_maDeleteResponse('${exId}',${i})"
                                class="flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] hover:bg-red-100 dark:hover:bg-red-900/30 text-gray-400 hover:text-red-500 rounded-lg transition">
                                <i data-lucide="trash-2" class="h-2.5 w-2.5"></i> মুছুন
                            </button>
                        </div>
                    </div>
                    <div class="px-3 py-2 text-xs text-gray-700 dark:text-gray-200 prose prose-sm dark:prose-invert max-w-none prose-p:my-0.5 prose-headings:mt-1 prose-headings:mb-0.5 leading-relaxed">${_formatMD(r.text)}</div>
                </div>`;
            }).join('') + _maNavBar(exId, n, -1, 'all');
        } else {
            const r = responses[activeIdx];
            inner.innerHTML = `
                <div class="rounded-2xl bg-gray-100 dark:bg-gray-800 overflow-hidden mb-1">
                    <div class="flex items-center gap-1.5 px-3 py-1.5 border-b border-gray-200 dark:border-gray-700">
                        <span class="text-[10px] font-bold text-gray-500 dark:text-gray-400">${r.agentEmoji || ''} ${r.agentLabel}</span>
                        <div class="ml-auto flex gap-1">
                            <button onclick="_maCopyResponse('${exId}',${activeIdx})"
                                class="flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] hover:bg-indigo-100 dark:hover:bg-indigo-900/30 text-gray-400 hover:text-indigo-600 rounded-lg transition">
                                <i data-lucide="copy" class="h-2.5 w-2.5"></i> কপি
                            </button>
                            <button onclick="_maDeleteResponse('${exId}',${activeIdx})"
                                class="flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] hover:bg-red-100 dark:hover:bg-red-900/30 text-gray-400 hover:text-red-500 rounded-lg transition">
                                <i data-lucide="trash-2" class="h-2.5 w-2.5"></i> মুছুন
                            </button>
                        </div>
                    </div>
                    <div class="px-3 py-2 text-xs text-gray-700 dark:text-gray-200 prose prose-sm dark:prose-invert max-w-none prose-p:my-0.5 prose-headings:mt-1 prose-headings:mb-0.5 leading-relaxed">${_formatMD(r.text)}</div>
                </div>
                ${_maNavBar(exId, n, activeIdx, 'single')}`;
        }
        lucide.createIcons({ nodes: [inner] });
    }

    function _maNavBar(exId, n, activeIdx, view) {
        if (n <= 1 && view === 'single') return '';
        const isAll = view === 'all';
        const prevDis = (activeIdx <= 0 || isAll) ? 'opacity-30 pointer-events-none' : '';
        const nextDis = (activeIdx >= n-1 || isAll) ? 'opacity-30 pointer-events-none' : '';
        return `<div class="inline-flex items-center gap-0.5 mt-1 bg-gray-100 dark:bg-gray-800 rounded-lg px-1 py-0.5">
            <button onclick="_maNav('${exId}',-1)" class="w-6 h-6 flex items-center justify-center rounded-md text-gray-400 hover:text-indigo-600 hover:bg-white dark:hover:bg-gray-700 transition ${prevDis}">
                <i data-lucide="chevron-left" class="h-3.5 w-3.5"></i>
            </button>
            <button onclick="_maToggleAllView('${exId}')"
                class="px-2 h-6 flex items-center justify-center rounded-md text-[10px] font-medium transition ${isAll ? 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400' : 'text-gray-500 dark:text-gray-400 hover:text-indigo-600 hover:bg-white dark:hover:bg-gray-700'}">
                ${isAll ? '← একটি' : `সব (${n})`}
            </button>
            <button onclick="_maNav('${exId}',1)" class="w-6 h-6 flex items-center justify-center rounded-md text-gray-400 hover:text-indigo-600 hover:bg-white dark:hover:bg-gray-700 transition ${nextDis}">
                <i data-lucide="chevron-right" class="h-3.5 w-3.5"></i>
            </button>
        </div>`;
    }

    function _maGetBlock(exId) {
        return document.querySelector(`.ma-exchange-block[data-ex-id="${exId}"]`);
    }

    function _maNav(exId, delta) {
        const block = _maGetBlock(exId);
        if (!block) return;
        const responses = JSON.parse(block.dataset.responses || '[]');
        const cur = parseInt(block.dataset.activeIdx || '0');
        const next = Math.max(0, Math.min(responses.length - 1, cur + delta));
        block.dataset.activeIdx = next;
        block.dataset.view = 'single';
        _renderMAResponseInner(exId, responses, 'single', next);
    }

    function _maToggleAllView(exId) {
        const block = _maGetBlock(exId);
        if (!block) return;
        const responses = JSON.parse(block.dataset.responses || '[]');
        const cur = block.dataset.view;
        const newView = cur === 'all' ? 'single' : 'all';
        block.dataset.view = newView;
        const idx = parseInt(block.dataset.activeIdx || '0');
        _renderMAResponseInner(exId, responses, newView, idx);
    }

    function _maDeleteResponse(exId, idx) {
        const block = _maGetBlock(exId);
        if (!block) return;
        const responses = JSON.parse(block.dataset.responses || '[]');
        const agentLabel = responses[idx]?.agentLabel || 'এই response';
        showWarningModal({
            title: 'Response মুছবেন?',
            desc: `"${agentLabel}"-এর response মুছে ফেলা হবে। এটা আর ফিরিয়ে আনা যাবে না।`,
            confirmLabel: 'মুছুন',
            onConfirm: () => {
                const curResponses = JSON.parse(block.dataset.responses || '[]');
                curResponses.splice(idx, 1);
                if (!curResponses.length) {
                    const prev = block.previousElementSibling;
                    if (prev?.dataset.maPrompt) prev.remove();
                    block.remove();
                    return;
                }
                block.dataset.responses = JSON.stringify(curResponses);
                const view = block.dataset.view;
                const activeIdx = Math.min(parseInt(block.dataset.activeIdx || '0'), curResponses.length - 1);
                block.dataset.activeIdx = activeIdx;
                _renderMAResponseInner(exId, curResponses, view, activeIdx);
            }
        });
    }

    function _maCopyResponse(exId, idx) {
        const block = _maGetBlock(exId);
        if (!block) return;
        const responses = JSON.parse(block.dataset.responses || '[]');
        const text = responses[idx]?.text || '';
        navigator.clipboard.writeText(text).then(() => {
            // visual flash
            const inner = document.getElementById('ma-resp-inner-' + exId);
            if (inner) {
                inner.style.opacity = '0.6';
                setTimeout(() => { inner.style.opacity = ''; }, 300);
            }
        });
    }

    function _maAddTypingIndicator(container, label, emoji, colorIdx) {
        const c = _MA_COLORS[colorIdx % _MA_COLORS.length];
        const div = document.createElement('div');
        div.className = `ma-typing flex gap-2 items-start`;
        div.dataset.typingFor = label;
        div.innerHTML = `
            <div class="w-7 h-7 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center flex-shrink-0 text-white text-[10px] font-bold shadow mt-0.5">AI</div>
            <div class="flex-1">
                <div class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-100 dark:bg-gray-800">
                    <span class="text-[10px] font-semibold ${c.text}">${emoji} ${label}</span>
                    <span class="flex gap-0.5 ml-1">
                        <span class="w-1 h-1 bg-gray-400 rounded-full animate-bounce" style="animation-delay:0ms"></span>
                        <span class="w-1 h-1 bg-gray-400 rounded-full animate-bounce" style="animation-delay:120ms"></span>
                        <span class="w-1 h-1 bg-gray-400 rounded-full animate-bounce" style="animation-delay:240ms"></span>
                    </span>
                </div>
            </div>`;
        container.appendChild(div);
        container.scrollTop = container.scrollHeight;
        return div;
    }

    function _findChapterById(chapters, id) {
        for (const ch of (chapters || [])) {
            if (ch.id === id) return ch;
            if (ch.children) {
                const found = _findChapterById(ch.children, id);
                if (found) return found;
            }
        }
        return null;
    }

    function renderMobTOC() {
        const container = document.getElementById('mob-toc-content');
        const empty = document.getElementById('mob-toc-empty');
        const title = document.getElementById('mob-toc-title');
        if (!container) return;

        // Update title
        if (title && currentSubject) title.textContent = currentSubject.name || 'সূচিপত্র';

        // Update edit button style
        const editBtn = document.getElementById('mob-toc-edit-btn');
        if (editBtn) {
            editBtn.classList.toggle('text-indigo-600', isEditMode);
            editBtn.classList.toggle('bg-indigo-50', isEditMode);
            editBtn.classList.toggle('dark:bg-indigo-900/20', isEditMode);
            editBtn.classList.toggle('text-gray-500', !isEditMode);
        }

        container.innerHTML = '';
        if (!currentSubject || !currentSubject.chapters || currentSubject.chapters.length === 0) {
            if (empty) empty.classList.remove('hidden');
            return;
        }
        if (empty) empty.classList.add('hidden');

        // Reuse the exact same createChapterNode from sidebar, but wrap clicks
        // to also close modal when a leaf is selected
        currentSubject.chapters.forEach(node => {
            const el = createMobTOCNode(node, 0);
            container.appendChild(el);
        });
        lucide.createIcons();
    }

    function createMobTOCNode(node, depth) {
        const div = document.createElement('div');
        const hasChildren = node.children && node.children.length > 0;
        const isOpen = openAccordionIds.has(node.id);
        const isSelected = selectedIds.has(node.id);
        const isActive = currentChapterNode && currentChapterNode.id === node.id;
        const padding = 0.5 + (depth * 1.2);
        const isCompleted = currentClass ? isChapterCompleted(currentClass.id, currentSubject.id, node.id) : false;

        let checkbox = isEditMode
            ? `<input type="checkbox" ${isSelected?'checked':''} class="mr-2 accent-indigo-600 h-4 w-4" onclick="toggleSelection('${node.id}'); renderMobTOC(); event.stopPropagation();">`
            : `<input type="checkbox" ${isCompleted?'checked':''} data-mob-chapter-checkbox="${node.id}" class="mr-2 accent-indigo-600 h-4 w-4" onclick="toggleChapterCompletion('${node.id}'); event.stopPropagation();" title="সম্পন্ন">`;

        div.innerHTML = `
        <div data-mob-chapter-row="${node.id}" class="group flex items-center justify-between p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer mb-1 select-none transition-all ${isActive ? 'bg-gray-200 dark:bg-gray-700/80 shadow-md' : ''}"
             style="padding-left:${padding}rem" onclick="mobTOCClickChapter('${node.id}', event)">
            <div class="flex items-center gap-2 overflow-hidden w-full">
                ${checkbox}
                <i id="mob-icon-${node.id}" data-lucide="${hasChildren ? 'chevron-right' : 'circle'}" class="h-4 w-4 ${isActive ? 'text-gray-700 dark:text-gray-200' : 'text-gray-400'} transition-transform ${hasChildren && isOpen ? 'rotate-90' : ''} ${!hasChildren ? 'h-1.5 w-1.5 mt-0.5 ml-1' : ''}"></i>
                <span class="truncate text-sm font-medium ${isActive ? 'font-semibold text-gray-900 dark:text-white' : 'text-gray-700 dark:text-gray-300'}">${node.title}</span>
            </div>
        </div>
        <div id="mob-acc-${node.id}" class="accordion-content ${isOpen ? 'open' : ''}"></div>`;

        if (isEditMode) {
            const row = div.firstElementChild;
            row.draggable = true;
            row.ondragstart = (e) => { dragSrcId = node.id; e.stopPropagation(); e.target.style.opacity = '0.5'; };
            row.ondragend = (e) => { e.target.style.opacity = '1'; removeDragClasses(); };
            row.ondragover = handleChapDragOver;
            row.ondragleave = handleChapDragLeave;
            row.ondrop = (e) => { handleChapDrop(e, node.id); setTimeout(renderMobTOC, 100); };
        }

        const accContainer = div.querySelector('.accordion-content');
        if (node.children) node.children.forEach(c => accContainer.appendChild(createMobTOCNode(c, depth + 1)));
        return div;
    }

    function mobTOCClickChapter(id, e) {
        if (e) e.stopPropagation();
        if (isEditMode && e && e.target && e.target.tagName === 'INPUT') return;
        const node = findNode(currentSubject.chapters, id);
        if (!node) return;

        if (node.children && node.children.length > 0) {
            // Toggle accordion in mob TOC
            const el = document.getElementById(`mob-acc-${id}`);
            const icon = document.getElementById(`mob-icon-${id}`);
            if (openAccordionIds.has(id)) {
                openAccordionIds.delete(id);
                if (el) el.classList.remove('open');
                if (icon) icon.classList.remove('rotate-90');
            } else {
                openAccordionIds.add(id);
                if (el) el.classList.add('open');
                if (icon) icon.classList.add('rotate-90');
            }
            // Also sync sidebar
            const sideEl = document.getElementById(`acc-${id}`);
            const sideIcon = document.getElementById(`icon-${id}`);
            if (sideEl) sideEl.classList.toggle('open', openAccordionIds.has(id));
            if (sideIcon) sideIcon.classList.toggle('rotate-90', openAccordionIds.has(id));

            currentChapterNode = node;
            ensureContentStructure(currentChapterNode);
            document.getElementById('content-empty').classList.add('hidden');
            switchTab(activeTab);
            return;
        }

        // Leaf: select chapter, close modal, load content
        clickChapter(id, null);
        closeModal('modal-mob-toc');
    }

    function openChapterFromTOC(subjectId, chapterId) {
        if (!currentClass) return;
        const subjects = subjectsData[currentClass.id] || [];
        const sub = subjects.find(s => s.id === subjectId);
        if (!sub) return;

        // If different subject, navigate to reader first
        if (!currentSubject || currentSubject.id !== subjectId) {
            currentSubject = sub;
            // Show reader view
            hideAllViews();
            document.getElementById('view-reader').classList.remove('hidden');
            // Render subject chapters in sidebar
            renderChapters();
        }
        currentSubject = sub;

        // Use the existing clickChapter function — it handles all content rendering
        clickChapter(chapterId, null, false);
        lucide.createIcons();
    }

    // ════════════════════════════════════════════
    // AI CHAT MULTI-CONVERSATION SIDEBAR
    // ════════════════════════════════════════════
    let aiCurrentConvId = null;

    function _aiConvKey() { return 'sp_ai_conversations'; }

    function loadAllConversations() {
        try {
            const raw = JSON.parse(localStorage.getItem(_aiConvKey()) || '[]');
            // Filter out any entries missing a valid id
            return raw.filter(c => c && c.id);
        } catch(e) { return []; }
    }
    function saveAllConversations(convs) {
        try { localStorage.setItem(_aiConvKey(), JSON.stringify(convs.filter(c => c && c.id))); } catch(e) {}
    }

    function newAIChat() {
        // Save current conversation if it has messages
        if (aiChatHistory.length > 0) saveCurrentConversation();
        // Create new
        aiCurrentConvId = 'conv_' + Date.now();
        aiChatHistory = [];
        const container = document.getElementById('ai-chat-messages');
        if (container) container.innerHTML = `
            <div class="flex gap-2 items-start">
                <div class="w-7 h-7 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center flex-shrink-0 text-white text-[10px] font-bold shadow">AI</div>
                <div class="bg-gray-100 dark:bg-gray-800 rounded-2xl rounded-tl-sm px-3 py-2.5 max-w-[88%]">
                    <p class="text-sm text-gray-700 dark:text-gray-200">নতুন চ্যাট শুরু হয়েছে! প্রশ্ন করুন। 📚</p>
                </div>
            </div>`;
        renderConversationsList();
    }

    function saveCurrentConversation() {
        if (!aiChatHistory.length || !aiCurrentConvId) return;
        const convs = loadAllConversations();
        const idx = convs.findIndex(c => c.id === aiCurrentConvId);
        const title = aiChatHistory.find(m => m.role === 'user')?.content?.substring(0, 40) || 'নতুন চ্যাট';
        const conv = {
            id: aiCurrentConvId,
            title: title,
            provider: aiProvider,
            chapter: currentChapterNode?.title || '',
            chapterId: currentChapterNode?.id || 'global',
            updatedAt: Date.now(),
            messages: aiChatHistory
        };
        if (idx >= 0) {
            convs[idx] = conv;
        } else {
            convs.unshift(conv);
        }
        saveAllConversations(convs.slice(0, 30));
    }

    function loadConversation(convId) {
        const convs = loadAllConversations();
        const conv = convs.find(c => c.id === convId);
        if (!conv) return;
        // Save current first
        if (aiChatHistory.length > 0 && aiCurrentConvId !== convId) saveCurrentConversation();
        aiCurrentConvId = convId;
        aiChatHistory = conv.messages || [];
        // Re-render messages
        const container = document.getElementById('ai-chat-messages');
        if (container) {
            container.innerHTML = '';
            aiChatHistory.forEach(m => {
                if (m._maEx) _renderMAExchange(m._maEx, container);
                else if (m.role !== 'assistant' || !m._maEx) _renderMessage(m.role, m.content, container);
            });
            container.scrollTop = container.scrollHeight;
        }
        renderConversationsList();
    }

    function showWarningModal({ title, desc, confirmLabel = 'মুছুন', onConfirm }) {
        document.getElementById('modal-warning-title').textContent = title;
        document.getElementById('modal-warning-desc').textContent = desc;
        document.getElementById('modal-warning-confirm-label').textContent = confirmLabel;
        const btn = document.getElementById('modal-warning-confirm-btn');
        btn.onclick = () => { closeWarningModal(); onConfirm(); };
        openModal('modal-warning');
        lucide.createIcons();
    }

    function closeWarningModal() {
        closeModal('modal-warning');
    }

    function deleteConversation(convId) {
        showWarningModal({
            title: 'কনভারসেশন মুছবেন?',
            desc: 'এই চ্যাটটি স্থায়ীভাবে মুছে যাবে। পুনরুদ্ধার করা সম্ভব হবে না।',
            confirmLabel: 'মুছুন',
            onConfirm: () => {
                const convs = loadAllConversations().filter(c => c.id !== convId);
                saveAllConversations(convs);
                if (aiCurrentConvId === convId) { aiCurrentConvId = null; newAIChat(); }
                else renderConversationsList();
            }
        });
    }

    function clearAllConversations() {
        showWarningModal({
            title: 'সব চ্যাট মুছবেন?',
            desc: 'এই টপিকের সমস্ত কনভারসেশন স্থায়ীভাবে মুছে যাবে। এটি পূর্বাবস্থায় ফেরানো যাবে না।',
            confirmLabel: 'সব মুছুন',
            onConfirm: () => {
                saveAllConversations([]);
                aiCurrentConvId = null;
                newAIChat();
            }
        });
    }

    function renderConversationsList() {
        const container = document.getElementById('ai-conversations-list');
        if (!container) return;
        // Auto-clean bad entries and re-save
        const raw = (() => { try { return JSON.parse(localStorage.getItem(_aiConvKey()) || '[]'); } catch(e) { return []; } })();
        const cleaned = raw.filter(c => c && c.id);
        if (cleaned.length !== raw.length) saveAllConversations(cleaned);

        // Only show conversations for the current chapter
        const currentChapterId = currentChapterNode?.id || 'global';
        const convs = cleaned
            .filter(c => (c.chapterId || 'global') === currentChapterId)
            .sort((a,b) => (b.updatedAt||0) - (a.updatedAt||0));

        if (!convs.length) {
            container.innerHTML = '<p class="text-center text-gray-400 text-xs py-8 px-4">এখনো কোনো চ্যাট নেই।<br>নতুন চ্যাট শুরু করুন।</p>';
            return;
        }
        const now = new Date();
        container.innerHTML = convs.map(c => {
            const isActive = c.id === aiCurrentConvId;
            const date = new Date(c.updatedAt);
            const isToday = date.toDateString() === now.toDateString();
            const timeStr = date.toLocaleTimeString('bn-BD', {hour:'2-digit', minute:'2-digit'});
            const dateStr = isToday
                ? timeStr
                : date.toLocaleDateString('bn-BD', {month:'short', day:'numeric'}) + ' ' + timeStr;
            const provColor = c.provider === 'gemini' ? '#4285f4' : '#f97316';
            const activeStyle = isActive
                ? 'background:rgba(79,70,229,0.08); border-left:2px solid #4f46e5;'
                : 'border-left:2px solid transparent;';
            return `
                <div onclick="loadConversation('${c.id}')"
                    class="ai-conv-item group cursor-pointer flex items-center gap-2 px-2 py-1.5 transition-all"
                    style="${activeStyle}"
                    onmouseenter="if(!${isActive})this.style.background=document.documentElement.classList.contains('dark')?'rgba(255,255,255,0.06)':'rgba(0,0,0,0.04)'"
                    onmouseleave="if(!${isActive})this.style.background=''">
                    <span style="width:6px;height:6px;border-radius:50%;background:${provColor};flex-shrink:0;margin-left:2px"></span>
                    <div class="flex-grow min-w-0">
                        <p class="text-xs truncate ${isActive ? 'text-indigo-700 dark:text-indigo-300 font-semibold' : 'text-gray-700 dark:text-gray-300 font-medium'}">${c.title}</p>
                        <p class="text-[10px] text-gray-400 leading-none mt-0.5">${dateStr}</p>
                    </div>
                    <button onclick="event.stopPropagation(); deleteConversation('${c.id}')" title="মুছুন"
                        style="flex-shrink:0;padding:2px;border-radius:4px;border:none;background:transparent;cursor:pointer;opacity:0.3;transition:opacity 0.15s,color 0.15s;color:#9ca3af"
                        onmouseenter="this.style.opacity='1';this.style.color='#ef4444'"
                        onmouseleave="this.style.opacity='0.3';this.style.color='#9ca3af'">
                        <i data-lucide="x" class="h-2.5 w-2.5"></i>
                    </button>
                </div>
                <div class="mx-3" style="height:1px;background:rgba(0,0,0,0.05)"></div>`;
        }).join('');
        lucide.createIcons();
    }

    let _aiSidebarCollapsed = false;

    function openAIChatSidebar() {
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
    }

    function closeAIChatSidebar() {
        // Collapse sidebar width to 0 — chat stays visible
        _aiSidebarCollapsed = true;
        const sidebar = document.getElementById('ai-chat-sidebar-inline');
        if (sidebar) {
            sidebar.style.width = '0px';
            sidebar.style.minWidth = '0px';
            sidebar.querySelectorAll('.ai-sidebar-label').forEach(el => el.style.display = 'none');
        }
        _updateSidebarToggleBtnStyle();
    }

    function toggleAIChatSidebar() {
        if (_aiSidebarCollapsed) {
            openAIChatSidebar();
        } else {
            closeAIChatSidebar();
        }
    }

    function _updateSidebarToggleBtnStyle() {
        const btn = document.getElementById('ai-sidebar-toggle-btn');
        if (!btn) return;
        if (!_aiSidebarCollapsed) {
            btn.classList.add('text-indigo-600', 'border-indigo-400', 'bg-indigo-50');
        } else {
            btn.classList.remove('text-indigo-600', 'border-indigo-400', 'bg-indigo-50');
        }
    }

    // ════════════════════════════════════════════
    // QnA Tab — inline MCQ panel
    // ════════════════════════════════════════════
    let _qnaMCQCustomSource = null;
    let _manualInputMode = 'json';

    function openQnaMCQPanel() {
        // Always reset to import screen before opening
        document.getElementById('mcq-screen-import')?.classList.remove('hidden');
        document.getElementById('mcq-screen-quiz')?.classList.add('hidden');
        document.getElementById('mcq-timer-bar')?.classList.add('hidden');
        const mb = document.getElementById('mcq-modal-body');
        if (mb) mb.innerHTML = '';
        switchMCQModalTab('ai');
        openModal('modal-mcq');
        lucide.createIcons();
    }

    function showMCQImportScreen() {
        const imp = document.getElementById('mcq-screen-import');
        const quiz = document.getElementById('mcq-screen-quiz');
        if (imp) imp.style.display = '';
        if (quiz) quiz.style.display = 'none';
        document.getElementById('mcq-timer-bar')?.classList.add('hidden');
        switchMCQModalTab('ai');
        stopInlineTimer();
        stopPopupTimer();
    }

    function showMCQQuizScreen(title) {
        const imp = document.getElementById('mcq-screen-import');
        const quiz = document.getElementById('mcq-screen-quiz');
        if (imp) imp.style.display = 'none';
        if (quiz) { quiz.style.display = 'flex'; quiz.style.flexDirection = 'column'; }
        if (title && document.getElementById('mcq-modal-title'))
            document.getElementById('mcq-modal-title').textContent = title;
    }

    function switchMCQModalTab(tab) {
        const aiDiv = document.getElementById('mcq-modal-ai');
        const manualDiv = document.getElementById('mcq-modal-manual');
        const btnAI = document.getElementById('mcq-modal-tab-ai');
        const btnManual = document.getElementById('mcq-modal-tab-manual');
        const active = 'flex-1 py-1.5 text-xs font-bold rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white shadow-sm transition';
        const inactive = 'flex-1 py-1.5 text-xs font-medium rounded-lg text-gray-500 dark:text-gray-400 hover:text-gray-700 transition';
        if (tab === 'ai') {
            aiDiv?.classList.remove('hidden');
            manualDiv?.classList.add('hidden');
            if (btnAI) btnAI.className = active;
            if (btnManual) btnManual.className = inactive;
        } else {
            manualDiv?.classList.remove('hidden');
            aiDiv?.classList.add('hidden');
            if (btnManual) btnManual.className = active;
            if (btnAI) btnAI.className = inactive;
        }
    }

    function switchManualInputMode(mode) {
        _manualInputMode = mode;
        const jsonBtn = document.getElementById('manual-mode-json');
        const simpleBtn = document.getElementById('manual-mode-simple');
        const jsonHint = document.getElementById('manual-hint-json');
        const simpleHint = document.getElementById('manual-hint-simple');
        if (mode === 'json') {
            jsonBtn?.classList.replace('bg-gray-200','bg-indigo-600');
            jsonBtn?.classList.replace('dark:bg-gray-700','dark:bg-indigo-600');
            jsonBtn?.classList.replace('text-gray-600','text-white');
            jsonBtn?.classList.replace('dark:text-gray-300','dark:text-white');
            simpleBtn?.classList.replace('bg-indigo-600','bg-gray-200');
            simpleBtn?.classList.add('dark:bg-gray-700','text-gray-600','dark:text-gray-300');
            simpleBtn?.classList.remove('text-white','dark:text-white');
            jsonHint?.classList.remove('hidden');
            simpleHint?.classList.add('hidden');
        } else {
            simpleBtn?.classList.add('bg-indigo-600','text-white');
            simpleBtn?.classList.remove('bg-gray-200','dark:bg-gray-700','text-gray-600','dark:text-gray-300');
            jsonBtn?.classList.remove('bg-indigo-600','text-white');
            jsonBtn?.classList.add('bg-gray-200','dark:bg-gray-700','text-gray-600','dark:text-gray-300');
            simpleHint?.classList.remove('hidden');
            jsonHint?.classList.add('hidden');
        }
    }

    function fillMCQSourceFromChapter() {
        const ta = document.getElementById('qna-mcq-source-textarea');
        if (!ta) return;
        ta.value = (currentChapterNode?.content?.text || '').substring(0, 3000);
        updateMCQSrcToken();
    }

    function updateMCQSrcToken() {
        const ta = document.getElementById('qna-mcq-source-textarea');
        const hint = document.getElementById('qna-mcq-src-token');
        if (ta && hint) hint.textContent = `~${Math.round(ta.value.length/3.5)} token`;
    }

    function importManualMCQ() {
        const ta = document.getElementById('qna-mcq-manual-textarea');
        if (!ta || !ta.value.trim()) { alert('MCQ লিখুন বা পেস্ট করুন।'); return; }
        let qs = [];
        if (_manualInputMode === 'json') {
            try {
                let raw = ta.value.trim().replace(/```json\s*/gi,'').replace(/```/g,'').trim();
                const m = raw.match(/\{[\s\S]*\}/);
                if (m) raw = m[0];
                const parsed = JSON.parse(raw);
                qs = Array.isArray(parsed.questions) ? parsed.questions : [];
            } catch(e) { alert('JSON ফরম্যাট ভুল আছে। আবার চেক করুন।'); return; }
        } else {
            // Simple format parser — flexible
            const answerMap = {'ক':0,'খ':1,'গ':2,'ঘ':3,'a':0,'b':1,'c':2,'d':3};
            const blocks = ta.value.trim().split(/\n\s*\n+/);
            blocks.forEach(block => {
                const lines = block.trim().split('\n').map(l => l.trim()).filter(Boolean);
                if (lines.length < 2) return;

                // Question: first line, remove "প্রশ্ন:" prefix if present
                let qText = lines[0].replace(/^প্রশ্ন\s*[:\-]\s*/i, '').trim();

                let opts = [], answer = 0;

                // Find options line (contains ক) খ) গ) ঘ)  — same line or separate lines)
                const allText = lines.slice(1).join('\n');

                // Try same-line format: split by lookahead of ক) খ) গ) ঘ)
                const optLine = lines.find(l => /[কখগঘ]\s*\)/.test(l) && !/^উত্তর/i.test(l));
                if (optLine) {
                    const parts = optLine.split(/(?=[কখগঘ]\s*\))/).map(s => s.trim()).filter(Boolean);
                    if (parts.length >= 2) {
                        opts = parts;
                    }
                }

                // Fallback: each line is one option
                if (opts.length < 2) {
                    lines.slice(1).forEach(line => {
                        if (/^[কখগঘ]\s*\)/.test(line) && !/^উত্তর/i.test(line)) opts.push(line.trim());
                    });
                }

                // Extract answer
                const ansLine = lines.find(l => /^উত্তর\s*[:\-]/i.test(l));
                if (ansLine) {
                    const ans = ansLine.replace(/^উত্তর\s*[:\-]\s*/i,'').trim();
                    answer = answerMap[ans.charAt(0)] ?? 0;
                }

                if (qText && opts.length >= 2) qs.push({ q: qText, options: opts, answer });
            });
            if (!qs.length) { alert('ফরম্যাট ঠিক নেই। উদাহরণ দেখুন।'); return; }
        }
        if (!qs.length) { alert('কোনো প্রশ্ন পাওয়া যায়নি।'); return; }
        saveQuizToHistory(qs, currentChapterNode?.title, currentSubject?.name, 'manual');
        resultEl.classList.remove('hidden');
        renderInlineMCQ(qs, resultEl);
        renderQnaMCQHistory();
        ta.value = '';
        alert(`✅ ${qs.length}টি MCQ সফলভাবে যোগ হয়েছে!`);
    }

    async function generateMCQFromQna(count) {
        const apiKey = getAIApiKey();
        if (!apiKey) { alert('AI টিউটর ট্যাবে API Key দিন।'); return; }
        const ta = document.getElementById('qna-mcq-source-textarea');
        const srcText = (ta?.value || '').trim();
        if (!srcText) { alert('সোর্স টেক্সট বক্সে কিছু লিখুন বা "অধ্যায় থেকে নিন" বাটন চাপুন।'); return; }

        openModal('modal-mcq');
        const resultEl = document.getElementById('mcq-modal-body');
        resultEl.classList.remove('hidden');
        const provEmoji = AI_PROVIDERS[aiProvider]?.emoji || '';
        resultEl.innerHTML = `<div class="flex flex-col items-center justify-center py-10 gap-3">
            <div class="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
            <p class="text-gray-500 dark:text-gray-400 text-sm">${provEmoji} ${count}টি MCQ তৈরি হচ্ছে…</p>
        </div>`;
        resultEl.scrollIntoView({ behavior:'smooth', block:'nearest' });

        const prompt = `নিচের তথ্য থেকে ঠিক ${count}টি MCQ প্রশ্ন তৈরি করো।
বিষয়বস্তু: ${srcText || '(সাধারণ জ্ঞান থেকে প্রশ্ন করো)'}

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
                        generationConfig: { maxOutputTokens: 4096, temperature: 0.4,
                            response_mime_type: 'application/json' }
                    })
                });
                const data = await res.json();
                if (!res.ok) throw new Error(data.error?.message || 'Gemini Error ' + res.status);
                raw = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
            } else {
                const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + apiKey },
                    body: JSON.stringify({
                        model: model,
                        messages: [{ role: 'user', content: prompt }],
                        max_tokens: 4096, temperature: 0.4,
                        response_format: { type: 'json_object' }
                    })
                });
                const data = await res.json();
                if (!res.ok) throw new Error(data.error?.message || 'Groq Error ' + res.status);
                raw = data.choices?.[0]?.message?.content || '{}';
            }

            raw = raw.replace(/```json/g,'').replace(/```/g,'').trim();
            const jsonMatch = raw.match(/\{[\s\S]*\}/);
            if (jsonMatch) raw = jsonMatch[0];
            const parsed = JSON.parse(raw);
            const qs = Array.isArray(parsed.questions) ? parsed.questions : [];
            if (!qs.length) throw new Error('AI কোনো প্রশ্ন তৈরি করেনি। আবার চেষ্টা করুন।');

            saveQuizToHistory(qs, currentChapterNode?.title, currentSubject?.name);
            renderInlineMCQ(qs, resultEl);
            renderQnaMCQHistory();
        } catch(err) {
            resultEl.innerHTML = `<div class="flex flex-col items-center py-8 gap-3">
                <div class="text-3xl">❌</div>
                <p class="text-sm text-red-500 text-center px-4">${err.message || 'প্রশ্ন তৈরিতে সমস্যা হয়েছে।'}</p>
                <button onclick="closeModal('modal-mcq')" class="px-4 py-2 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 rounded-lg text-sm hover:bg-gray-200 transition">বন্ধ করুন</button>
            </div>`;
            lucide.createIcons();
        }
    }

    function generateMCQFromQnaCustom() {
        const input = document.getElementById('qna-mcq-custom-count');
        const count = parseInt(input?.value);
        if (!count || count < 1 || count > 50) { alert('১ থেকে ৫০ এর মধ্যে সংখ্যা দিন।'); return; }
        generateMCQFromQna(count);
    }

    function renderInlineMCQ(questions, container) {
        _inlineScore = 0;
        _inlineAnswered = 0;
        const total = questions.length;
        const totalSec = total * 60;

        // ── Start screen ──
        container.innerHTML = `
            <div class="flex flex-col items-center justify-center py-10 px-6 gap-4 text-center">
                <div class="text-5xl">🧠</div>
                <h3 class="text-lg font-bold text-gray-800 dark:text-white">${total}টি MCQ প্রশ্ন প্রস্তুত!</h3>
                <div class="flex gap-4 text-sm text-gray-500 dark:text-gray-400">
                    <span>📝 ${total}টি প্রশ্ন</span>
                    <span>⏱️ ${total} মিনিট</span>
                </div>
                <p class="text-xs text-gray-400">প্রতিটি প্রশ্নের জন্য ১ মিনিট বরাদ্দ। টেস্ট শুরু হলে সময় গণনা শুরু হবে।</p>
                <button onclick="startInlineMCQTest(${JSON.stringify(questions).replace(/"/g,'&quot;')})"
                    class="mt-2 px-8 py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-2xl text-base transition shadow-lg">
                    ▶ শুরু করুন
                </button>
                <button onclick="closeModal('modal-mcq')" class="text-xs text-gray-400 hover:text-red-500 transition">বাতিল করুন</button>
            </div>`;
    }

    let _inlineTimer = null;

    // Shuffle options, return {options, answer} with corrected answer index
    function shuffleOptions(q) {
        const prefixes = ['ক)', 'খ)', 'গ)', 'ঘ)'];
        // Strip prefix to get clean text
        const rawOpts = (q.options || []).map(o => o.replace(/^[কখগঘ]\s*\)\s*/, '').trim());
        const correctText = rawOpts[q.answer];
        // Fisher-Yates shuffle on raw text
        for (let i = rawOpts.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [rawOpts[i], rawOpts[j]] = [rawOpts[j], rawOpts[i]];
        }
        // Re-add prefixes
        const shuffled = rawOpts.map((t, i) => `${prefixes[i]} ${t}`);
        return { options: shuffled, answer: rawOpts.indexOf(correctText) };
    }

        function startInlineMCQTest(questions) {
        _inlineScore = 0;
        _inlineAnswered = 0;
        const total = questions.length;
        let secsLeft = total * 60;
        openModal('modal-mcq');
        showMCQQuizScreen(currentChapterNode?.title ? 'MCQ: ' + currentChapterNode.title : 'MCQ কুইজ');
        // Hide input tabs during quiz
        document.getElementById('mcq-modal-tabs')?.classList.add('hidden');
        document.getElementById('mcq-modal-ai')?.classList.add('hidden');
        document.getElementById('mcq-modal-manual')?.classList.add('hidden');
        const resultEl = document.getElementById('mcq-modal-body');

        resultEl.innerHTML = `
            <div class="px-4 pt-3 pb-2 flex items-center justify-between border-b border-gray-100 dark:border-gray-800 sticky top-0 bg-white dark:bg-gray-900 z-10">
                <span class="text-xs font-bold text-green-600 dark:text-green-400">🧠 ${total}টি MCQ</span>
                <div class="flex items-center gap-2">
                    <span id="inline-mcq-score" class="text-xs font-bold text-indigo-600 dark:text-indigo-400">স্কোর: ০/${total}</span>
                    <div id="inline-timer-pill" class="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
                        <span>⏱️</span>
                        <span id="inline-timer-display" class="text-xs font-bold text-amber-600 dark:text-amber-400 font-mono"></span>
                    </div>
                    <button onclick="stopInlineTimer();closeModal('modal-mcq')" class="text-[10px] text-gray-400 hover:text-red-500 px-1.5 py-0.5 rounded hover:bg-red-50 dark:hover:bg-red-900/20 transition">✕ বন্ধ</button>
                </div>
            </div>
            <div class="p-4 space-y-4" id="inline-mcq-list"></div>`;

        const list = resultEl.querySelector('#inline-mcq-list');
        questions.forEach((q, qi) => {
            const {options: sOpts, answer: sAns} = shuffleOptions(q);
            const div = document.createElement('div');
            div.className = 'p-3 bg-gray-50 dark:bg-gray-800/60 rounded-xl border border-gray-100 dark:border-gray-700';
            div.innerHTML = `
                <p class="font-semibold text-gray-800 dark:text-gray-100 mb-2 text-sm leading-relaxed">${qi+1}. ${q.q}</p>
                <div class="space-y-1.5" id="inline-opts-${qi}">
                    ${sOpts.map((opt,oi)=>`
                    <div class="mcq-option px-3 py-2 rounded-lg bg-white dark:bg-gray-700 text-sm text-gray-700 dark:text-gray-200 border-2 border-gray-200 dark:border-gray-600 cursor-pointer select-none"
                         onclick="selectInlineMCQ(${qi},${oi},${sAns},${total})">${opt}</div>`).join('')}
                </div>`;
            list.appendChild(div);
        });

        // Start timer
        if (_inlineTimer) clearInterval(_inlineTimer);
        const updateTimer = () => {
            const m = Math.floor(secsLeft / 60), s = secsLeft % 60;
            const el = document.getElementById('inline-timer-display');
            const pill = document.getElementById('inline-timer-pill');
            if (el) el.textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
            if (pill) {
                const red = secsLeft <= 30;
                pill.className = `flex items-center gap-1 px-2 py-0.5 rounded-lg border ${red ? 'bg-red-50 dark:bg-red-900/20 border-red-300 dark:border-red-700' : 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800'}`;
                if (el) el.className = `text-xs font-bold font-mono ${red ? 'text-red-600 dark:text-red-400' : 'text-amber-600 dark:text-amber-400'}`;
            }
        };
        updateTimer();
        _inlineTimer = setInterval(() => {
            secsLeft--;
            updateTimer();
            if (secsLeft <= 0) {
                clearInterval(_inlineTimer);
                _inlineTimer = null;
                inlineTimeUp(questions, total);
            }
        }, 1000);

        lucide.createIcons();
        resultEl.scrollIntoView({ behavior:'smooth', block:'nearest' });
    }

    function stopInlineTimer() {
        if (_inlineTimer) { clearInterval(_inlineTimer); _inlineTimer = null; }
    }

    function inlineTimeUp(questions, total) {
        // Lock all unanswered
        questions.forEach((q, qi) => {
            const optsEl = document.getElementById(`inline-opts-${qi}`);
            if (optsEl && !optsEl.dataset.answered) {
                optsEl.dataset.answered = 'timeout';
                optsEl.querySelectorAll('.mcq-option').forEach((el, i) => {
                    el.style.pointerEvents = 'none';
                    if (i === q.answer) { el.classList.add('correct'); }
                });
            }
        });
        const list = document.getElementById('inline-mcq-list');
        if (list) {
            const pct = Math.round((_inlineScore/total)*100);
            const res = document.createElement('div');
            res.className = 'mt-4 p-4 bg-gradient-to-br from-red-50 to-orange-50 dark:from-red-900/30 dark:to-orange-900/30 rounded-2xl text-center border border-red-200 dark:border-red-800';
            res.innerHTML = `<div class="text-3xl mb-1">⏰</div>
                <div class="text-lg font-black text-red-600 dark:text-red-400">সময় শেষ!</div>
                <div class="text-2xl font-black text-indigo-700 dark:text-indigo-300 mt-1">${_inlineScore}<span class="text-sm font-normal">/${total}</span></div>
                <div class="text-xs text-gray-500 mt-1">${pct}% সঠিক</div>`;
            list.insertBefore(res, list.firstChild);
            res.scrollIntoView({ behavior:'smooth', block:'nearest' });
        }
    }

    let _inlineScore = 0;
    let _inlineAnswered = 0;

    function selectInlineMCQ(qi, selectedIdx, correctIdx, total) {
        const optsEl = document.getElementById(`inline-opts-${qi}`);
        if (!optsEl || optsEl.dataset.answered) return;
        optsEl.dataset.answered = '1';
        optsEl.querySelectorAll('.mcq-option').forEach((el, i) => {
            el.style.pointerEvents = 'none';
            if (i === correctIdx) { el.classList.add('correct'); }
            else if (i === selectedIdx) { el.classList.add('wrong'); }
        });
        if (selectedIdx === correctIdx) _inlineScore++;
        _inlineAnswered++;
        const scoreBadge = document.getElementById('inline-mcq-score');
        if (scoreBadge) scoreBadge.textContent = `স্কোর: ${_inlineScore}/${total}`;
        if (_inlineAnswered >= total) {
            const pct = Math.round((_inlineScore/total)*100);
            const emoji = pct>=80?'🎉':pct>=60?'👍':'📚';
            const list = document.getElementById('inline-mcq-list');
            if (list) {
                const result = document.createElement('div');
                result.className = 'mt-4 p-4 bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-900/30 dark:to-purple-900/30 rounded-2xl text-center border border-indigo-100 dark:border-indigo-800';
                result.innerHTML = `<div class="text-3xl mb-1">${emoji}</div>
                    <div class="text-2xl font-black text-indigo-700 dark:text-indigo-300">${_inlineScore}<span class="text-base font-normal">/${total}</span></div>
                    <div class="text-xs text-gray-500 mt-1">${pct}% সঠিক</div>`;
                list.appendChild(result);
                result.scrollIntoView({ behavior:'smooth', block:'nearest' });
            }
        }
    }
    function renderQnaMCQHistory() {
        const container = document.getElementById('qna-mcq-history');
        if (!container || !currentChapterNode) return;
        const allQuizzes = loadSavedQuizzes();
        const chQuizzes = allQuizzes.filter(q => q.chapter === currentChapterNode.title);
        if (!chQuizzes.length) { container.innerHTML = ''; return; }

        const grouped = {};
        chQuizzes.forEach(q => {
            const d = new Date(q.createdAt);
            const key = d.toLocaleDateString('bn-BD', {year:'numeric', month:'long', day:'numeric'});
            if (!grouped[key]) grouped[key] = [];
            grouped[key].push(q);
        });

        container.innerHTML = `
            <div class="px-4 pt-4 pb-2">
                <div class="flex items-center gap-2 mb-3">
                    <span class="text-xs font-bold text-green-600 dark:text-green-400 uppercase tracking-wide">🧠 MCQ ইতিহাস</span>
                    <span class="text-[10px] text-gray-400">(${chQuizzes.length}টি সেশন)</span>
                </div>
                ${Object.entries(grouped).map(([date, quizzes]) => `
                    <div class="mb-3">
                        <div class="text-[10px] font-bold text-gray-400 uppercase tracking-wide mb-1.5 flex items-center gap-1.5">
                            <i data-lucide="calendar" class="h-3 w-3"></i> ${date}
                        </div>
                        <div class="space-y-1.5">
                            ${quizzes.map(q => {
                                const time = new Date(q.createdAt).toLocaleTimeString('bn-BD', {hour:'2-digit', minute:'2-digit'});
                                const provEmoji = q.provider === 'gemini' ? '🔵' : q.provider === 'manual' ? '✍️' : '🟠';
                                return `<div class="flex items-center gap-1.5 bg-gray-50 dark:bg-gray-800 rounded-xl px-3 py-2 border border-gray-100 dark:border-gray-700">
                                    <div class="flex items-center gap-2 min-w-0 flex-1">
                                        <span class="text-base">${provEmoji}</span>
                                        <div class="min-w-0 flex-1">
                                            <span class="text-xs font-semibold text-gray-700 dark:text-gray-200 cursor-pointer hover:text-indigo-500 transition"
                                                onclick="renameQuiz('${q.id}', this)"
                                                title="নাম পরিবর্তন করতে ক্লিক করুন">${q.name || q.count + 'টি প্রশ্ন'}</span>
                                            <span class="text-[10px] text-gray-400 ml-1.5">${time}</span>
                                        </div>
                                    </div>
                                    <button onclick="openTimedQuiz('${q.id}')"
                                        class="flex-shrink-0 flex items-center gap-1 px-2 py-1 bg-green-600 hover:bg-green-700 text-white text-[11px] font-semibold rounded-lg transition">
                                        <i data-lucide="play" class="h-3 w-3"></i> টেস্ট
                                    </button>
                                    <button onclick="viewMCQAsTestPaper('${q.id}')"
                                        class="flex-shrink-0 flex items-center gap-1 px-2 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold rounded-lg transition">
                                        <i data-lucide="book-open" class="h-3 w-3"></i> পড়ুন
                                    </button>
                                    <button onclick="exportQuiz('${q.id}')"
                                        class="flex-shrink-0 flex items-center gap-1 px-2 py-1 bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-semibold rounded-lg transition">
                                        <i data-lucide="download" class="h-3 w-3"></i>
                                    </button>
                                    <button onclick="deleteQuiz('${q.id}')"
                                        class="flex-shrink-0 flex items-center gap-1 px-2 py-1 bg-red-500 hover:bg-red-600 text-white text-[11px] font-semibold rounded-lg transition">
                                        <i data-lucide="trash-2" class="h-3 w-3"></i>
                                    </button>
                                </div>`;
                            }).join('')}
                        </div>
                    </div>`).join('')}
            </div>
            <div class="border-b border-gray-100 dark:border-gray-800 mx-4 mb-2"></div>`;
        lucide.createIcons();
    }

    function renameQuiz(quizId, el) {
        const current = el.textContent.trim();
        const input = document.createElement('input');
        input.type = 'text';
        input.value = current;
        input.className = 'text-xs font-semibold bg-transparent border-b border-indigo-400 outline-none text-gray-700 dark:text-gray-200 w-32';
        el.replaceWith(input);
        input.focus();
        input.select();
        const save = () => {
            const newName = input.value.trim();
            if (newName) {
                const quizzes = loadSavedQuizzes();
                const quiz = quizzes.find(q => q.id === quizId);
                if (quiz) {
                    quiz.name = newName;
                    try { localStorage.setItem(_savedQuizzesKey(), JSON.stringify(quizzes)); } catch(e) {}
                }
            }
            renderQnaMCQHistory();
        };
        input.addEventListener('blur', save);
        input.addEventListener('keydown', e => { if (e.key === 'Enter') input.blur(); if (e.key === 'Escape') renderQnaMCQHistory(); });
    }

    function deleteQuiz(quizId) {
        showWarningModal({
            title: 'টেস্ট পেপার মুছবেন?',
            desc: 'এই MCQ সেশনটি স্থায়ীভাবে মুছে যাবে। পুনরুদ্ধার করা সম্ভব হবে না।',
            confirmLabel: 'মুছুন',
            onConfirm: () => {
                const quizzes = loadSavedQuizzes().filter(q => q.id !== quizId);
                try { localStorage.setItem(_savedQuizzesKey(), JSON.stringify(quizzes)); } catch(e) {}
                renderQnaMCQHistory();
                document.getElementById('qna-mcq-testpaper')?.classList.add('hidden');
            }
        });
    }

    function exportQuiz(quizId) {
        const quiz = loadSavedQuizzes().find(q => q.id === quizId);
        if (!quiz) return;
        // Export as simple text format
        const lines = quiz.questions.map((q, i) => {
            const optLine = (q.options || []).join(' ');
            const answerKey = ['ক','খ','গ','ঘ'][q.answer] || 'ক';
            return `প্রশ্ন: ${q.q}\n${optLine}\nউত্তর: ${answerKey}`;
        }).join('\n\n');
        const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `mcq_${quiz.chapter || 'export'}_${quiz.count}q.txt`;
        a.click();
        URL.revokeObjectURL(url);
    }

    // ════════════════════════════════════════════
    // ════════════════════════════════════════════
    // MCQ Test Paper View (List only)
    // ════════════════════════════════════════════
    let _testPaperQuestions = [];
    let _testPaperChapterId = null;
    let _testPaperName = '';

    function viewMCQAsTestPaper(quizId) {
        const quizzes = loadSavedQuizzes();
        const quiz = quizzes.find(q => q.id === quizId);
        if (!quiz) return;
        _testPaperQuestions = quiz.questions || [];
        _testPaperChapterId = currentChapterNode?.id || null;
        _testPaperName = quiz.name || '';
        renderTestPaper();
        const el = document.getElementById('qna-mcq-testpaper');
        if (el) el.scrollIntoView({ behavior:'smooth', block:'start' });
    }

    function renderTestPaper() {
        const container = document.getElementById('qna-mcq-testpaper');
        if (!container) return;
        const qs = _testPaperQuestions;
        const total = qs.length;
        const headerLabel = _testPaperName ? `📋 ${_testPaperName}` : `📋 টেস্ট পেপার · ${total}টি প্রশ্ন`;
        container.classList.remove('hidden');
        container.innerHTML = `
            <div class="sticky top-0 z-10 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-4 py-2.5 flex items-center justify-between">
                <span class="text-xs font-bold text-indigo-600 dark:text-indigo-400">${headerLabel}</span>
                <button onclick="document.getElementById('qna-mcq-testpaper').classList.add('hidden')" class="text-gray-400 hover:text-red-500 transition text-xs">✕</button>
            </div>
            <div style="${window.innerWidth >= 768 ? 'display:grid;grid-template-columns:1fr 1fr;gap:0.75rem;' : 'display:flex;flex-direction:column;gap:1rem;'}" class="p-4">
                ${qs.map((q, qi) => `
                <div class="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
                    <div class="bg-gray-50 dark:bg-gray-800 px-4 py-2.5">
                        <span class="text-xs font-bold text-indigo-500 mr-2">${qi+1}.</span>
                        <span class="text-sm font-semibold text-gray-800 dark:text-gray-100">${q.q}</span>
                    </div>
                    <div class="px-4 py-2 grid grid-cols-2 gap-1.5">
                        ${(q.options||[]).map((opt, oi) => `
                        <div class="px-3 py-1.5 rounded-lg text-xs border ${oi === q.answer ? 'border-green-400 dark:border-green-600 bg-green-50 dark:bg-green-900/20 font-semibold text-green-700 dark:text-green-300' : 'border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800/50 text-gray-700 dark:text-gray-300'}">${opt}</div>`).join('')}
                    </div>
                </div>`).join('')}
            </div>`;
    }
    let _mcqTimer = null;
    let _mcqTimerSecondsLeft = 0;

    function openTimedQuiz(quizId) {
        const quizzes = loadSavedQuizzes();
        const quiz = quizzes.find(q => q.id === quizId);
        if (!quiz) return;

        mcqQuestions = quiz.questions;
        mcqAnswered  = 0;
        mcqScore     = 0;

        openModal('modal-mcq');
        showMCQQuizScreen(`MCQ: ${quiz.count}টি প্রশ্ন`);
        renderMCQQuestionsWithTimer(quiz.count);
    }

    function renderMCQQuestionsWithTimer(totalQuestions) {
        const body = document.getElementById('mcq-modal-body');
        const totalSeconds = totalQuestions * 60;
        _mcqTimerSecondsLeft = totalSeconds;
        if (_mcqTimer) clearInterval(_mcqTimer);

        // Show timer bar
        const timerBar = document.getElementById('mcq-timer-bar');
        if (timerBar) timerBar.classList.remove('hidden');
        const scoreBadge = document.getElementById('mcq-score-badge');
        if (scoreBadge) scoreBadge.textContent = `স্কোর: ০/${totalQuestions}`;

        body.innerHTML = `<div id="mcq-questions-list" style="padding:0.5rem"></div>`;

        // Apply 2-column grid after DOM insert
        const list = document.getElementById('mcq-questions-list');
        if (window.innerWidth >= 768) {
            list.style.display = 'grid';
            list.style.gridTemplateColumns = '1fr 1fr';
            list.style.gap = '1rem';
        }

        mcqQuestions.forEach((q, qi) => {
            const {options: sOpts, answer: sAns} = shuffleOptions(q);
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

        // Start countdown
        function updateTimerDisplay() {
            const m = Math.floor(_mcqTimerSecondsLeft / 60);
            const s = _mcqTimerSecondsLeft % 60;
            const el = document.getElementById('mcq-timer-display');
            if (el) {
                el.textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
                el.closest('div').classList.toggle('bg-red-50', _mcqTimerSecondsLeft <= 30);
                el.closest('div').classList.toggle('dark:bg-red-900/20', _mcqTimerSecondsLeft <= 30);
                el.closest('div').classList.toggle('border-red-200', _mcqTimerSecondsLeft <= 30);
                el.closest('div').classList.toggle('bg-amber-50', _mcqTimerSecondsLeft > 30);
                el.closest('div').classList.toggle('border-amber-200', _mcqTimerSecondsLeft > 30);
                el.classList.toggle('text-red-600', _mcqTimerSecondsLeft <= 30);
                el.classList.toggle('dark:text-red-400', _mcqTimerSecondsLeft <= 30);
                el.classList.toggle('text-amber-600', _mcqTimerSecondsLeft > 30);
            }
        }
        updateTimerDisplay();
        _mcqTimer = setInterval(() => {
            _mcqTimerSecondsLeft--;
            updateTimerDisplay();
            if (_mcqTimerSecondsLeft <= 0) {
                clearInterval(_mcqTimer);
                _mcqTimer = null;
                timeUpMCQ();
            }
        }, 1000);

        lucide.createIcons();
    }

    function timeUpMCQ() {
        // Lock all unanswered options
        document.querySelectorAll('[id^="mcq-opts-"]').forEach(optsEl => {
            if (!optsEl.dataset.answered) {
                optsEl.dataset.answered = 'timeout';
                    const qi = parseInt(optsEl.id.replace('mcq-opts-', ''));
                    const q = mcqQuestions[qi];
                    const correctIdx = (q && q._shuffledAnswer !== undefined) ? q._shuffledAnswer : q?.answer;
                    optsEl.querySelectorAll('.mcq-option').forEach((el, i) => {
                        el.style.pointerEvents = 'none';
                        if (q && i === correctIdx) { el.classList.add('correct'); }
                    });
            }
        });
        const list = document.getElementById('mcq-questions-list');
        if (list) {
            const result = document.createElement('div');
            result.className = 'my-4 p-5 bg-gradient-to-br from-red-50 to-orange-50 dark:from-red-900/30 dark:to-orange-900/30 rounded-2xl text-center border border-red-200 dark:border-red-800';
            result.innerHTML = `<div class="text-4xl mb-2">⏰</div>
                <div class="text-xl font-black text-red-600 dark:text-red-400">সময় শেষ!</div>
                <div class="text-3xl font-black text-indigo-700 dark:text-indigo-300 mt-2">${mcqScore}<span class="text-lg font-normal">/${mcqQuestions.length}</span></div>
                <div class="text-sm text-gray-500 mt-1">${Math.round((mcqScore/mcqQuestions.length)*100)}% সঠিক</div>
                <button onclick="openMCQModal()" class="mt-4 px-6 py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition shadow">নতুন কুইজ</button>`;
            list.insertBefore(result, list.firstChild);
            result.scrollIntoView({ behavior:'smooth', block:'nearest' });
        }
    }
    function _savedQuizzesKey() { return 'sp_saved_quizzes'; }

    function loadSavedQuizzes() {
        try { return JSON.parse(localStorage.getItem(_savedQuizzesKey()) || '[]'); } catch(e) { return []; }
    }

    function saveQuizToHistory(questions, chapterTitle, subjectName, provider) {
        const quizzes = loadSavedQuizzes();
        quizzes.unshift({
            id: 'quiz_' + Date.now(),
            chapter: chapterTitle || 'অজানা অধ্যায়',
            subject: subjectName || '',
            provider: provider || aiProvider,
            count: questions.length,
            createdAt: Date.now(),
            questions: questions
        });
        try { localStorage.setItem(_savedQuizzesKey(), JSON.stringify(quizzes.slice(0, 50))); } catch(e) {}
    }

    function openSavedQuizzes() {
        const quizzes = loadSavedQuizzes();
        const body = document.getElementById('mcq-modal-body');
        document.getElementById('mcq-modal-title').textContent = 'সংরক্ষিত কুইজ';
        if (!quizzes.length) {
            body.innerHTML = `<div class="flex flex-col items-center py-12 gap-3 text-gray-400">
                <i data-lucide="inbox" class="h-12 w-12 opacity-30"></i>
                <p class="text-sm">এখনো কোনো কুইজ সংরক্ষিত হয়নি।</p>
                <button onclick="openMCQModal()" class="mt-2 px-4 py-2 bg-green-600 text-white text-sm rounded-xl font-semibold hover:bg-green-700 transition">নতুন কুইজ তৈরি করুন</button>
            </div>`;
            lucide.createIcons();
            return;
        }
        body.innerHTML = `
            <div class="space-y-2">
                <div class="flex justify-between items-center mb-3">
                    <span class="text-xs text-gray-400">${quizzes.length}টি সংরক্ষিত কুইজ</span>
                    <button onclick="openMCQModal()" class="text-xs px-3 py-1.5 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition">+ নতুন কুইজ</button>
                </div>
                ${quizzes.map(q => {
                    const date = new Date(q.createdAt).toLocaleDateString('bn-BD', {month:'short', day:'numeric', hour:'2-digit', minute:'2-digit'});
                    const provEmoji = q.provider === 'gemini' ? '🔵' : '🟠';
                    return `<div class="p-3 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 flex items-center gap-3">
                        <span class="text-xl flex-shrink-0">${provEmoji}</span>
                        <div class="flex-grow min-w-0">
                            <p class="text-sm font-semibold text-gray-800 dark:text-gray-200 truncate">${q.chapter}</p>
                            <p class="text-[11px] text-gray-400">${q.subject} · ${q.count}টি প্রশ্ন · ${date}</p>
                        </div>
                        <div class="flex gap-1 flex-shrink-0">
                            <button onclick="replayQuiz('${q.id}')" class="px-2.5 py-1.5 bg-indigo-600 text-white text-xs rounded-lg font-semibold hover:bg-indigo-700 transition">খেলুন</button>
                            <button onclick="deleteSavedQuiz('${q.id}')" class="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition">
                                <i data-lucide="x" class="h-3.5 w-3.5"></i>
                            </button>
                        </div>
                    </div>`;
                }).join('')}
            </div>`;
        lucide.createIcons();
    }

    function replayQuiz(quizId) {
        const quizzes = loadSavedQuizzes();
        const quiz = quizzes.find(q => q.id === quizId);
        if (!quiz) return;
        mcqQuestions = quiz.questions;
        mcqAnswered = 0; mcqScore = 0;
        document.getElementById('mcq-modal-title').textContent = 'MCQ: ' + quiz.chapter;
        renderMCQQuestions();
    }

    function deleteSavedQuiz(quizId) {
        const quizzes = loadSavedQuizzes().filter(q => q.id !== quizId);
        try { localStorage.setItem(_savedQuizzesKey(), JSON.stringify(quizzes)); } catch(e) {}
        openSavedQuizzes();
    }

    // ════════════════════════════════════════════
