        // --- NAVIGATION & UI ---
        function hideAllViews() { 
            ['view-classes', 'view-subjects', 'view-reader'].forEach(id => document.getElementById(id).classList.add('hidden')); 
        }
        function goHome() {
            hideAllViews(); document.getElementById('view-classes').classList.remove('hidden');
            currentClass = null; currentSubject = null; currentChapterNode = null;
            isEditMode = false; selectedIds.clear(); updateEditModeUI();
            updateURL();
            if (typeof _syncMobNavBars === 'function') _syncMobNavBars();
        }
        function selectClass(clsId, clsName) {
            currentClass = { id: clsId, name: clsName };
            hideAllViews(); document.getElementById('view-subjects').classList.remove('hidden');
            if(typeof _setMobNavActive==='function') _setMobNavActive('mob-nav-subjects');
            document.getElementById('selected-class-name').innerText = clsName;
            const gs = document.getElementById('group-selector-container');
            if(clsId===9||clsId===11) gs.classList.remove('hidden'); else gs.classList.add('hidden');
            isEditMode=false; selectedIds.clear(); updateEditModeUI(); renderSubjects();
            updateURL();
            if (typeof _syncMobNavBars === 'function') _syncMobNavBars();
        }
        function showSubjects() {
             if(currentClass) {
                 // End study session when leaving chapter view
                 if (studySessionStart) {
                     endStudySession();
                 }
                 // Reset currentSubject to null when going back
                 currentSubject = null;
                 currentChapterNode = null;
                 hideAllViews(); document.getElementById('view-subjects').classList.remove('hidden');
                 isEditMode=false; selectedIds.clear(); updateEditModeUI(); renderSubjects();
                 updateURL();
                 if(typeof _setMobNavActive==='function') _setMobNavActive('mob-nav-subjects');
                 if (typeof _syncMobNavBars === 'function') _syncMobNavBars();
             }
        }

        // --- RENDER FUNCTIONS ---
        function renderClassCards() {
            const rowJun = document.getElementById('row-junior'); const rowSen = document.getElementById('row-senior');
            rowJun.innerHTML = ''; rowSen.innerHTML = ''; // Clear first to avoid duplicates on reset
            const classes = [
                { id: 6, name: 'ষষ্ঠ শ্রেণী', icon: 'graduation-cap', color: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20' },
                { id: 7, name: 'সপ্তম শ্রেণী', icon: 'book-open', color: 'text-green-600 bg-green-50 dark:bg-green-900/20' },
                { id: 8, name: 'অষ্টম শ্রেণী', icon: 'library', color: 'text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20' },
                { id: 9, name: 'এসএসসি', icon: 'microscope', color: 'text-purple-600 bg-purple-50 dark:bg-purple-900/20' },
                { id: 11, name: 'এইচএসসি', icon: 'atom', color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-900/20' }
            ];
            classes.forEach(c => {
                const el = document.createElement('div');
                el.className = `w-40 md:w-56 h-36 md:h-48 bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 flex flex-col items-center justify-center cursor-pointer card-hover p-4`;
                el.onclick = () => selectClass(c.id, c.name);
                el.innerHTML = `<div class="h-12 w-12 md:h-16 md:w-16 rounded-full ${c.color} flex items-center justify-center mb-3"><i data-lucide="${c.icon}" class="h-6 w-6 md:h-8 md:w-8"></i></div><h3 class="font-bold text-gray-800 dark:text-white text-lg">${c.name}</h3>`;
                if(c.id <= 8) rowJun.appendChild(el); else rowSen.appendChild(el);
            });
        }

        function updateGroup() { currentGroup = document.getElementById('group-select').value; renderSubjects(); }
        function toggleOptionalSubjects() { showOptional = document.getElementById('toggle-optional').checked; renderSubjects(); }

        function renderSubjects() {
            const container = document.getElementById('subject-content'); container.innerHTML = '';
            let subs = subjectsData[currentClass.id] || [];
            
            if (currentClass.id === 9 || currentClass.id === 11) {
                const groupSubs = subs.filter(s => s.group === currentGroup && (isEditMode || showOptional || !s.isOptional));
                const commonSubs = subs.filter(s => s.group === 'common' && (isEditMode || showOptional || !s.isOptional));
                renderSubjectSection(container, 'বিভাগের বিষয়', groupSubs);
                renderSubjectSection(container, 'আবশ্যিক ও অন্যান্য', commonSubs);
            } else {
                const visibleSubs = subs.filter(s => isEditMode || showOptional || !s.isOptional);
                renderSubjectSection(container, '', visibleSubs);
            }
            updateBulkActionBar('subjects'); lucide.createIcons();
        }

        function renderSubjectSection(container, title, items) {
            if(items.length===0) return;
            if(title) {
                const h3 = document.createElement('h3');
                h3.className = "text-lg font-bold text-gray-500 mb-3 mt-6 px-1";
                h3.innerText = title;
                container.appendChild(h3);
            }
            const grid = document.createElement('div'); grid.className = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4';
            items.forEach(sub => {
                const isSelected = selectedIds.has(sub.id);
                const el = document.createElement('div');
                const isHidden = sub.isOptional && !showOptional && isEditMode;
                let extraClass = '';
                if (sub.isGroupOptional) { extraClass = 'group-optional border-dashed border-2'; }
                el.className = `bg-white dark:bg-gray-900 p-4 rounded-xl border ${isSelected?'border-indigo-500 ring-2 ring-indigo-500/20':'border-gray-100 dark:border-gray-800'} hover:shadow-md cursor-pointer transition relative group select-none ${isHidden ? 'is-hidden-subject' : ''} ${extraClass}`;
                
                if(isEditMode) {
                    el.draggable = true;
                    el.addEventListener('click', (e) => { if (e.target.closest('button')) return; toggleSelection(sub.id); renderSubjects(); });
                    el.addEventListener('dragstart', (e) => { dragSrcId = sub.id; e.target.classList.add('dragging'); });
                    el.addEventListener('dragend', (e) => { e.target.classList.remove('dragging'); });
                    el.addEventListener('dragover', (e) => { e.preventDefault(); });
                    el.addEventListener('drop', (e) => handleSubjectDrop(e, sub.id));
                } else {
                    el.addEventListener('click', () => openReader(sub));
                }

                let controls = isEditMode ? `<div class="absolute top-2 right-2 btn-visible-anim"><button onclick="event.stopPropagation(); editSubject('${sub.id}')" class="p-1 bg-blue-50 text-blue-600 rounded-full"><i data-lucide="pencil" class="h-3 w-3"></i></button></div>` : '';

                
                const progress = calculateProgress(currentClass.id, sub.id, sub.chapters);
                const progressBar = `
                    <div class="mt-3">
                        <div class="flex justify-between items-center mb-1">
                            <span class="text-xs text-gray-500">অগ্রগতি</span>
                            <span class="text-xs font-semibold ${progress === 100 ? 'text-green-600' : 'text-indigo-600'}" data-progress-text="${sub.id}">${progress}%</span>
                        </div>
                        <div class="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                            <div class="h-full rounded-full transition-all duration-300 ${progress === 100 ? 'bg-green-500' : 'bg-indigo-600'}" data-progress-bar="${sub.id}" style="width: ${progress}%"></div>
                        </div>
                    </div>`;
                el.innerHTML = `${controls}
                    <div class="flex items-center gap-3">
                        <div class="p-2.5 rounded-lg bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400"><i data-lucide="${sub.icon}" class="h-5 w-5"></i></div>
                        <div><h4 class="font-bold text-gray-800 dark:text-white text-base">${sub.name}</h4><p class="text-xs text-gray-500">${sub.desc}</p></div>
                    </div>
                    ${!isEditMode ? progressBar : ''}`;
                grid.appendChild(el);
            });
            container.appendChild(grid);
        }

        // --- DRAG & DROP & READER LOGIC ---
        function handleSubjectDrop(e, targetId) {
            e.stopPropagation(); if(dragSrcId === targetId) return;
            const list = subjectsData[currentClass.id];
            const srcIdx = list.findIndex(s => s.id === dragSrcId);
            const tgtIdx = list.findIndex(s => s.id === targetId);
            if(srcIdx > -1 && tgtIdx > -1) {
                const [moved] = list.splice(srcIdx, 1);
                list.splice(tgtIdx, 0, moved);
                saveData(); renderSubjects();
            }
        }

        function openReader(sub) {
            currentSubject = sub;
            if(currentSubject.chapters) currentSubject.chapters.forEach(ensureContentStructure);
            
            // Expand all chapters by default
            if (currentSubject.chapters) {
                expandAllChapters(currentSubject.chapters);
            }
            
            // Pre-set the last read chapter BEFORE rendering, so tree renders already highlighted
            const lastChapterId = lastReadPosition[currentClass.id]?.[currentSubject.id];
            if (lastChapterId && !currentChapterNode) {
                const lastChapter = findNode(currentSubject.chapters, lastChapterId);
                if (lastChapter) {
                    currentChapterNode = lastChapter;
                    // Pre-expand the path to this chapter
                    const path = findPathToNode(currentSubject.chapters, lastChapterId);
                    if (path) path.forEach(parentId => openAccordionIds.add(parentId));
                }
            }
            
            hideAllViews();
            const readerEl = document.getElementById('view-reader');
            // Make it invisible but present in DOM so we can scroll before showing
            readerEl.classList.remove('hidden');
            readerEl.style.opacity = '0';
            selectedIds.clear();
            
            // Restore sidebar hidden state BEFORE any paint to prevent flash
            const sidebar = document.getElementById('reader-sidebar');
            const overlay = document.getElementById('sidebar-overlay');
            const panels = document.getElementById('reader-panels');
            sidebar.style.transition = 'none'; // suppress during restore
            if (window.innerWidth < 1024) {
                // Mobile: sidebar বন্ধ রাখো — নিচের navbar-এর সূচিপত্র থেকে navigate করবে
                sidebar.classList.add('-translate-x-full');
                sidebar.classList.remove('flex');
                if (overlay) overlay.classList.add('hidden');
            } else {
                // Desktop: restore last state
                if (sessionStorage.getItem('sidebarHidden')) {
                    sidebar.classList.add('lg:w-0', 'lg:opacity-0', 'lg:pointer-events-none');
                    if (panels) panels.classList.remove('lg:gap-6');
                } else {
                    sidebar.classList.remove('lg:w-0', 'lg:opacity-0', 'lg:pointer-events-none');
                    if (panels) panels.classList.add('lg:gap-6');
                }
            }
            void sidebar.offsetWidth; // force reflow
            sidebar.style.transition = ''; // re-enable
            
            // Render chapters with highlight already in place
            renderChapters();
            
            // If we have a last chapter, show its content immediately
            if (currentChapterNode) {
                document.getElementById('content-empty').classList.add('hidden');
                
                ensureContentStructure(currentChapterNode);
                switchTab(activeTab);
                
                // Scroll to correct position WHILE still invisible — no bounce possible
                const chapterElement = document.querySelector(`[onclick*="clickChapter('${currentChapterNode.id}'"]`);
                if (chapterElement) {
                    chapterElement.scrollIntoView({ behavior: 'instant', block: 'center' });
                }
            } else {
                document.getElementById('content-empty').classList.remove('hidden');
                ['text', 'pdf', 'video', 'qna', 'aichat'].forEach(t => document.getElementById(`tab-content-${t}`).classList.add('hidden'));
            }
            
            // Now reveal: both main panels slide up with standard fade-in.
            // translateY is relative to each panel's own layout position,
            // NOT their internal scroll — so no bounce!
            readerEl.style.opacity = '';
            
            const contentArea = readerEl.querySelector('.flex-grow.h-full.w-full');
            
            // Temporarily disable sidebar's transition so width restoration doesn't animate visibly
            sidebar.style.transition = 'none';
            void sidebar.offsetWidth; // force reflow
            
            // Remove class first in case it's still on from a previous visit
            sidebar.classList.remove('fade-in');
            if (contentArea) contentArea.classList.remove('fade-in');
            
            // Re-enable transition after suppressing the initial state flash
            requestAnimationFrame(() => {
                sidebar.style.transition = '';
                void sidebar.offsetWidth;
                
                // Now add fade-in — animation plays cleanly from frame 0
                sidebar.classList.add('fade-in');
                if (contentArea) contentArea.classList.add('fade-in');
                
                setTimeout(() => {
                    sidebar.classList.remove('fade-in');
                    if (contentArea) contentArea.classList.remove('fade-in');
                }, 500);
            });
            
            updateURL(); // Update URL
            if (typeof _syncMobNavBars === 'function') _syncMobNavBars();
        }
        
        // Recursively expand all chapters with children
        function expandAllChapters(nodes) {
            nodes.forEach(node => {
                if (node.children && node.children.length > 0) {
                    openAccordionIds.add(node.id);
                    expandAllChapters(node.children);
                }
            });
        }

        function renderChapters() {
            const list = document.getElementById('chapter-list'); list.innerHTML = '';
            if(!currentSubject.chapters || currentSubject.chapters.length===0) document.getElementById('empty-chapters-msg').classList.remove('hidden');
            else {
                document.getElementById('empty-chapters-msg').classList.add('hidden');
                // Render all chapters
                currentSubject.chapters.forEach(node => list.appendChild(createChapterNode(node, 0)));
            }
            updateBulkActionBar('chapters'); lucide.createIcons();
        }
        
        // Find path from root to target node (returns array of parent IDs)
        function findPathToNode(nodes, targetId, path = []) {
            for (let node of nodes) {
                if (node.id === targetId) {
                    return path;
                }
                if (node.children && node.children.length > 0) {
                    const result = findPathToNode(node.children, targetId, [...path, node.id]);
                    if (result) return result;
                }
            }
            return null;
        }

        function createChapterNode(node, depth) {
            const div = document.createElement('div');
            const hasChildren = node.children && node.children.length > 0;
            const isOpen = openAccordionIds.has(node.id);
            const isSelected = selectedIds.has(node.id);
            const isActive = currentChapterNode && currentChapterNode.id === node.id;
            const padding = 0.5 + (depth * 1.2);

            const isCompleted = isChapterCompleted(currentClass.id, currentSubject.id, node.id);
            let checkbox = isEditMode 
                ? `<input type="checkbox" ${isSelected?'checked':''} class="mr-2 accent-indigo-600 h-4 w-4" onclick="toggleSelection('${node.id}'); renderChapters(); event.stopPropagation();">`
                : `<input type="checkbox" ${isCompleted?'checked':''} data-chapter-checkbox="${node.id}" class="mr-2 accent-indigo-600 h-4 w-4" onclick="toggleChapterCompletion('${node.id}'); event.stopPropagation();" title="সম্পন্ন চিহ্নিত করুন">`;
            
            div.innerHTML = `
            <div data-chapter-row="${node.id}" class="group flex items-center justify-between p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer mb-1 select-none transition-all ${isActive ? 'bg-gray-200 dark:bg-gray-700/80 shadow-md' : ''}" 
                 style="padding-left: ${padding}rem" onclick="clickChapter('${node.id}', event)">
                <div class="flex items-center gap-2 overflow-hidden w-full">
                    ${checkbox}
                    <i id="icon-${node.id}" data-lucide="${hasChildren ? 'chevron-right' : 'circle'}" class="h-4 w-4 ${isActive ? 'text-gray-700 dark:text-gray-200' : 'text-gray-400'} transition-transform ${hasChildren && isOpen ? 'rotate-90' : ''} ${!hasChildren ? 'h-1.5 w-1.5 mt-0.5 ml-1' : ''}"></i>
                    <span class="truncate text-sm font-medium ${isActive ? 'font-semibold text-gray-900 dark:text-white' : 'text-gray-700 dark:text-gray-300'}">${node.title}</span>
                </div>
            </div>
            <div id="acc-${node.id}" class="accordion-content ${isOpen ? 'open' : ''}"></div>`;

            if(isEditMode) {
                div.firstElementChild.draggable = true;
                div.firstElementChild.ondragstart = (e) => { dragSrcId = node.id; e.stopPropagation(); e.target.style.opacity = '0.5'; };
                div.firstElementChild.ondragend = (e) => { e.target.style.opacity = '1'; removeDragClasses(); };
                div.firstElementChild.ondragover = handleChapDragOver;
                div.firstElementChild.ondragleave = handleChapDragLeave;
                div.firstElementChild.ondrop = (e) => handleChapDrop(e, node.id);
            }

            const container = div.querySelector('.accordion-content');
            if(node.children) node.children.forEach(c => container.appendChild(createChapterNode(c, depth + 1)));
            return div;
        }

        function findNode(nodes, id) {
            for(let n of nodes) { if(n.id===id) return n; if(n.children) { const f = findNode(n.children, id); if(f) return f; } } return null;
        }
        function findParent(nodes, id) {
             for(let i=0; i<nodes.length; i++) {
                 if(nodes[i].id === id) return { p: nodes, i };
                 if(nodes[i].children) { const f = findParent(nodes[i].children, id); if(f) return f; }
             }
             return null;
        }

        function clickChapter(id, e, isAutoOpen = false) {
            if (e) e.stopPropagation();
            if(isEditMode && e && e.target && e.target.tagName === 'INPUT') return;
            const node = findNode(currentSubject.chapters, id);
            if (!node) return;
            _customSource = null; // নতুন chapter → custom source রিসেট

            if (studySessionStart) endStudySession();

            if(node.children && node.children.length > 0) {
                // Toggle accordion: update state AND DOM directly — no full re-render needed
                const el = document.getElementById(`acc-${id}`);
                const icon = document.getElementById(`icon-${id}`);
                if(openAccordionIds.has(id)) {
                    openAccordionIds.delete(id);
                    if (el) el.classList.remove('open');
                    if (icon) icon.classList.remove('rotate-90');
                } else {
                    openAccordionIds.add(id);
                    if (el) el.classList.add('open');
                    if (icon) icon.classList.add('rotate-90');
                }
                // Only update active highlighting, no full rebuild
                currentChapterNode = node;
                ensureContentStructure(currentChapterNode);
                document.getElementById('content-empty').classList.add('hidden');
                if (!isAutoOpen) {
                    // Update active highlight manually
                    document.querySelectorAll('[data-chapter-row]').forEach(el => {
                        el.classList.remove('bg-gray-200', 'dark:bg-gray-700/80', 'shadow-md');
                    });
                    const activeRow = document.querySelector(`[data-chapter-row="${id}"]`);
                    if (activeRow) activeRow.classList.add('bg-gray-200', 'dark:bg-gray-700/80', 'shadow-md');
                }
                switchTab(activeTab);
                return;
            }

            // Leaf node: full re-render for highlighting
            currentChapterNode = node;
            ensureContentStructure(currentChapterNode);
            document.getElementById('content-empty').classList.add('hidden');
            // Hide testpaper only if it belongs to a different chapter
            if (_testPaperChapterId && _testPaperChapterId !== node.id) {
                document.getElementById('qna-mcq-testpaper')?.classList.add('hidden');
            }

            if (!isAutoOpen) {
                renderChapters();
                const contentBody = document.getElementById('content-body');
                if (contentBody) contentBody.scrollTop = 0;
            }

            switchTab(activeTab);

            // On mobile, auto-hide sidebar only when selecting a leaf chapter (no children)
            if (!isAutoOpen && window.innerWidth < 1024 && !(node.children && node.children.length > 0)) {
                const sidebar = document.getElementById('reader-sidebar');
                const overlay = document.getElementById('sidebar-overlay');
                if (sidebar && !sidebar.classList.contains('-translate-x-full')) {
                    sidebar.classList.add('-translate-x-full');
                    sidebar.classList.remove('flex');
                    if (overlay) overlay.classList.add('hidden');
                }
            }

            // Save last chapter position (skip during auto-open to avoid overwriting)
            if (!isAutoOpen) {
                if (!lastReadPosition[currentClass.id]) lastReadPosition[currentClass.id] = {};
                lastReadPosition[currentClass.id][currentSubject.id] = id;
                localStorage.setItem('smartPathshala_lastRead', JSON.stringify(lastReadPosition));
            }
            
            // Update URL
            updateURL();
            
            // Start new study session
            startStudySession(currentSubject.id, id);
        }

        function handleChapDragOver(e) {
            e.preventDefault(); e.stopPropagation();
            const rect = e.currentTarget.getBoundingClientRect();
            const y = e.clientY - rect.top;
            removeDragClasses(e.currentTarget);
            const id = e.currentTarget.parentNode.querySelector('.accordion-content').id.replace('acc-', '');
            if(y > rect.height * 0.25 && y < rect.height * 0.75) {
                 e.currentTarget.classList.add('drag-over-middle');
                 if(!expandTimer) expandTimer = setTimeout(() => { if(document.querySelector('.drag-over-middle')) clickChapter(id); }, 800);
            } else if (y < rect.height * 0.25) e.currentTarget.classList.add('drag-over-top');
            else e.currentTarget.classList.add('drag-over-bottom');
        }
        function handleChapDragLeave(e) { removeDragClasses(e.currentTarget); clearTimeout(expandTimer); expandTimer = null; }
        function removeDragClasses(el) { if(el) el.classList.remove('drag-over-top', 'drag-over-bottom', 'drag-over-middle'); else document.querySelectorAll('.drag-over-top, .drag-over-bottom, .drag-over-middle').forEach(x => removeDragClasses(x)); }
        
        function handleChapDrop(e, targetId) {
            e.stopPropagation(); clearTimeout(expandTimer); removeDragClasses();
            if(dragSrcId === targetId) return;
            const srcNode = findNode(currentSubject.chapters, dragSrcId);
            if(isDescendant(srcNode, targetId)) { alert("Parent cannot be moved inside child."); return; }
            
            const srcInfo = findParent(currentSubject.chapters, dragSrcId);
            if(!srcInfo) return;
            const movedItem = srcInfo.p.splice(srcInfo.i, 1)[0];
            
            const rect = e.currentTarget.getBoundingClientRect();
            const y = e.clientY - rect.top;

            if (y > rect.height * 0.25 && y < rect.height * 0.75) {
                const tgtNode = findNode(currentSubject.chapters, targetId);
                if(!tgtNode.children) tgtNode.children = [];
                tgtNode.children.push(movedItem);
                openAccordionIds.add(targetId);
            } else {
                const tgtInfo = findParent(currentSubject.chapters, targetId);
                const pos = (y > rect.height * 0.75) ? tgtInfo.i + 1 : tgtInfo.i;
                tgtInfo.p.splice(pos, 0, movedItem);
            }
            saveData(); renderChapters();
        }
        function isDescendant(parent, childId) {
            if(!parent.children) return false;
            for(let c of parent.children) { if(c.id === childId) return true; if(isDescendant(c, childId)) return true; }
            return false;
        }

