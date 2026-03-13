        // --- DATA & INITIALIZATION ---
        // Mapping for Default Data Files in "index/" folder
        const DEFAULT_DATA_FILES = {
            6: 'index/class6.txt',
            7: 'index/class7.txt',
            8: 'index/class8.txt',
            9: 'index/ssc.txt',  // Class 9 (SSC)
            11: 'index/hsc.txt' // Class 11 (HSC)
        };

        let subjectsData = {};
        let currentClass = null;
        let progressData = JSON.parse(localStorage.getItem('smartPathshala_progress')) || {};
        let statsData = JSON.parse(localStorage.getItem('smartPathshala_stats')) || { studyTime: {}, streak: { current: 0, best: 0, lastStudyDate: null }, sessionsLog: [], goals: { daily: 30 } };
        let currentSubject = null;
        let currentChapterNode = null; 
        let activeTab = 'text'; 
        let qnaViewMode = 'list';
        let currentImageLayout = 'float';

        let currentGroup = 'science';
        let showOptional = false;
        let isEditMode = false;
        let dragSrcId = null;
        let expandTimer = null;
        let openAccordionIds = new Set();
        let lastReadPosition = JSON.parse(localStorage.getItem('smartPathshala_lastRead') || '{}');

        let selectedIds = new Set();
        let saveDataTimeout = null;
        
        // Smart ID Generation - creates SHORT, CONSISTENT IDs
        let idCounters = { subject: 0, chapter: 0 };
        
        // Simple hash function to create consistent short IDs from text
        function simpleHash(str) {
            let hash = 0;
            for (let i = 0; i < str.length; i++) {
                const char = str.charCodeAt(i);
                hash = ((hash << 5) - hash) + char;
                hash = hash & hash; // Convert to 32bit integer
            }
            // Convert to base36 and take first 6 characters
            return Math.abs(hash).toString(36).substring(0, 6);
        }
        
        function generateShortId(type, title = '', classId = null) {
            if (!title) {
                // Fallback to counter if no title
                if (type === 'subject') {
                    idCounters.subject++;
                    return 's' + idCounters.subject;
                } else {
                    idCounters.chapter++;
                    return 'c' + idCounters.chapter;
                }
            }
            
            // Create a deterministic ID from the title
            // This ensures the same title always gets the same ID
            const baseId = simpleHash(title);
            
            // Add class prefix for subjects to avoid conflicts across classes
            if (type === 'subject' && classId) {
                return 's' + classId + '_' + baseId;
            } else if (type === 'chapter') {
                return 'c' + baseId;
            }
            
            return baseId;
        }
        
        // Initialize counters from existing data
        function initializeIdCounters() {
            let maxSubjectNum = 0;
            let maxChapterNum = 0;
            
            // Check all subjects
            [6, 7, 8, 9, 11].forEach(classId => {
                const subjects = subjectsData[classId] || [];
                subjects.forEach(subject => {
                    // Extract number from IDs like "s5", "s10"
                    const match = subject.id.match(/^s(\d+)$/);
                    if (match) {
                        maxSubjectNum = Math.max(maxSubjectNum, parseInt(match[1]));
                    }
                    
                    // Check chapters
                    function checkChapters(nodes) {
                        if (!nodes) return;
                        nodes.forEach(node => {
                            const chMatch = node.id.match(/^c(\d+)$/);
                            if (chMatch) {
                                maxChapterNum = Math.max(maxChapterNum, parseInt(chMatch[1]));
                            }
                            if (node.children) checkChapters(node.children);
                        });
                    }
                    
                    if (subject.chapters) checkChapters(subject.chapters);
                });
            });
            
            idCounters.subject = maxSubjectNum;
            idCounters.chapter = maxChapterNum;
        }

        async function init() {
            // Check Local Storage
            const stored = localStorage.getItem('smartPathshalaData_v2') || localStorage.getItem('smartPathshalaData');
            
            if (stored) {
                // If data exists, load it
                subjectsData = JSON.parse(stored);
                // Ensure all keys exist
                [6,7,8,9,11].forEach(c => { if(!subjectsData[c]) subjectsData[c] = []; });
                initializeIdCounters(); // Initialize ID counters from existing data
                initUI();
            } else {
                // If NO data, Fetch Default from "index" folder
                await fetchDefaultData();
            }
        }

        async function fetchDefaultData() {
            const overlay = document.getElementById('auto-import-overlay');
            overlay.classList.remove('hidden');

            // Initialize structure
            subjectsData = {};
            [6,7,8,9,11].forEach(c => subjectsData[c] = []);

            try {
                const promises = Object.entries(DEFAULT_DATA_FILES).map(async ([classId, filePath]) => {
                    try {
                        const response = await fetch(filePath);
                        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
                        const text = await response.text();
                        // Import Logic (using shared logic with Bulk Import)
                        parseAndImportData(text, parseInt(classId), true); // true = include chapters
                        console.log(`Loaded ${filePath} for Class ${classId}`);
                    } catch (e) {
                        console.warn(`Failed to load default data for Class ${classId}:`, e);
                        // Optional: Create basic empty structure if fetch fails
                    }
                });

                await Promise.all(promises);
                saveData(); // Save fetched data to local storage
            } catch (err) {
                console.error("Global fetch error:", err);
            } finally {
                overlay.classList.add('hidden');
                initUI();
            }
        }

        function initUI() {
            renderClassCards();
            checkTheme();
            initColorTheme();
            // MA badge restore
            setTimeout(() => _updateMABadge(), 100);
            // Apply global book mode state on load
            applySplitModeUI();
            // Move tools-menu-panel to document.body so it escapes any overflow/visibility constraints
            const _toolsPanel = document.getElementById('tools-menu-panel');
            if (_toolsPanel && _toolsPanel.parentNode !== document.body) {
                document.body.appendChild(_toolsPanel);
            }
            // Same for subjects tools panel
            const _toolsPanelSubjects = document.getElementById('tools-menu-panel-subjects');
            if (_toolsPanelSubjects && _toolsPanelSubjects.parentNode !== document.body) {
                document.body.appendChild(_toolsPanelSubjects);
            }
            lucide.createIcons();
            updateMobileNav();
            
            // Load YouTube API
            if (!window.YT) {
                var tag = document.createElement('script');
                tag.src = "https://www.youtube.com/iframe_api";
                var firstScriptTag = document.getElementsByTagName('script')[0];
                firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
            }

            document.getElementById('input-content-text').addEventListener('input', function() {
                document.getElementById('preview-content-text').innerHTML = marked.parse(this.value);
            });
            
            // Custom Renderer
            const renderer = new marked.Renderer();
            renderer.image = function(href, title, text) {
                return `<img src="${href}" alt="${text}" title="${title || ''}" class="max-w-full h-auto rounded-lg shadow-md my-4 mx-auto block" onerror="this.style.display='none'; this.insertAdjacentHTML('afterend', '<p class=\\'text-red-400 text-xs italic text-center\\'>[ইমেজ লোড ব্যর্থ: সঠিক URL দিন]</p>')">`;
            };
            renderer.link = function(href, title, text) {
                return `<a href="${href}" title="${title || ''}" target="_blank" class="text-blue-600 hover:underline break-words">${text}</a>`;
            };
            renderer.table = function(header, body) {
                return `<div class="overflow-x-auto my-4 rounded-lg border border-gray-200 dark:border-gray-700"><table class="min-w-full divide-y divide-gray-200 dark:divide-gray-700"><thead class="bg-gray-50 dark:bg-gray-800">${header}</thead><tbody class="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">${body}</tbody></table></div>`;
            };

            marked.setOptions({
                renderer: renderer,
                gfm: true,
                breaks: true
            });
            
            // Debounced Save Helper
            window.debouncedSave = function() {
                if(saveDataTimeout) clearTimeout(saveDataTimeout);
                saveDataTimeout = setTimeout(() => {
                    saveData();
                }, 1000);
            };

            // Toggle PDF Sidebar
            document.getElementById('toggle-pdf-sidebar').onclick = function() {
                document.getElementById('pdf-sidebar').classList.toggle('hidden');
                document.getElementById('pdf-sidebar').classList.toggle('flex');
            }
        }

        function normalizeChapters(list) {
            if(!list) return [];
            return list.map(item => {
                const title = typeof item === 'string' ? item : item.title;
                const node = {
                    id: item.id || `ch_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
                    title: title,
                    children: typeof item === 'object' && item.children ? normalizeChapters(item.children) : [],
                    content: (typeof item === 'object' && item.content) ? item.content : { text: '', pdfUrl: '', pdfs: [], videos: [], qna: [], textUrl: '' }
                };
                return node;
            });
        }
        
        function ensureContentStructure(node) {
            if(!node.content) node.content = { text: '', pdfUrl: '', pdfs: [], videos: [], qna: [], textUrl: '' };
            if(!node.content.textUrl) node.content.textUrl = ''; 
            if(!node.content.pdfs) {
                node.content.pdfs = [];
                if(node.content.pdfUrl) {
                    node.content.pdfs.push({ title: 'মূল বই (Default)', url: node.content.pdfUrl });
                }
            }
            if(node.children) node.children.forEach(ensureContentStructure);
        }

        function saveData() { localStorage.setItem('smartPathshalaData_v2', JSON.stringify(subjectsData)); localStorage.setItem('smartPathshala_progress', JSON.stringify(progressData)); localStorage.setItem('smartPathshala_stats', JSON.stringify(statsData)); }
        
        // UPDATED: Reset now re-fetches default data
        function resetData() { 
            localStorage.removeItem('smartPathshalaData_v2'); 
            localStorage.removeItem('smartPathshalaData'); 
            location.reload(); 
        }

        // --- CORE PARSING LOGIC (Shared between Fetch & UI Import) ---
        function parseAndImportData(text, classId, includeChapters) {
            const lines = text.split('\n').filter(l => l.trim());
            
            // We need to fetch the existing array or create it if missing (for fetch logic)
            if(!subjectsData[classId]) subjectsData[classId] = [];

            let activeSubjects = []; // Holds references to currently created subjects
            
            const isJunior = [6, 7, 8].includes(classId);

            lines.forEach(line => {
                const trimmed = line.trim();
                
                // 1. Subject Definitions
                if (trimmed.startsWith('*') || (trimmed.startsWith('!') && !isJunior)) {
                    activeSubjects = []; // Reset active
                    
                    // Common Subjects (* or **)
                    if (trimmed.startsWith('*')) {
                        const isDouble = trimmed.startsWith('**');
                        const name = isDouble ? trimmed.substring(2).trim() : trimmed.substring(1).trim();
                        
                        if (name) {
                            const sub = {
                                id: generateShortId("subject", name, classId),
                                name: name,
                                desc: isDouble ? 'অপ্রয়োজনীয় (ঐচ্ছিক)' : 'আবশ্যিক',
                                icon: 'book',
                                group: 'common',
                                isOptional: isDouble,
                                isGroupOptional: false,
                                chapters: []
                            };
                            subjectsData[classId].push(sub);
                            activeSubjects.push(sub);
                        }
                    }
                    // Group Subjects (!1, !1*, etc)
                    else if (trimmed.startsWith('!') && !isJunior) {
                        const match = trimmed.match(/^!([123]+)(\*)?\s*(.*)/);
                        if (match) {
                            const groupsStr = match[1];
                            const isGroupOpt = !!match[2];
                            const name = match[3];
                            const groupMap = { '1': 'science', '2': 'arts', '3': 'commerce' };
                            
                            for (const char of groupsStr) {
                                const grp = groupMap[char];
                                if (grp && name) {
                                    const sub = {
                                        id: generateShortId("subject", name, classId),
                                        name: name,
                                        desc: isGroupOpt ? 'বিভাগীয় ঐচ্ছিক' : 'বিভাগীয়',
                                        icon: 'book',
                                        group: grp,
                                        isOptional: false,
                                        isGroupOptional: isGroupOpt,
                                        chapters: []
                                    };
                                    subjectsData[classId].push(sub);
                                    activeSubjects.push(sub);
                                }
                            }
                        }
                    }
                }
                // 2. Chapter Definitions
                else if (activeSubjects.length > 0 && includeChapters && (trimmed.startsWith('#') || trimmed.startsWith('-'))) {
                    let depth = -1;
                    let title = '';
                    if (trimmed.startsWith('#')) { depth = 0; title = trimmed.substring(1).trim(); }
                    else if (trimmed.startsWith('-')) {
                        const match = trimmed.match(/^(-+)\s*(.*)/);
                        if (match) { depth = match[1].length; title = match[2].trim(); }
                    }

                    if (depth > -1 && title) {
                        activeSubjects.forEach((sub) => {
                            const newNode = { 
                                id: generateShortId("chapter", title), 
                                title: title, 
                                children: [],
                                content: { text: '', pdfUrl: '', pdfs: [], videos: [], qna: [], textUrl: '' }
                            };
                            
                            if (!sub._importStack) sub._importStack = [];
                            const stack = sub._importStack;
                            
                            if (stack.length === 0) {
                                sub.chapters.push(newNode);
                                stack.push({ node: newNode, depth: depth });
                            } else {
                                while (stack.length > 0 && stack[stack.length - 1].depth >= depth) stack.pop();
                                if (stack.length > 0) stack[stack.length - 1].node.children.push(newNode);
                                else sub.chapters.push(newNode);
                                stack.push({ node: newNode, depth: depth });
                            }
                        });
                    }
                }
            });
            
            // Cleanup
            subjectsData[classId].forEach(s => delete s._importStack);
        }

