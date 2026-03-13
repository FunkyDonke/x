        // --- CONTENT TABS & RENDERING ---
        function switchTab(tab) {
            activeTab = tab;
            if (!splitModeActive || tab !== 'text') {
                deactivateBookModeIfActive();
            }
            // Sync compact tab bar active state
            document.querySelectorAll('.compact-tab-btn').forEach(b => b.classList.remove('tab-active'));
            const compactBtn = document.getElementById(`compact-tab-btn-${tab}`);
            if (compactBtn) compactBtn.classList.add('tab-active');
            // Sync mobile reader navbar active state
            const tabMap = {text:'mob-rtab-text',pdf:'mob-rtab-pdf',video:'mob-rtab-video',qna:'mob-rtab-qna',aichat:'mob-rtab-aichat'};
            if (typeof mobReaderTabActive === 'function' && tabMap[tab]) mobReaderTabActive(tabMap[tab]);
            // Hide all tab contents and tools sections
            ['text', 'pdf', 'video', 'qna', 'aichat'].forEach(t => {
                const tc = document.getElementById(`tab-content-${t}`);
                if (tc) { tc.classList.add('hidden'); tc.style.display = 'none'; }
                const tta = document.getElementById(`tools-tab-actions-${t}`);
                if (tta) tta.style.display = 'none';
            });
            // Show active tab content
            const activeTab_ = document.getElementById(`tab-content-${tab}`);
            if (activeTab_) {
                activeTab_.classList.remove('hidden');
                activeTab_.style.display = 'flex';
                activeTab_.style.flexDirection = (tab === 'pdf') ? 'row' : 'column';
            }
            const contentBody = document.getElementById('content-body');
            if (contentBody) {
                contentBody.style.overflowY = (tab === 'pdf' || tab === 'video') ? 'hidden' : 'auto';
            }
            // Show tools panel section for active tab
            const toolsSection = document.getElementById(`tools-tab-actions-${tab}`);
            if (toolsSection && (tab === 'text' || tab === 'pdf' || tab === 'qna')) {
                toolsSection.style.display = 'flex';
            }
            if (tab === 'video') { sendChapterVideosToIframe(); }
            else if (tab === 'aichat') { initAIChat(); }
            else { renderActiveTabContent(); }
        }

        function sendChapterVideosToIframe() {
            if (!currentChapterNode) return;
            const iframe = document.getElementById('youtube-tab-iframe');
            if (!iframe) return;
            const videos = (currentChapterNode.content && currentChapterNode.content.videos) || [];
            const chapterId = String(currentChapterNode.id || currentChapterNode.title || 'ch');
            function doSend() {
                try { iframe.contentWindow.postMessage({ type: 'initChapterVideos', videos: videos, chapterId: chapterId }, '*'); } catch(e) {}
            }
            doSend(); setTimeout(doSend, 300); setTimeout(doSend, 900);
            iframe.onload = doSend;
        }

        window.addEventListener('message', function(e) {
            if (e.data && e.data.type === 'ytVideosChanged') {
                if (!currentChapterNode) return;
                const chapterId = String(currentChapterNode.id || currentChapterNode.title || 'ch');
                if (e.data.chapterId && e.data.chapterId !== chapterId) return;
                if (!currentChapterNode.content) currentChapterNode.content = {};
                currentChapterNode.content.videos = e.data.videos || [];
                saveData();
            }
        });

        function renderActiveTabContent() {
            if (!currentChapterNode) return;
            const content = currentChapterNode.content;

            if (activeTab === 'text') {
                const viewer = document.getElementById('render-markdown');
                const scrollView = document.getElementById('reader-scroll-view');
                const emptyMsg = document.getElementById('empty-text-msg');
                const loader = document.getElementById('loading-indicator');
                const wrapper = document.getElementById('book-mode-wrapper');

                // Clear previous content immediately
                bookModeActive = false;
                bookPages = [];
                if (wrapper) wrapper.classList.remove('active');
                viewer.innerHTML = '';
                emptyMsg.classList.add('hidden');

                if (content.textUrl) {
                    loader.classList.remove('hidden');
                    if (scrollView) scrollView.style.display = splitModeActive ? 'none' : '';
                    fetchTextContent(content.textUrl)
                        .then(text => {
                            viewer.innerHTML = marked.parse(text);
                            loader.classList.add('hidden');
                            if (splitModeActive) _activateBookModeNow();
                            else if (scrollView) scrollView.style.display = '';
                        })
                        .catch(err => {
                            viewer.innerHTML = `<div class="text-red-500 text-center">Error: ${err.message}</div>`;
                            loader.classList.add('hidden');
                            if (splitModeActive) _activateBookModeNow();
                            else if (scrollView) scrollView.style.display = '';
                        });
                } else if (content.text && content.text.trim()) {
                    if (scrollView) scrollView.style.display = splitModeActive ? 'none' : '';
                    viewer.innerHTML = marked.parse(content.text);
                    if (splitModeActive) _activateBookModeNow();
                } else {
                    // No content — show blank pages in split mode, empty msg in scroll mode
                    if (splitModeActive) {
                        if (scrollView) scrollView.style.display = 'none';
                        _showBlankSplitPages();
                    } else {
                        if (scrollView) scrollView.style.display = '';
                        emptyMsg.classList.remove('hidden');
                    }
                }
            } else if (activeTab === 'pdf') {
                const frame = document.getElementById('pdf-frame');
                const sidebar = document.getElementById('pdf-sidebar');
                const list = document.getElementById('pdf-list-container');
                const pdfs = content.pdfs || [];
                list.innerHTML = '';

                if (pdfs.length > 0) {
                    if (pdfs.length > 1) { sidebar.classList.remove('hidden'); sidebar.classList.add('flex'); }
                    pdfs.forEach((pdf, index) => {
                        const btn = document.createElement('button');
                        btn.className = `w-full text-left px-3 py-2 text-xs truncate border-l-2 hover:bg-gray-100 dark:hover:bg-gray-700 ${frame.src.includes(pdf.url) ? 'border-indigo-600 font-bold bg-indigo-50 dark:bg-indigo-900/30' : 'border-transparent'}`;
                        btn.innerText = pdf.title;
                        btn.onclick = () => { setPdfFrame(pdf.url); renderActiveTabContent(); };
                        list.appendChild(btn);
                    });
                    if (!frame.src || frame.src === 'about:blank' || (pdfs.length === 1 && !frame.src.includes(pdfs[0].url))) { setPdfFrame(pdfs[0].url); }
                    frame.classList.remove('hidden'); document.getElementById('empty-pdf-msg').classList.add('hidden');
                } else {
                    frame.src = ''; frame.classList.add('hidden'); document.getElementById('empty-pdf-msg').classList.remove('hidden');
                }
            } else if (activeTab === 'video') {
                const grid = document.getElementById('video-grid'); grid.innerHTML = '';
                if (content.videos && content.videos.length > 0) {
                    content.videos.forEach((v, index) => {
                        let innerHTML = '';
                        if (v.id) { 
                             innerHTML = `<iframe class="w-full h-full" src="https://www.youtube.com/embed/${v.id}?rel=0&modestbranding=1" frameborder="0" allowfullscreen></iframe>`;
                        } else if (v.url && (v.url.endsWith('.mp4') || v.url.endsWith('.webm') || v.url.startsWith('blob:'))) { 
                            innerHTML = `<video id="vid-${index}" class="w-full h-full object-contain" src="${v.url}" controls></video>`;
                        } else { 
                            innerHTML = `<div class="flex flex-col items-center justify-center h-full p-4 text-center bg-gray-100 dark:bg-gray-800 text-gray-500"><a href="${v.url}" target="_blank" class="text-indigo-600 underline font-bold text-sm">Open Link</a></div>`;
                        }
                        const style = (v.width && v.height) ? `width: ${v.width}px; height: ${v.height}px; flex: none;` : '';
                        const card = document.createElement('div');
                        card.id = `vcard-${index}`;
                        card.className = `bg-black dark:bg-black rounded-lg overflow-hidden shadow-sm resizable-card relative group border border-gray-200 dark:border-gray-700`;
                        card.style = style;
                        card.innerHTML = `
                            <div class="flex-grow relative overflow-hidden bg-black flex items-center justify-center">${innerHTML}<button onclick="toggleFocusMode('vcard-${index}')" class="absolute top-2 right-2 p-1.5 bg-black/50 hover:bg-black/70 text-white rounded-full opacity-0 group-hover:opacity-100 transition z-10"><i data-lucide="maximize" class="h-4 w-4"></i></button></div>
                            <div class="p-3 h-12 bg-white dark:bg-gray-900 flex items-center justify-between flex-none border-t border-gray-100 dark:border-gray-800"><h4 class="font-bold text-sm dark:text-white truncate flex-1 mr-2" title="${v.title}">${v.title}</h4><div class="flex items-center gap-2"><button onclick="deleteVideo(${index})" class="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition" title="Delete"><i data-lucide="trash-2" class="h-4 w-4"></i></button><div class="cursor-se-resize p-1"><i data-lucide="maximize-2" class="h-3 w-3 text-gray-400"></i></div></div></div>`;
                        grid.appendChild(card);
                        const resizeObserver = new ResizeObserver(entries => {
                            for (let entry of entries) {
                                const { width, height } = entry.contentRect;
                                if (width > 0 && height > 0 && !card.classList.contains('focus-mode')) { v.width = width; v.height = height; debouncedSave(); }
                            }
                        });
                        resizeObserver.observe(card);
                        card.addEventListener('mouseup', () => { if (!card.classList.contains('focus-mode')) { v.width = card.offsetWidth; v.height = card.offsetHeight; saveData(); } });
                    });
                    document.getElementById('empty-video-msg').classList.add('hidden');
                } else { document.getElementById('empty-video-msg').classList.remove('hidden'); }
            } else if (activeTab === 'qna') {
                const listContainer = document.getElementById('qna-view-list');
                const cardContainer = document.getElementById('qna-view-card');
                listContainer.innerHTML = ''; cardContainer.innerHTML = '';
                if (content.qna && content.qna.length > 0) {
                    content.qna.forEach((qa, idx) => {
                        listContainer.innerHTML += `<div class="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden"><div class="bg-gray-100 dark:bg-gray-800 p-3 font-bold text-gray-800 dark:text-gray-200 text-sm cursor-pointer" onclick="this.nextElementSibling.classList.toggle('hidden')"><span class="text-indigo-600 mr-2">Q${idx+1}.</span> ${qa.q}</div><div class="p-4 bg-white dark:bg-gray-900/50 text-gray-700 dark:text-gray-300 hidden border-t border-gray-100 dark:border-gray-800 prose dark:prose-invert max-w-none text-sm">${marked.parse(qa.a)}</div></div>`;
                        cardContainer.innerHTML += `<div class="flashcard-container group"><div class="flashcard" onclick="this.classList.toggle('flipped')"><div class="flashcard-face flashcard-front"><h3 class="text-lg font-bold">${qa.q}</h3><p class="text-xs opacity-70 mt-4">(Click to Flip)</p></div><div class="flashcard-face flashcard-back custom-scrollbar"><div class="prose dark:prose-invert text-sm max-w-none">${marked.parse(qa.a)}</div></div></div></div>`;
                    });
                    toggleQnaView(qnaViewMode); document.getElementById('empty-qna-msg').classList.add('hidden');
                } else {
                    document.getElementById('qna-view-list').classList.add('hidden'); document.getElementById('qna-view-card').classList.add('hidden'); document.getElementById('empty-qna-msg').classList.remove('hidden');
                }
                // MCQ history for this chapter
                renderQnaMCQHistory();
                // Restore testpaper if it belongs to this chapter
                if (_testPaperChapterId && currentChapterNode && _testPaperChapterId === currentChapterNode.id) {
                    document.getElementById('qna-mcq-testpaper')?.classList.remove('hidden');
                }
            }
            lucide.createIcons();
        }
        
        function setPdfFrame(url) {
            let finalUrl = url;
            if (url.includes('drive.google.com') && url.includes('/view')) finalUrl = url.replace('/view', '/preview');
            document.getElementById('pdf-frame').src = finalUrl;
        }
        function addPdfResource() {
            const title = document.getElementById('input-pdf-title').value.trim();
            const url = document.getElementById('input-pdf-url').value.trim();
            if(title && url) {
                if(!currentChapterNode.content.pdfs) currentChapterNode.content.pdfs = [];
                currentChapterNode.content.pdfs.push({ title, url });
                saveData(); renderManagePdfList(); renderActiveTabContent();
                document.getElementById('input-pdf-title').value = ''; document.getElementById('input-pdf-url').value = '';
            }
        }
        function deletePdfResource(idx) {
            currentChapterNode.content.pdfs.splice(idx, 1);
            saveData(); renderManagePdfList(); renderActiveTabContent();
        }
        function renderManagePdfList() {
             const list = document.getElementById('pdf-manage-list'); list.innerHTML = '';
             const pdfs = currentChapterNode.content.pdfs || [];
             if(pdfs.length === 0) { list.innerHTML = '<p class="text-xs text-gray-400 text-center mt-4">কোন PDF নেই</p>'; return; }
             pdfs.forEach((pdf, i) => {
                 list.innerHTML += `<div class="flex justify-between items-center bg-white dark:bg-gray-900 p-2 mb-1 rounded border border-gray-100 dark:border-gray-700"><div class="truncate w-3/4"><div class="font-bold text-xs dark:text-white">${pdf.title}</div><div class="text-[10px] text-gray-400 truncate">${pdf.url}</div></div><button onclick="deletePdfResource(${i})" class="text-red-500 hover:text-red-700"><i data-lucide="trash-2" class="h-4 w-4"></i></button></div>`;
             });
             lucide.createIcons();
        }

        function toggleQnaView(mode) {
            qnaViewMode = mode;
            // Main tab bar buttons
            const btnList = document.getElementById('btn-qna-list');
            const btnCard = document.getElementById('btn-qna-card');
            // Tools panel buttons
            const tBtnList = document.getElementById('tools-btn-qna-list');
            const tBtnCard = document.getElementById('tools-btn-qna-card');
            const viewList = document.getElementById('qna-view-list');
            const viewCard = document.getElementById('qna-view-card');

            const activeClass   = 'px-2 py-1 text-xs rounded-md shadow-sm bg-white dark:bg-gray-600 text-gray-800 dark:text-white font-medium transition';
            const inactiveClass = 'px-2 py-1 text-xs rounded-md text-gray-500 dark:text-gray-400 hover:text-gray-700 transition';

            if (mode === 'list') {
                if (btnList)  btnList.className  = activeClass;
                if (btnCard)  btnCard.className  = inactiveClass;
                if (tBtnList) tBtnList.className = activeClass;
                if (tBtnCard) tBtnCard.className = inactiveClass;
                if (viewList) viewList.classList.remove('hidden');
                if (viewCard) viewCard.classList.add('hidden');
            } else {
                if (btnCard)  btnCard.className  = activeClass;
                if (btnList)  btnList.className  = inactiveClass;
                if (tBtnCard) tBtnCard.className = activeClass;
                if (tBtnList) tBtnList.className = inactiveClass;
                if (viewList) viewList.classList.add('hidden');
                if (viewCard) viewCard.classList.remove('hidden');
            }
        }

        function insertMarkdown(prefix, suffix) {
            const textarea = document.getElementById('input-content-text');
            const start = textarea.selectionStart; const end = textarea.selectionEnd; const text = textarea.value;
            textarea.value = text.substring(0, start) + prefix + text.substring(start, end) + suffix + text.substring(end);
            textarea.selectionStart = start + prefix.length; textarea.selectionEnd = end + prefix.length; textarea.focus();
            textarea.dispatchEvent(new Event('input'));
        }
        
        function openInsertImageModal() { openModal('modal-insert-image'); toggleImageLayoutInputs('float'); }
        function toggleImageLayoutInputs(type) {
            currentImageLayout = type;
            ['float', 'center', 'grid'].forEach(t => {
                const el = document.getElementById(`layout-inputs-${t}`); const btn = document.getElementById(`btn-layout-${t}`);
                if (t === type) { el.classList.remove('hidden'); btn.classList.add('bg-indigo-100', 'text-indigo-700', 'dark:bg-indigo-900', 'dark:text-indigo-300'); btn.classList.remove('text-gray-600'); } 
                else { el.classList.add('hidden'); btn.classList.remove('bg-indigo-100', 'text-indigo-700', 'dark:bg-indigo-900', 'dark:text-indigo-300'); btn.classList.add('text-gray-600'); }
            });
        }
        function insertImageHtml() {
            let html = '';
            if (currentImageLayout === 'float') {
                const dir = document.getElementById('img-float-dir').value; const size = document.getElementById('img-float-size').value;
                const url = document.getElementById('img-float-url').value; const cap = document.getElementById('img-float-cap').value;
                if(!url) { alert("Link required"); return; }
                const floatClass = dir === 'right' ? 'float-right' : 'float-left';
                html = `<div class="${floatClass} ${size} ml-4 mb-2"><img src="${url}" class="rounded-lg shadow w-full" alt="${cap}">${cap ? `<p class="text-center text-xs text-gray-500 mt-1 italic">${cap}</p>` : ''}</div>`;
            } else if (currentImageLayout === 'center') {
                const url = document.getElementById('img-center-url').value; const cap = document.getElementById('img-center-cap').value;
                if(!url) { alert("Link required"); return; }
                html = `<figure class="w-full my-4"><img src="${url}" class="mx-auto rounded-lg shadow max-h-96 block" alt="${cap}">${cap ? `<figcaption class="text-center text-sm text-gray-500 mt-1 italic">${cap}</figcaption>` : ''}</figure>`;
            } else if (currentImageLayout === 'grid') {
                const url1 = document.getElementById('img-grid-url1').value; const cap1 = document.getElementById('img-grid-cap1').value;
                const url2 = document.getElementById('img-grid-url2').value; const cap2 = document.getElementById('img-grid-cap2').value;
                if(!url1 || !url2) { alert("Both links required"); return; }
                html = `<div class="grid grid-cols-1 md:grid-cols-2 gap-4 my-4"><figure><img src="${url1}" class="w-full rounded-lg shadow h-auto">${cap1 ? `<figcaption class="text-center text-xs text-gray-500 mt-1">${cap1}</figcaption>` : ''}</figure><figure><img src="${url2}" class="w-full rounded-lg shadow h-auto">${cap2 ? `<figcaption class="text-center text-xs text-gray-500 mt-1">${cap2}</figcaption>` : ''}</figure></div>`;
            }
            insertMarkdown(html, ''); closeModal('modal-insert-image'); document.querySelectorAll('#modal-insert-image input').forEach(i => i.value = '');
        }
        function toggleFocusMode(cardId) {
            const card = document.getElementById(cardId); card.classList.toggle('focus-mode');
            const icon = card.querySelector('button i');
            if (card.classList.contains('focus-mode')) icon.setAttribute('data-lucide', 'minimize'); else icon.setAttribute('data-lucide', 'maximize');
            lucide.createIcons();
        }

        function loadLocalTextFile(input) {
            if (input.files && input.files[0]) {
                const reader = new FileReader();
                reader.onload = function(e) { currentChapterNode.content.text = e.target.result; currentChapterNode.content.textUrl = ''; renderActiveTabContent(); };
                reader.readAsText(input.files[0]);
            }
        }
        function loadLocalPdfFile(input) {
            if (input.files && input.files[0]) {
                const url = URL.createObjectURL(input.files[0]);
                if(!currentChapterNode.content.pdfs) currentChapterNode.content.pdfs = [];
                currentChapterNode.content.pdfs.push({ title: input.files[0].name, url: url });
                renderActiveTabContent();
            }
        }
        function loadLocalVideoFile(input) {
            if (input.files && input.files[0]) {
                const url = URL.createObjectURL(input.files[0]);
                if(!currentChapterNode.content.videos) currentChapterNode.content.videos = [];
                currentChapterNode.content.videos.push({ title: input.files[0].name, url: url });
                renderActiveTabContent();
            }
        }

        function openAddTextLinkModal() { document.getElementById('input-text-url').value = currentChapterNode.content.textUrl || ''; openModal('modal-add-text-link'); }
        function saveTextLink() {
            const url = document.getElementById('input-text-url').value.trim();
            if (url) { currentChapterNode.content.textUrl = url; saveData(); renderActiveTabContent(); closeModal('modal-add-text-link'); }
        }
        async function fetchTextContent(url) {
            if (!url || !url.startsWith('http')) throw new Error("Invalid URL");
            let targetUrl = url;
            if (url.includes('drive.google.com')) {
                const idMatch = url.match(/\/d\/([a-zA-Z0-9_-]+)/) || url.match(/id=([a-zA-Z0-9_-]+)/);
                if (idMatch && idMatch[1]) targetUrl = `https://drive.google.com/uc?id=${idMatch[1]}&export=download`;
            }
            const proxies = [(u) => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}`, (u) => `https://corsproxy.io/?${encodeURIComponent(u)}`];
            for (const createProxyUrl of proxies) {
                try {
                    const response = await fetch(createProxyUrl(targetUrl));
                    if (!response.ok) throw new Error(`Status ${response.status}`);
                    return await response.text();
                } catch (error) {}
            }
            throw new Error(`Unable to load content`);
        }

        function openEditContentModal(type) {
            if(!currentChapterNode) return;
            const content = currentChapterNode.content;
            if (type === 'text') {
                document.getElementById('input-content-text').value = content.text || '';
                document.getElementById('preview-content-text').innerHTML = marked.parse(content.text || '');
                openModal('modal-edit-text');
            } else if (type === 'pdf') {
                document.getElementById('input-pdf-title').value = ''; document.getElementById('input-pdf-url').value = ''; renderManagePdfList(); openModal('modal-edit-pdf');
            } else if (type === 'video') {
                document.getElementById('input-video-title').value = ''; document.getElementById('input-video-url').value = ''; renderManageVideoList(); openModal('modal-edit-video');
            } else if (type === 'qna') {
                document.getElementById('input-qna-q').value = ''; document.getElementById('input-qna-a').value = ''; renderManageQnaList(); openModal('modal-edit-qna');
            }
        }
        function saveContentText() {
            currentChapterNode.content.text = document.getElementById('input-content-text').value;
            saveData(); renderActiveTabContent(); closeModal('modal-edit-text');
        }

        function addVideo() {
            const title = document.getElementById('input-video-title').value;
            let url = document.getElementById('input-video-url').value.trim();
            let vidId = null;
            if (url.startsWith('<iframe')) { const srcMatch = url.match(/src="([^"]+)"/); if (srcMatch) url = srcMatch[1]; }
            const ytMatch = url.match(/(?:youtu\.be\/|youtube\.com\/(?:.*v=|.*\/))([^"&?\/\s]{11})/);
            if (ytMatch) vidId = ytMatch[1];
            if(title && (vidId || url)) {
                if(!currentChapterNode.content.videos) currentChapterNode.content.videos = [];
                currentChapterNode.content.videos.push({ title, url, id: vidId }); 
                saveData(); renderManageVideoList(); renderActiveTabContent();
                document.getElementById('input-video-title').value = ''; document.getElementById('input-video-url').value = '';
            } else { alert("Invalid Video Link"); }
        }
        function deleteVideo(idx) { currentChapterNode.content.videos.splice(idx, 1); saveData(); renderManageVideoList(); renderActiveTabContent(); }
        function renderManageVideoList() {
            const list = document.getElementById('video-list-manage'); list.innerHTML = '';
            (currentChapterNode.content.videos || []).forEach((v, i) => { list.innerHTML += `<div class="flex justify-between items-center p-2 bg-gray-50 dark:bg-gray-800 mb-1 rounded"><span class="text-xs truncate dark:text-white w-3/4">${v.title}</span><button onclick="deleteVideo(${i})" class="text-red-500 hover:text-red-700"><i data-lucide="trash-2" class="h-4 w-4"></i></button></div>`; });
            lucide.createIcons();
        }

        function addQna() {
            const q = document.getElementById('input-qna-q').value; const a = document.getElementById('input-qna-a').value;
            if(q && a) {
                if(!currentChapterNode.content.qna) currentChapterNode.content.qna = [];
                currentChapterNode.content.qna.push({ q, a });
                saveData(); renderManageQnaList(); renderActiveTabContent();
                document.getElementById('input-qna-q').value = ''; document.getElementById('input-qna-a').value = '';
            }
        }
        function deleteQna(idx) { currentChapterNode.content.qna.splice(idx, 1); saveData(); renderManageQnaList(); renderActiveTabContent(); }
        function renderManageQnaList() {
             const list = document.getElementById('qna-list-manage'); list.innerHTML = '';
            (currentChapterNode.content.qna || []).forEach((qa, i) => { list.innerHTML += `<div class="flex justify-between items-start p-2 bg-gray-50 dark:bg-gray-800 mb-1 rounded"><div class="w-3/4"><p class="text-xs font-bold dark:text-white truncate">${qa.q}</p><p class="text-xs text-gray-500 truncate">${qa.a}</p></div><button onclick="deleteQna(${i})" class="text-red-500 hover:text-red-700 mt-1"><i data-lucide="trash-2" class="h-4 w-4"></i></button></div>`; });
            lucide.createIcons();
        }

        function bulkToggleVisibilitySubjects() {
            if (!currentClass || !subjectsData[currentClass.id]) return;
            subjectsData[currentClass.id].forEach(s => { if(selectedIds.has(s.id)) s.isOptional = !s.isOptional; });
            selectedIds.clear(); saveData(); renderSubjects();
        }
        function bulkDeleteSubjects() {
             openConfirmModal(`${selectedIds.size} টি বিষয় মুছতে চান?`, () => {
                 subjectsData[currentClass.id] = subjectsData[currentClass.id].filter(s => !selectedIds.has(s.id));
                 selectedIds.clear(); saveData(); renderSubjects();
             });
        }
        function bulkDeleteChapters() {
             openConfirmModal(`${selectedIds.size} টি অধ্যায় মুছতে চান?`, () => {
                 function filter(list) { return list.filter(n => { if(selectedIds.has(n.id)) return false; if(n.children) n.children=filter(n.children); return true; }); }
                 currentSubject.chapters = filter(currentSubject.chapters); selectedIds.clear(); saveData(); renderChapters();
             });
        }

        function toggleTheme() { document.documentElement.classList.toggle('dark'); localStorage.setItem('theme', document.documentElement.classList.contains('dark') ? 'dark' : 'light'); lucide.createIcons(); }

        // ---- Font Size Control ----
        function applyFontSize(pct) {
            pct = parseInt(pct);
            const sizePx = (16 * pct / 100).toFixed(2) + 'px';
            const lh = Math.max(1.2, Math.min(2.5, 1.4 + (pct - 100) / 400)).toFixed(2);
            document.documentElement.style.setProperty('--reader-font-size', sizePx);
            document.documentElement.style.setProperty('--reader-line-height', lh);
            // সব label ও slider sync
            ['font-size-label','font-size-label-sub'].forEach(id => {
                const el = document.getElementById(id); if (el) el.textContent = pct + '%';
            });
            ['font-size-slider','font-size-slider-sub'].forEach(id => {
                const el = document.getElementById(id); if (el) el.value = pct;
            });
            localStorage.setItem('readerFontSizePct', pct);
            // Book mode: repaginate after font change settles
            if (bookModeActive) {
                clearTimeout(window._bookRepaginateTimer);
                window._bookRepaginateTimer = setTimeout(() => repaginateBookIfActive(), 120);
            }
        }

        function initFontSize() {
            const saved = parseInt(localStorage.getItem('readerFontSizePct') || '100');
            applyFontSize(saved);
        }
        function checkTheme() { if(localStorage.getItem('theme')==='dark') document.documentElement.classList.add('dark'); else document.documentElement.classList.remove('dark'); initFontSize(); }

        function toggleEditMode() {
            isEditMode = !isEditMode; selectedIds.clear(); updateEditModeUI();
            const isReader = !document.getElementById('view-reader').classList.contains('hidden');
            if(isReader) renderChapters(); else renderSubjects();
        }
        function updateEditModeUI() {
            const btns = document.querySelectorAll('#btn-edit-mode, #btn-edit-mode-reader');
            btns.forEach(btn => {
                if(isEditMode) {
                    btn.innerHTML = '<i data-lucide="check" class="h-4 w-4"></i> শেষ করুন';
                    btn.className = "flex items-center gap-2 bg-red-100 text-red-600 px-3 py-2 rounded-lg text-sm font-medium transition";
                } else {
                    btn.innerHTML = '<i data-lucide="edit-3" class="h-4 w-4"></i> এডিট';
                    btn.className = "bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-3 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2";
                }
            });
            updateBulkActionBar(document.getElementById('view-reader').classList.contains('hidden') ? 'subjects' : 'chapters');
            lucide.createIcons();
        }
        function toggleSelection(id) { if (selectedIds.has(id)) selectedIds.delete(id); else selectedIds.add(id); }
        function clearSelection() { selectedIds.clear(); const isReader = !document.getElementById('view-reader').classList.contains('hidden'); if(isReader) renderChapters(); else renderSubjects(); }
        function updateBulkActionBar(type) {
            const bar = document.getElementById(`bulk-action-bar-${type}`); if(!bar) return;
            const countSpan = document.getElementById(`selected-count-${type === 'subjects' ? 'subs' : 'chaps'}`);
            if (isEditMode && selectedIds.size > 0) { bar.classList.remove('hidden'); countSpan.innerText = selectedIds.size; } else { bar.classList.add('hidden'); }
        }
        function openModal(id) { document.getElementById(id).classList.remove('opacity-0', 'pointer-events-none'); document.body.classList.add('modal-active'); }
        function closeModal(id) { 
            if (id === 'modal-stats') {
                destroyCharts(); 
                if (statsInterval) clearInterval(statsInterval);
                // stats বন্ধ হলে navbar highlight সরাও
                document.querySelectorAll('.mob-nav-btn').forEach(b => b.classList.remove('mob-active'));
            }
            if (id === 'modal-mcq' && _mcqTimer) {
                clearInterval(_mcqTimer);
                _mcqTimer = null;
            }
            if (id === 'modal-mcq') {
                stopPopupTimer();
                stopInlineTimer();
            }
            const el = document.getElementById(id);
            el.classList.add('opacity-0', 'pointer-events-none'); 
            document.body.classList.remove('modal-active');
            if (id === 'modal-mcq') {
                el.addEventListener('transitionend', function handler() {
                    el.removeEventListener('transitionend', handler);
                    const imp = document.getElementById('mcq-screen-import');
                    const quiz = document.getElementById('mcq-screen-quiz');
                    if (imp) imp.style.display = '';
                    if (quiz) quiz.style.display = 'none';
                    const tb = document.getElementById('mcq-timer-bar');
                    if (tb) tb.classList.add('hidden');
                    const b = document.getElementById('mcq-modal-body');
                    if (b) b.innerHTML = '';
                }, { once: true });
            }
        }
        let confirmCb = null;
        function openConfirmModal(msg, cb) { document.getElementById('confirm-modal-text').innerText = msg; confirmCb = cb; openModal('modal-confirm'); }
        document.getElementById('confirm-modal-btn').onclick = () => { if(confirmCb) confirmCb(); closeModal('modal-confirm'); };


        // ---- Reader page tools menu ----
        let _toolsMenuOpen = false;
        function closeToolsMenu() {
            const p = document.getElementById('tools-menu-panel');
            if (p) p.style.display = 'none';
            _toolsMenuOpen = false;
        }
        function toggleToolsMenu(callerBtn) {
            const p = document.getElementById('tools-menu-panel');
            if (!p) return;
            if (_toolsMenuOpen) {
                p.style.display = 'none';
                _toolsMenuOpen = false;
                return;
            }
            // compact-tools-btn is the only anchor now
            const btn = document.getElementById('compact-tools-btn');
            if (!btn) return;
            const r = btn.getBoundingClientRect();
            // First show to measure height
            p.style.visibility = 'hidden';
            p.style.display = 'block';
            const ph = p.offsetHeight;
            p.style.visibility = '';
            // Flip up if not enough space below
            const spaceBelow = window.innerHeight - r.bottom - 8;
            if (spaceBelow < ph && r.top > ph) {
                p.style.top  = (r.top - ph - 4) + 'px';
            } else {
                p.style.top  = (r.bottom + 4) + 'px';
            }
            p.style.right = (window.innerWidth - r.right) + 'px';
            p.style.left  = 'auto';
            p.style.bottom = 'auto';
            _toolsMenuOpen  = true;
        }
        document.addEventListener('click', function(e) {
            const w1 = document.getElementById('tools-menu-wrapper');
            const w2 = document.getElementById('compact-tools-btn');
            const w3 = document.getElementById('mob-nav-tools-btn');
            const w4 = document.getElementById('mob-reader-tools-btn');
            const p = document.getElementById('tools-menu-panel');
            if (p && p.style.display === 'block' &&
                !p.contains(e.target) &&
                !(w1 && w1.contains(e.target)) &&
                !(w2 && w2.contains(e.target)) &&
                !(w3 && w3.contains(e.target)) &&
                !(w4 && w4.contains(e.target))) {
                p.style.display = 'none';
                _toolsMenuOpen = false;
            }
        }, false);

        // ---- Add button dropdown (subjects page) ----
        let _addMenuOpen = false;
        function closeAddMenu() {
            const p = document.getElementById('add-menu-panel');
            if (p) p.style.display = 'none';
            _addMenuOpen = false;
        }
        function toggleAddMenu() {
            const p = document.getElementById('add-menu-panel');
            if (!p) return;
            if (_addMenuOpen) {
                p.style.display = 'none';
                _addMenuOpen = false;
            } else {
                const btn = document.querySelector('#add-btn-wrapper button');
                if (btn) {
                    const r = btn.getBoundingClientRect();
                    p.style.top = (r.bottom + 4) + 'px';
                    p.style.right = (window.innerWidth - r.right) + 'px';
                    p.style.left = 'auto';
                    p.style.width = '14rem';
                }
                p.style.display = 'block';
                _addMenuOpen = true;
            }
        }
        document.addEventListener('click', function(e) {
            const w = document.getElementById('add-btn-wrapper');
            const p = document.getElementById('add-menu-panel');
            if (p && w && !w.contains(e.target)) {
                p.style.display = 'none';
                _addMenuOpen = false;
            }
        }, true);

        // ---- Subjects page tools menu ----
        let _toolsMenuSubjectsOpen = false;
        function closeToolsMenuSubjects() {
            const p = document.getElementById('tools-menu-panel-subjects');
            if (p) p.style.display = 'none';
            _toolsMenuSubjectsOpen = false;
        }
        function toggleToolsMenuSubjects() {
            const p = document.getElementById('tools-menu-panel-subjects');
            if (!p) return;
            if (_toolsMenuSubjectsOpen) {
                p.style.display = 'none';
                _toolsMenuSubjectsOpen = false;
            } else {
                const btn = document.querySelector('#tools-menu-wrapper-subjects button');
                if (btn) {
                    const r = btn.getBoundingClientRect();
                    p.style.top    = (r.bottom + 4) + 'px';
                    p.style.bottom = 'auto';
                    p.style.right  = (window.innerWidth - r.right) + 'px';
                    p.style.left   = 'auto';
                } else {
                    p.style.top   = '60px';
                    p.style.right = '12px';
                    p.style.left  = 'auto';
                }
                p.style.display = 'block';
                _toolsMenuSubjectsOpen = true;
                lucide.createIcons();
                // SVG replace হওয়ার পরেও pointer-events বন্ধ রাখো
                document.querySelectorAll('#tools-menu-wrapper-subjects button svg, #tools-menu-wrapper-subjects button i').forEach(el => {
                    el.style.pointerEvents = 'none';
                });
            }
        }
        document.addEventListener('click', function(e) {
            const w2 = document.getElementById('tools-menu-wrapper-subjects');
            const w3 = document.getElementById('mob-nav-tools-btn');
            const w4 = document.getElementById('mob-reader-tools-btn');
            const p = document.getElementById('tools-menu-panel-subjects');
            if (p && p.style.display === 'block' &&
                !p.contains(e.target) &&
                !(w2 && w2.contains(e.target)) &&
                !(w3 && w3.contains(e.target)) &&
                !(w4 && w4.contains(e.target))) {
                p.style.display = 'none';
                _toolsMenuSubjectsOpen = false;
            }
        }, false);
        function confirmReset() { openConfirmModal("সতর্কতা: সব ডাটা রিসেট হবে এবং ডিফল্ট লোড হবে।", resetData); }
        
        function openBulkImportSubjectModal(isChapter = false) { 
            const title = isChapter ? "বাল্ক ইম্পোর্ট (অধ্যায়)" : "বাল্ক ইম্পোর্ট (বিষয়)";
            document.getElementById('modal-bulk-title').innerText = title;
            document.getElementById('bulk-import-text').value='';
            const btn = document.getElementById('btn-bulk-process');
            btn.onclick = isChapter ? processBulkImportChapter : processBulkImport;
            btn.innerText = "ইম্পোর্ট করুন";
            document.getElementById('bulk-import-controls').classList.remove('hidden');
            openModal('modal-bulk-import'); 
        }

        // UPDATED: Calls shared parse function
        function processBulkImport() {
            const txt = document.getElementById('bulk-import-text').value; 
            const includeCh = document.getElementById('bulk-include-chapters').checked;
            parseAndImportData(txt, parseInt(currentClass.id), includeCh);
            saveData(); renderSubjects(); closeModal('modal-bulk-import');
        }

        function processBulkImportChapter() {
             const txt = document.getElementById('bulk-import-text').value; 
             const lines = txt.split('\n').filter(l=>l.trim());
             let stack = [];
             lines.forEach(line => {
                 const t = line.trim();
                 let depth = -1; let title = '';
                 if(t.startsWith('#')) { depth=0; title=t.substring(1).trim(); }
                 else if (t.startsWith('-')) {
                     const match = t.match(/^(-+)\s*(.*)/);
                     if(match) { depth = match[1].length; title = match[2].trim(); }
                 }
                 if(depth>-1 && title) {
                     const newNode = { id: generateShortId("chapter", title), title: title, children:[], content: {text:'',pdfUrl:'',pdfs: [], videos:[],qna:[]} };
                     if(stack.length===0) {
                         currentSubject.chapters.push(newNode); stack.push({node:newNode, depth:depth});
                     } else {
                         while(stack.length>0 && stack[stack.length-1].depth >= depth) stack.pop();
                         if(stack.length>0) stack[stack.length-1].node.children.push(newNode);
                         else currentSubject.chapters.push(newNode);
                         stack.push({node:newNode, depth:depth});
                     }
                 }
             });
             saveData(); renderChapters(); closeModal('modal-bulk-import');
        }
        function exportClassData() {
            let output = "";
            const subs = subjectsData[currentClass.id] || [];
            function printNode(node, depth) {
                let prefix = "";
                if(depth === 0) prefix = "#";
                else { for(let i=0; i<depth; i++) prefix += "-"; }
                output += `${prefix} ${node.title}\n`;
                if(node.children) node.children.forEach(c => printNode(c, depth + 1));
            }
            subs.forEach(sub => {
                output += `${sub.isOptional ? '**' : '*'}${sub.name}\n`;
                if(sub.chapters) sub.chapters.forEach(ch => printNode(ch, 0));
                output += "\n";
            });
            document.getElementById('modal-bulk-title').innerText = "বাল্ক এক্সপোর্ট (লিস্ট)";
            document.getElementById('bulk-import-text').value = output;
            document.getElementById('bulk-import-controls').classList.add('hidden');
            const btn = document.getElementById('btn-bulk-process');
            btn.innerText = "কপি করুন";
            btn.onclick = () => { document.getElementById('bulk-import-text').select(); document.execCommand('copy'); alert("কপি হয়েছে!"); };
            openModal('modal-bulk-import');
        }
        function exportChapterData() {
            let output = "";
            function printNode(node, depth) {
                let prefix = "";
                if(depth === 0) prefix = "#";
                else { for(let i=0; i<depth; i++) prefix += "-"; }
                output += `${prefix} ${node.title}\n`;
                if(node.children) node.children.forEach(c => printNode(c, depth + 1));
            }
            if(currentSubject.chapters) currentSubject.chapters.forEach(ch => printNode(ch, 0));
            document.getElementById('modal-bulk-title').innerText = "এক্সপোর্ট (লিস্ট)";
            document.getElementById('bulk-import-text').value = output;
            document.getElementById('bulk-import-controls').classList.add('hidden');
            const btn = document.getElementById('btn-bulk-process');
            btn.innerText = "কপি করুন";
            btn.onclick = () => { document.getElementById('bulk-import-text').select(); document.execCommand('copy'); alert("কপি হয়েছে!"); };
            openModal('modal-bulk-import');
        }
        function openAddSubjectModal() {
             document.getElementById('modal-subject-title').innerText = "নতুন বিষয়"; document.getElementById('input-sub-id').value = '';
             document.getElementById('input-sub-name').value = ''; document.getElementById('input-sub-desc').value = '';
             const gw=document.getElementById('modal-group-select-wrapper'); if(currentClass.id===9||currentClass.id===11) gw.classList.remove('hidden'); else gw.classList.add('hidden');
             openModal('modal-subject');
        }
        function saveSubject() {
            const id = document.getElementById('input-sub-id').value; const name = document.getElementById('input-sub-name').value;
            if(!name) return;
            const newData = { name, desc: document.getElementById('input-sub-desc').value, group: document.getElementById('input-sub-group').value, isOptional: document.getElementById('input-sub-optional').checked, icon: 'book' };
            if(id) { const idx=subjectsData[currentClass.id].findIndex(s=>s.id===id); if(idx>-1) subjectsData[currentClass.id][idx]={...subjectsData[currentClass.id][idx],...newData}; }
            else subjectsData[currentClass.id].push({id: generateShortId("subject", newData.name, currentClass.id), ...newData, chapters: []});
            saveData(); renderSubjects(); closeModal('modal-subject');
        }
        function editSubject(id) {
             const sub = subjectsData[currentClass.id].find(s => s.id === id); if(!sub) return;
             document.getElementById('modal-subject-title').innerText = "এডিট বিষয়"; document.getElementById('input-sub-id').value = sub.id;
             document.getElementById('input-sub-name').value = sub.name; document.getElementById('input-sub-desc').value = sub.desc||'';
             document.getElementById('input-sub-optional').checked = sub.isOptional;
             const gw=document.getElementById('modal-group-select-wrapper'); if(currentClass.id===9||currentClass.id===11) gw.classList.remove('hidden'); else gw.classList.add('hidden');
             openModal('modal-subject');
        }
        function openAddChapterModal() { document.getElementById('input-chap-name').value = ''; openModal('modal-add-chapter'); }
        function saveNewChapter() {
             const name = document.getElementById('input-chap-name').value;
             if(name) {
                 const newCh = {id: generateShortId("chapter", name), title:name, children:[], content:{text:'',pdfUrl:'',pdfs: [], videos:[],qna:[]}};
                 currentSubject.chapters.push(newCh); saveData(); renderChapters(); closeModal('modal-add-chapter');
             }
        }
        
