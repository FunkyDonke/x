        // --- NEW EXPORT/IMPORT FEATURES ---
        
        // Export as JSON File download
        function exportData() {
            const dataStr = JSON.stringify(subjectsData, null, 2);
            const blob = new Blob([dataStr], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            
            const a = document.createElement('a');
            a.href = url;
            const date = new Date().toISOString().split('T')[0];
            a.download = `smart_pathshala_backup_${date}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }

        // Import Backup JSON
        function importBackup(input) {
            if (input.files && input.files[0]) {
                const reader = new FileReader();
                reader.onload = function(e) {
                    try {
                        const importedData = JSON.parse(e.target.result);
                        // Basic validation
                        if (typeof importedData === 'object') {
                            if (confirm("বর্তমান ডাটা মুছে ব্যাকআপ রিস্টোর হবে। আপনি কি নিশ্চিত?")) {
                                subjectsData = importedData;
                                saveData();
                                alert("ডাটা সফলভাবে রিস্টোর হয়েছে!");
                                location.reload();
                            }
                        } else {
                            alert("ভুল ফাইল ফরম্যাট!");
                        }
                    } catch (err) {
                        alert("ব্যাকআপ ফাইল পড়া যায়নি: " + err.message);
                    }
                    // Reset input so same file can be selected again
                    input.value = '';
                };
                reader.readAsText(input.files[0]);
            }
        }


        // Sidebar Toggle Function
        function toggleSidebar() {
            const sidebar = document.getElementById('reader-sidebar');
            const overlay = document.getElementById('sidebar-overlay');
            const isMobile = window.innerWidth < 1024;
            
            if (isMobile) {
                const isOpen = !sidebar.classList.contains('-translate-x-full');
                if (isOpen) {
                    sidebar.classList.add('-translate-x-full');
                    sidebar.classList.remove('flex');
                    overlay.classList.add('hidden');
                } else {
                    sidebar.classList.remove('-translate-x-full');
                    sidebar.classList.add('flex');
                    overlay.classList.remove('hidden');
                }
            } else {
                // Desktop: collapse width to 0 — content fills the gap naturally
                const isHidden = sidebar.classList.contains('lg:w-0');
                const panels = document.getElementById('reader-panels');
                if (isHidden) {
                    sidebar.classList.remove('lg:w-0', 'lg:opacity-0', 'lg:pointer-events-none');
                    if (panels) panels.classList.add('lg:gap-6');
                    sessionStorage.removeItem('sidebarHidden');
                } else {
                    sidebar.classList.add('lg:w-0', 'lg:opacity-0', 'lg:pointer-events-none');
                    if (panels) panels.classList.remove('lg:gap-6');
                    sessionStorage.setItem('sidebarHidden', '1');
                }
            }
            
            setTimeout(() => lucide.createIcons(), 100);
        }
        
        // Auto-adjust sidebar on window resize
        window.addEventListener('resize', () => {
            const sidebar = document.getElementById('reader-sidebar');
            const overlay = document.getElementById('sidebar-overlay');
            const panels = document.getElementById('reader-panels');
            if (!sidebar) return;
            
            if (window.innerWidth >= 1024) {
                sidebar.classList.remove('-translate-x-full', 'flex');
                overlay.classList.add('hidden');
                if (sessionStorage.getItem('sidebarHidden')) {
                    sidebar.classList.add('lg:w-0', 'lg:opacity-0', 'lg:pointer-events-none');
                    if (panels) panels.classList.remove('lg:gap-6');
                } else {
                    sidebar.classList.remove('lg:w-0', 'lg:opacity-0', 'lg:pointer-events-none');
                    if (panels) panels.classList.add('lg:gap-6');
                }
            } else {
                sidebar.classList.add('-translate-x-full');
                sidebar.classList.remove('flex', 'lg:w-0', 'lg:opacity-0', 'lg:pointer-events-none');
                if (panels) panels.classList.add('lg:gap-6');
                overlay.classList.add('hidden');
            }
            // Repaginate book mode on resize
            if (bookModeActive) {
                clearTimeout(window._bookRepaginateTimer);
                window._bookRepaginateTimer = setTimeout(() => repaginateBookIfActive(), 200);
            }
        });

        window.onload = init;

        // URL Routing System with PERMANENT, universal links
        let isNavigating = false; // Prevent recursive calls
        
        function updateURL(skipHistory = false) {
            if (isNavigating) return;
            
            let hash = '#/';
            
            if (currentClass) {
                hash += currentClass.id; // Just the class number
                
                if (currentSubject) {
                    // Use subject ID directly (now they're already short!)
                    hash += '/' + currentSubject.id;
                    
                    if (currentChapterNode) {
                        // Use chapter ID directly
                        hash += '/' + currentChapterNode.id;
                    }
                }
            }
            
            // Update URL hash
            if (window.location.hash !== hash) {
                if (!skipHistory) {
                    window.location.hash = hash;
                } else {
                    history.replaceState(null, '', hash);
                }
            }
        }
        
        // Find subject by ID
        function findSubjectById(classId, subjectId) {
            const subjects = subjectsData[classId] || [];
            return subjects.find(s => s.id === subjectId);
        }
        
        // Find chapter by ID
        function findChapterById(nodes, chapterId) {
            for (let node of nodes) {
                if (node.id === chapterId) {
                    return node;
                }
                if (node.children && node.children.length > 0) {
                    const found = findChapterById(node.children, chapterId);
                    if (found) return found;
                }
            }
            return null;
        }
        
        // Restore state from URL hash
        function restoreFromURL() {
            if (isNavigating) return;
            isNavigating = true;
            
            try {
                const hash = window.location.hash.slice(1); // Remove #
                const parts = hash.split('/').filter(p => p);
                
                if (parts.length === 0) {
                    // Show class selection
                    currentClass = null;
                    currentSubject = null;
                    currentChapterNode = null;
                    hideAllViews();
                    document.getElementById('view-classes').classList.remove('hidden');
                    return;
                }
                
                // Parse class ID (supports both "Class8" and "8")
                const classIdStr = parts[0].replace('Class', '');
                const classId = parseInt(classIdStr);
                const subjectIdOrShort = parts[1];
                const chapterIdOrShort = parts[2];
                
                // Find class data
                const classes = [
                    { id: 6, name: 'ষষ্ঠ শ্রেণী' },
                    { id: 7, name: 'সপ্তম শ্রেণী' },
                    { id: 8, name: 'অষ্টম শ্রেণী' },
                    { id: 9, name: 'এসএসসি' },
                    { id: 11, name: 'এইচএসসি' }
                ];
                
                const foundClass = classes.find(c => c.id === classId);
                if (!foundClass) {
                    currentClass = null;
                    currentSubject = null;
                    currentChapterNode = null;
                    hideAllViews();
                    document.getElementById('view-classes').classList.remove('hidden');
                    return;
                }
                
                // Set class
                currentClass = { id: classId, name: foundClass.name };
                
                if (!subjectIdOrShort) {
                    // Just show subjects for this class
                    currentSubject = null;
                    currentChapterNode = null;
                    hideAllViews();
                    document.getElementById('view-subjects').classList.remove('hidden');
                    document.getElementById('selected-class-name').innerText = foundClass.name;
                    const gs = document.getElementById('group-selector-container');
                    if (classId === 9 || classId === 11) gs.classList.remove('hidden');
                    else gs.classList.add('hidden');
                    renderSubjects();
                    return;
                }
                
                // Find subject by ID
                const foundSubject = findSubjectById(classId, subjectIdOrShort);
                
                if (!foundSubject) {
                    // Subject not found, show subjects list
                    currentSubject = null;
                    currentChapterNode = null;
                    hideAllViews();
                    document.getElementById('view-subjects').classList.remove('hidden');
                    document.getElementById('selected-class-name').innerText = foundClass.name;
                    renderSubjects();
                    return;
                }
                
                currentSubject = foundSubject;
                
                // Open reader
                hideAllViews();
                document.getElementById('view-reader').classList.remove('hidden');
                
                if (chapterIdOrShort) {
                    // Find chapter by ID
                    const chapter = findChapterById(currentSubject.chapters, chapterIdOrShort);
                    
                    if (chapter) {
                        // Expand path to this chapter
                        const path = findPathToNode(currentSubject.chapters, chapter.id);
                        if (path) {
                            path.forEach(parentId => openAccordionIds.add(parentId));
                        }
                        
                        // Render the chapter tree with expanded path
                        renderChapters();
                        
                        // Open the chapter
                        clickChapter(chapter.id, null, true);
                        
                        // Scroll to the chapter in sidebar instantly
                        setTimeout(() => {
                            const chapterElement = document.querySelector(`[onclick*="clickChapter('${chapter.id}'"]`);
                            if (chapterElement) {
                                chapterElement.scrollIntoView({ behavior: 'instant', block: 'center' });
                            }
                        }, 100);
                    } else {
                        // Chapter not found, just show all chapters
                        expandAllChapters(currentSubject.chapters);
                        renderChapters();
                    }
                } else {
                    // No specific chapter, expand all and show empty state
                    expandAllChapters(currentSubject.chapters);
                    renderChapters();
                    document.getElementById('content-empty').classList.remove('hidden');
                }
            } finally {
                isNavigating = false;
            }
        }
        
        // Handle browser back/forward buttons
        window.addEventListener('hashchange', (event) => {
            if (!isNavigating) {
                restoreFromURL();
            }
        });
        
        // Initialize from URL on page load
        window.addEventListener('load', () => {
            if (window.location.hash && window.location.hash !== '#/' && window.location.hash !== '#') {
                restoreFromURL();
            }
        });


