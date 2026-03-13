        // --- CHART RENDERING FUNCTIONS ---
        let charts = {}; // Store chart instances
        
        function destroyCharts() {
            for (let key in charts) {
                if (charts[key]) {
                    charts[key].destroy();
                    delete charts[key];
                }
            }
        }
        
        function renderWeeklyChart() {
            const ctx = document.getElementById('weeklyChart');
            if (!ctx) return;
            
            // Get last 7 days data
            const days = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];
            const today = new Date();
            const labels = [];
            const data = [];
            
            for (let i = 6; i >= 0; i--) {
                const date = new Date(today);
                date.setDate(date.getDate() - i);
                const dateStr = date.toDateString();
                labels.push(days[date.getDay()]);
                
                let dayMinutes = 0;
                statsData.sessionsLog.forEach(session => {
                    if (new Date(session.date).toDateString() === dateStr) {
                        dayMinutes += Math.round(session.duration / 60);
                    }
                });
                
                // Include current session if it's today - Use float for real-time visual
                if (i === 0 && studySessionStart && currentStudySubject) {
                    const currentDuration = (Date.now() - studySessionStart) / 60000; // minutes (float)
                    dayMinutes += currentDuration;
                }
                
                data.push(dayMinutes);
            }
            
            if (charts.weekly) charts.weekly.destroy();
            charts.weekly = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: labels,
                    datasets: [{
                        label: 'মিনিট',
                        data: data,
                        backgroundColor: 'rgba(99, 102, 241, 0.7)',
                        borderColor: 'rgba(99, 102, 241, 1)',
                        borderWidth: 1,
                        borderRadius: 6
                    }]
                },
                options: {
                    responsive: true,
                    animation: false,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            backgroundColor: 'rgba(0, 0, 0, 0.8)',
                            padding: 10,
                            borderRadius: 6,
                            callbacks: {
                                label: (context) => `${Math.round(context.parsed.y)} মিনিট`
                            }
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            suggestedMax: 5,
                            ticks: { color: getComputedStyle(document.documentElement).getPropertyValue('color') || '#6b7280' }
                        },
                        x: {
                            ticks: { color: getComputedStyle(document.documentElement).getPropertyValue('color') || '#6b7280' }
                        }
                    }
                }
            });
        }
        
        function renderSubjectChart() {
            const ctx = document.getElementById('subjectChart');
            if (!ctx || !currentClass) return;
            
            const subjects = subjectsData[currentClass.id] || [];
            const labels = [];
            const data = [];
            const colors = [
                'rgba(99, 102, 241, 0.7)',   // Indigo
                'rgba(16, 185, 129, 0.7)',   // Green
                'rgba(249, 115, 22, 0.7)',   // Orange
                'rgba(168, 85, 247, 0.7)',   // Purple
                'rgba(236, 72, 153, 0.7)',   // Pink
                'rgba(59, 130, 246, 0.7)',   // Blue
                'rgba(245, 158, 11, 0.7)',   // Amber
                'rgba(239, 68, 68, 0.7)'     // Red
            ];
            
            subjects.forEach((sub, idx) => {
                const key = `${currentClass.id}_${sub.id}`;
                let minutes = Math.round((statsData.studyTime[key] || 0) / 60);

                // Add current session if applicable
                if (studySessionStart && currentStudySubject === sub.id) {
                     minutes += Math.round((Date.now() - studySessionStart) / 60000);
                }

                if (minutes > 0) {
                    labels.push(sub.name.length > 15 ? sub.name.substring(0, 15) + '...' : sub.name);
                    data.push(minutes);
                }
            });
            
            if (data.length === 0) {
                ctx.parentElement.innerHTML = '<p class="text-sm text-gray-500 text-center py-8">এখনও কোনো ডাটা নেই</p>';
                return;
            }
            
            if (charts.subject) charts.subject.destroy();
            charts.subject = new Chart(ctx, {
                type: 'doughnut',
                data: {
                    labels: labels,
                    datasets: [{
                        data: data,
                        backgroundColor: colors.slice(0, data.length),
                        borderWidth: 2,
                        borderColor: '#ffffff'
                    }]
                },
                options: {
                    responsive: true,
                    animation: false,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: {
                                boxWidth: 12,
                                padding: 8,
                                font: { size: 10 },
                                color: getComputedStyle(document.documentElement).getPropertyValue('color') || '#6b7280'
                            }
                        },
                        tooltip: {
                            backgroundColor: 'rgba(0, 0, 0, 0.8)',
                            padding: 10,
                            borderRadius: 6,
                            callbacks: {
                                label: (context) => {
                                    const label = context.label || '';
                                    const value = context.parsed || 0;
                                    const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                    const percentage = Math.round((value / total) * 100);
                                    return `${label}: ${value}মি (${percentage}%)`;
                                }
                            }
                        }
                    }
                }
            });
        }
        
        // --- MONTHLY CHART LOGIC (MOVED OUTSIDE) ---
        let dayViewOffset = 0; // Track which 30-day period we're viewing

        function renderMonthlyChart(offset = 0) {
            const ctx = document.getElementById('monthlyChart');
            if (!ctx) return;
            
            // Get 30 days data with offset
            const today = new Date();
            const labels = [];
            const data = [];
            
            // Calculate start day based on offset
            const startDayOffset = offset * 30;
            
            for (let i = 29; i >= 0; i--) {
                const date = new Date(today);
                date.setDate(date.getDate() - i - startDayOffset);
                const dateStr = date.toDateString();
                const dayMonth = `${date.getDate()}/${date.getMonth() + 1}`;
                labels.push(dayMonth);
                
                let dayMinutes = 0;
                statsData.sessionsLog.forEach(session => {
                    if (new Date(session.date).toDateString() === dateStr) {
                        dayMinutes += Math.round(session.duration / 60);
                    }
                });
                
                // Include current session if it's today and offset is 0
                // Use float to show incremental progress
                if (offset === 0 && i === 0 && studySessionStart && currentStudySubject) {
                    const currentDuration = (Date.now() - studySessionStart) / 60000; // minutes (float)
                    dayMinutes += currentDuration;
                }
                
                data.push(dayMinutes);
            }
            
            // Update label
            const labelEl = document.getElementById('monthViewLabel');
            if (labelEl) {
                if (offset === 0) {
                    labelEl.innerText = 'শেষ ৩০ দিন';
                } else {
                    const endDate = new Date(today);
                    endDate.setDate(endDate.getDate() - startDayOffset);
                    const startDate = new Date(today);
                    startDate.setDate(startDate.getDate() - 29 - startDayOffset);
                    const months = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
                    labelEl.innerText = `${startDate.getDate()} ${months[startDate.getMonth()]} - ${endDate.getDate()} ${months[endDate.getMonth()]}`;
                }
            }
            
            if (charts.monthly) charts.monthly.destroy();
            
            try {
                charts.monthly = new Chart(ctx, {
                    type: 'bar',
                    data: {
                        labels: labels,
                        datasets: [{
                            label: 'মিনিট',
                            data: data,
                            backgroundColor: 'rgba(16, 185, 129, 0.7)',
                            borderColor: 'rgba(16, 185, 129, 1)',
                            borderWidth: 1,
                            borderRadius: 4
                        }]
                    },
                    options: {
                        responsive: true,
                        animation: false,
                        maintainAspectRatio: false,
                        plugins: {
                            legend: { display: false },
                            tooltip: {
                                backgroundColor: 'rgba(0, 0, 0, 0.8)',
                                padding: 10,
                                borderRadius: 6,
                                callbacks: {
                                    title: (items) => labels[items[0].dataIndex],
                                    label: (context) => `${Math.round(context.parsed.y)} মিনিট`
                                }
                            }
                        },
                        scales: {
                            y: {
                                beginAtZero: true,
                                suggestedMax: 5,
                                ticks: { 
                                    color: '#6b7280',
                                    font: { size: 10 }
                                }
                            },
                            x: {
                                ticks: { 
                                    color: '#6b7280',
                                    maxRotation: 45,
                                    minRotation: 45,
                                    font: { size: 8 }
                                }
                            }
                        }
                    }
                });
            } catch (error) {
                console.error('Error rendering monthly chart:', error);
            }
        }
        
        function changeMonthView(direction) {
            dayViewOffset += direction;
            if (dayViewOffset < 0) dayViewOffset = 0;
            renderMonthlyChart(dayViewOffset);
        }

        function renderTrendChart() {
            const ctx = document.getElementById('trendChart');
            if (!ctx) return;
            
            // Get last 14 days data
            const labels = [];
            const data = [];
            const today = new Date();
            
            for (let i = 13; i >= 0; i--) {
                const date = new Date(today);
                date.setDate(date.getDate() - i);
                const dateStr = date.toDateString();
                const dayMonth = `${date.getDate()}/${date.getMonth() + 1}`;
                labels.push(dayMonth);
                
                let dayMinutes = 0;
                statsData.sessionsLog.forEach(session => {
                    if (new Date(session.date).toDateString() === dateStr) {
                        dayMinutes += Math.round(session.duration / 60);
                    }
                });
                
                // Include current session if it's today
                if (i === 0 && studySessionStart && currentStudySubject) {
                    const currentDuration = (Date.now() - studySessionStart) / 60000; // minutes (float)
                    dayMinutes += currentDuration;
                }
                
                data.push(dayMinutes);
            }
            
            if (charts.trend) charts.trend.destroy();
            charts.trend = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: labels,
                    datasets: [{
                        label: 'মিনিট',
                        data: data,
                        borderColor: 'rgba(16, 185, 129, 1)',
                        backgroundColor: 'rgba(16, 185, 129, 0.1)',
                        borderWidth: 2,
                        tension: 0.4,
                        fill: true,
                        pointRadius: 3,
                        pointHoverRadius: 5,
                        pointBackgroundColor: 'rgba(16, 185, 129, 1)'
                    }]
                },
                options: {
                    responsive: true,
                    animation: false,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            backgroundColor: 'rgba(0, 0, 0, 0.8)',
                            padding: 10,
                            borderRadius: 6,
                            callbacks: {
                                title: (items) => `তারিখ: ${items[0].label}`,
                                label: (context) => `${Math.round(context.parsed.y)} মিনিট`
                            }
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            suggestedMax: 5,
                            ticks: { 
                                color: getComputedStyle(document.documentElement).getPropertyValue('color') || '#6b7280',
                                stepSize: 10
                            }
                        },
                        x: {
                            ticks: { 
                                color: getComputedStyle(document.documentElement).getPropertyValue('color') || '#6b7280',
                                maxRotation: 45,
                                minRotation: 45
                            }
                        }
                    }
                }
            });
        }

        // --- STUDY STATISTICS FUNCTIONS ---
        let studySessionStart = null;
        let currentStudySubject = null;
        let currentStudyChapter = null;
        let statsInterval = null; // Interval for real-time chart updates
        
        function startStudySession(subjectId, chapterId) {
            studySessionStart = Date.now();
            currentStudySubject = subjectId;
            currentStudyChapter = chapterId;
            updateStreak();
        }
        
        function endStudySession() {
            if (!studySessionStart || !currentStudySubject) return;
            
            const duration = Math.floor((Date.now() - studySessionStart) / 1000); // seconds
            const key = `${currentClass.id}_${currentStudySubject}`;
            
            if (!statsData.studyTime[key]) statsData.studyTime[key] = 0;
            statsData.studyTime[key] += duration;
            
            // Log session
            statsData.sessionsLog.push({
                date: new Date().toISOString(),
                classId: currentClass.id,
                subjectId: currentStudySubject,
                chapterId: currentStudyChapter,
                duration: duration
            });
            
            // Keep only last 100 sessions
            if (statsData.sessionsLog.length > 100) {
                statsData.sessionsLog = statsData.sessionsLog.slice(-100);
            }
            
            saveData();
            studySessionStart = null;
            currentStudySubject = null;
            currentStudyChapter = null;
        }
        
        function updateStreak() {
            const today = new Date().toDateString();
            const lastDate = statsData.streak.lastStudyDate;
            
            if (!lastDate) {
                // First time studying
                statsData.streak.current = 1;
                statsData.streak.best = 1;
                statsData.streak.lastStudyDate = today;
            } else if (lastDate === today) {
                // Already studied today
                return;
            } else {
                const lastStudyDate = new Date(lastDate);
                const todayDate = new Date(today);
                const diffDays = Math.floor((todayDate - lastStudyDate) / (1000 * 60 * 60 * 24));
                
                if (diffDays === 1) {
                    // Consecutive day
                    statsData.streak.current++;
                    if (statsData.streak.current > statsData.streak.best) {
                        statsData.streak.best = statsData.streak.current;
                    }
                } else {
                    // Streak broken
                    statsData.streak.current = 1;
                }
                statsData.streak.lastStudyDate = today;
            }
            saveData();
        }
        
        function getStudyTime(classId, subjectId) {
            const key = `${classId}_${subjectId}`;
            const seconds = statsData.studyTime[key] || 0;
            return formatTime(seconds);
        }
        
        function getTotalStudyTime() {
            let total = 0;
            for (let key in statsData.studyTime) {
                total += statsData.studyTime[key];
            }
            
            // Add current active session
            if (studySessionStart && currentStudySubject) {
                total += Math.floor((Date.now() - studySessionStart) / 1000);
            }
            
            return formatTime(total);
        }
        
        function formatTime(seconds) {
            const hours = Math.floor(seconds / 3600);
            const minutes = Math.floor((seconds % 3600) / 60);
            const secs = seconds % 60;
            
            if (hours > 0) {
                return minutes > 0 ? `${hours} ঘন্টা ${minutes} মিনিট` : `${hours} ঘন্টা`;
            } else if (minutes > 0) {
                return `${minutes} মিনিট`;
            } else {
                return `${secs} সেকেন্ড`;
            }
        }
        
        function getTodayStudyTime() {
            const today = new Date().toDateString();
            let todaySeconds = 0;
            
            statsData.sessionsLog.forEach(session => {
                const sessionDate = new Date(session.date).toDateString();
                if (sessionDate === today) {
                    todaySeconds += session.duration;
                }
            });
            
            // Include current ongoing session
            if (studySessionStart && currentStudySubject) {
                const currentDuration = Math.floor((Date.now() - studySessionStart) / 1000);
                todaySeconds += currentDuration;
            }
            
            return formatTime(todaySeconds);
        }
        
        function getWeeklyStats() {
            const now = new Date();
            const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
            let weeklySeconds = 0;
            let sessionCount = 0;
            
            statsData.sessionsLog.forEach(session => {
                const sessionDate = new Date(session.date);
                if (sessionDate >= weekAgo) {
                    weeklySeconds += session.duration;
                    sessionCount++;
                }
            });
            
            return {
                time: formatTime(weeklySeconds),
                sessions: sessionCount
            };
        }
        
        function renderChartsWrapper(isSubjectView = false) {
             // Refresh text stats
             const totalTimeEl = document.querySelector('#stats-modal-content .text-indigo-700');
             const todayTimeEl = document.querySelector('#stats-modal-content .text-green-700');
             if(totalTimeEl) totalTimeEl.innerText = getTotalStudyTime();
             if(todayTimeEl) todayTimeEl.innerText = getTodayStudyTime();

             // Refresh charts
             if (!isSubjectView) {
                renderWeeklyChart();
                if (currentClass) renderSubjectChart();
             }
             renderMonthlyChart(dayViewOffset);
             renderTrendChart();
        }

        function openStatsModal() {
            const totalTime = getTotalStudyTime();
            const todayTime = getTodayStudyTime();
            const weekStats = getWeeklyStats();
            const streak = statsData.streak;
            
            // Count completed chapters - ONLY from current class and NON-HIDDEN subjects
            let totalCompleted = 0;
            let completedChaptersList = [];
            
            if (currentClass) {
                const subjects = subjectsData[currentClass.id] || [];
                subjects.forEach(sub => {
                    // Skip hidden/optional subjects if not showing optional
                    if (sub.isOptional && !showOptional) return;
                    
                    if (progressData[currentClass.id] && progressData[currentClass.id][sub.id]) {
                        for (let chapterId in progressData[currentClass.id][sub.id]) {
                            if (progressData[currentClass.id][sub.id][chapterId]) {
                                totalCompleted++;
                                // Find chapter name
                                const chapter = findNode(sub.chapters, chapterId);
                                if (chapter) {
                                    completedChaptersList.push({
                                        subject: sub.name,
                                        chapter: chapter.title
                                    });
                                }
                            }
                        }
                    }
                });
            }
            
            // Build completed chapters list HTML
            let completedHTML = '';
            if (completedChaptersList.length > 0) {
                completedHTML = `
                    <div class="mt-3 max-h-40 overflow-y-auto space-y-1">
                        ${completedChaptersList.map(item => `
                            <div class="text-xs bg-purple-50 dark:bg-purple-900/20 px-2 py-1 rounded">
                                <span class="font-semibold text-purple-700 dark:text-purple-300">${item.subject}</span>
                                <span class="text-purple-600 dark:text-purple-400"> → ${item.chapter}</span>
                            </div>
                        `).join('')}
                    </div>`;
            }
            
            // Context-aware: If viewing a subject, show subject-specific stats
            const isSubjectView = currentSubject !== null;
            const contextTitle = isSubjectView 
                ? `${currentSubject.name} - পরিসংখ্যান`
                : 'পড়াশোনার পরিসংখ্যান';
            
            // Get subject-wise stats - EXCLUDE HIDDEN subjects
            let subjectStats = '';
            if (currentClass && !isSubjectView) {
                const subjects = subjectsData[currentClass.id] || [];
                subjects.forEach(sub => {
                    // Skip hidden subjects
                    if (sub.isOptional && !showOptional) return;
                    
                    const time = getStudyTime(currentClass.id, sub.id);
                    const progress = calculateProgress(currentClass.id, sub.id, sub.chapters);
                    
                    // Get completed chapters for this subject
                    let subChapters = [];
                    if (progressData[currentClass.id] && progressData[currentClass.id][sub.id]) {
                        for (let chapterId in progressData[currentClass.id][sub.id]) {
                            if (progressData[currentClass.id][sub.id][chapterId]) {
                                const chapter = findNode(sub.chapters, chapterId);
                                if (chapter) subChapters.push(chapter.title);
                            }
                        }
                    }
                    
                    const chaptersHTML = subChapters.length > 0 
                        ? `<div class="text-xs text-gray-500 dark:text-gray-400 mt-1">${subChapters.join(', ')}</div>`
                        : '';
                    
                    subjectStats += `
                        <div class="p-3 bg-gray-50 dark:bg-gray-800 rounded-xl mb-2">
                            <div class="flex justify-between items-center mb-1.5">
                                <span class="text-sm font-semibold text-gray-700 dark:text-gray-200">${sub.name}</span>
                                <div class="flex items-center gap-2">
                                    <span class="text-xs font-bold text-indigo-600 dark:text-indigo-400">${time}</span>
                                    <span class="text-xs px-1.5 py-0.5 rounded-full ${progress >= 80 ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300" : progress >= 40 ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300" : "bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400"}">${progress}%</span>
                                </div>
                            </div>
                            <div class="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5">
                                <div class="bg-indigo-500 h-1.5 rounded-full transition-all" style="width:${progress}%"></div>
                            </div>
                            ${chaptersHTML}
                        </div>`;
                });
            }
            
            // Chapter-wise stats if viewing a subject
            let chapterStats = '';
            if (isSubjectView) {
                const chapters = currentSubject.chapters || [];
                
                function buildChapterStats(nodes, depth = 0) {
                    let html = '';
                    nodes.forEach(node => {
                        const isCompleted = isChapterCompleted(currentClass.id, currentSubject.id, node.id);
                        const time = getChapterStudyTime(currentClass.id, currentSubject.id, node.id);
                        const indent = depth * 1.5;
                        
                        html += `
                            <div class="py-2 border-b border-gray-100 dark:border-gray-800" style="padding-left: ${indent}rem">
                                <div class="flex justify-between items-center">
                                    <div class="flex items-center gap-2">
                                        ${isCompleted ? '<i data-lucide="check-circle" class="h-4 w-4 text-green-500"></i>' : '<i data-lucide="circle" class="h-4 w-4 text-gray-300"></i>'}
                                        <span class="text-sm ${isCompleted ? 'font-semibold' : ''}">${node.title}</span>
                                    </div>
                                    <span class="text-xs text-gray-500">${time}</span>
                                </div>
                            </div>`;
                        
                        if (node.children && node.children.length > 0) {
                            html += buildChapterStats(node.children, depth + 1);
                        }
                    });
                    return html;
                }
                
                chapterStats = buildChapterStats(chapters);
            }
            
            // Duolingo-style streak calendar
            
            document.getElementById('stats-modal-content').innerHTML = `
                <div class="space-y-6">
                    <!-- Title -->
                    <h4 class="text-lg font-bold text-gray-800 dark:text-gray-200">${contextTitle}</h4>
                    
                    <!-- Overview Cards (Enhanced) -->
                    <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div class="relative overflow-hidden bg-gradient-to-br from-indigo-500 to-indigo-700 p-4 rounded-2xl text-white shadow-lg shadow-indigo-200/50 dark:shadow-none">
                            <div class="absolute -right-3 -top-3 w-16 h-16 bg-white/10 rounded-full"></div>
                            <div class="text-xs font-semibold opacity-80 mb-1">⏱ মোট সময়</div>
                            <div class="text-2xl font-black">${totalTime}</div>
                        </div>
                        <div class="relative overflow-hidden bg-gradient-to-br from-emerald-500 to-emerald-700 p-4 rounded-2xl text-white shadow-lg shadow-emerald-200/50 dark:shadow-none">
                            <div class="absolute -right-3 -top-3 w-16 h-16 bg-white/10 rounded-full"></div>
                            <div class="text-xs font-semibold opacity-80 mb-1">📅 আজকের পড়া</div>
                            <div class="text-2xl font-black">${todayTime}</div>
                        </div>
                        <div class="relative overflow-hidden bg-gradient-to-br from-orange-500 to-rose-600 p-4 rounded-2xl text-white shadow-lg shadow-orange-200/50 dark:shadow-none">
                            <div class="absolute -right-3 -top-3 w-16 h-16 bg-white/10 rounded-full"></div>
                            <div class="text-xs font-semibold opacity-80 mb-1">🔥 স্ট্রিক</div>
                            <div class="text-2xl font-black">${streak.current}<span class="text-sm font-normal"> দিন</span></div>
                            <div class="text-[10px] opacity-70 mt-0.5">সর্বোচ্চ ${streak.best} দিন</div>
                        </div>
                        <div class="relative overflow-hidden bg-gradient-to-br from-purple-500 to-purple-700 p-4 rounded-2xl text-white shadow-lg shadow-purple-200/50 dark:shadow-none cursor-pointer" onclick="toggleCompletedList()">
                            <div class="absolute -right-3 -top-3 w-16 h-16 bg-white/10 rounded-full"></div>
                            <div class="text-xs font-semibold opacity-80 mb-1">✅ সম্পন্ন</div>
                            <div class="text-2xl font-black">${totalCompleted}<span class="text-sm font-normal"> টি</span></div>
                            <div class="text-[10px] opacity-70 mt-0.5">বিস্তারিত দেখুন</div>
                        </div>
                    </div>
                    
                    <!-- Completed Chapters List (collapsible) -->
                    <div id="completed-list" class="hidden">
                        <h4 class="text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">সম্পন্ন অধ্যায়সমূহ</h4>
                        ${completedHTML || '<p class="text-sm text-gray-500">এখনও কোনো অধ্যায় সম্পন্ন হয়নি</p>'}
                    </div>
                    
                    
                    <!-- Charts Section -->
                    ${!isSubjectView ? `
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <!-- Weekly Activity Chart -->
                        <div class="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700">
                            <h4 class="text-sm font-bold text-gray-700 dark:text-gray-300 mb-3">সাপ্তাহিক কার্যকলাপ</h4>
                            <div style="position: relative; height: 200px;">
                                <canvas id="weeklyChart"></canvas>
                            </div>
                        </div>
                        
                        <!-- Subject Distribution Chart -->
                        ${currentClass ? `
                        <div class="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700">
                            <h4 class="text-sm font-bold text-gray-700 dark:text-gray-300 mb-3">বিষয়ভিত্তিক সময়</h4>
                            <div style="position: relative; height: 200px;">
                                <canvas id="subjectChart"></canvas>
                            </div>
                        </div>
                        ` : ''}
                    </div>
                    ` : ''}
                    
                    <!-- Monthly/Yearly View -->
                    <div class="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700">
                        <div class="flex justify-between items-center mb-3">
                            <h4 class="text-sm font-bold text-gray-700 dark:text-gray-300">৩০ দিনের পরিসংখ্যান</h4>
                            <div class="flex gap-2">
                                <button onclick="changeMonthView(-1)" class="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded text-xs hover:bg-gray-200 dark:hover:bg-gray-600">◀ আগে</button>
                                <span id="monthViewLabel" class="text-xs text-gray-600 dark:text-gray-400 px-2 py-1">শেষ ৩০ দিন</span>
                                <button onclick="changeMonthView(1)" class="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded text-xs hover:bg-gray-200 dark:hover:bg-gray-600">পরে ▶</button>
                            </div>
                        </div>
                        <div style="position: relative; height: 200px;">
                            <canvas id="monthlyChart"></canvas>
                        </div>
                    </div>
                    
                    <!-- Study Trend Chart -->
                    <div class="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700">
                        <h4 class="text-sm font-bold text-gray-700 dark:text-gray-300 mb-3">পড়াশোনার ধারা (শেষ ১৪ দিন)</h4>
                        <div style="position: relative; height: 180px;">
                            <canvas id="trendChart"></canvas>
                        </div>
                    </div>
                    
                    ${chapterStats ? `
                    <!-- Chapter-wise Stats (Subject View) -->
                    <div>
                        <h4 class="text-sm font-bold text-gray-700 dark:text-gray-300 mb-3">অধ্যায়ভিত্তিক পরিসংখ্যান</h4>
                        <div class="max-h-96 overflow-y-auto">
                            ${chapterStats}
                        </div>
                    </div>
                    ` : ''}
                    
                    ${subjectStats && !isSubjectView ? `
                    <!-- Subject-wise Stats -->
                    <div>
                        <h4 class="text-sm font-bold text-gray-700 dark:text-gray-300 mb-3">বিষয়ভিত্তিক পরিসংখ্যান</h4>
                        <div class="space-y-1 max-h-96 overflow-y-auto">
                            ${subjectStats}
                        </div>
                    </div>
                    ` : ''}
                </div>
            `;
            
            openModal('modal-stats');
            
            // Initial Render
            requestAnimationFrame(() => {
                setTimeout(() => {
                    renderChartsWrapper(isSubjectView);
                    lucide.createIcons();
                }, 300);
            });

            // Start Real-time Update Interval
            if(statsInterval) clearInterval(statsInterval);
            statsInterval = setInterval(() => {
                renderChartsWrapper(isSubjectView);
            }, 5000); // Update charts every 5 seconds
        }
        
        function toggleCompletedList() {
            const list = document.getElementById('completed-list');
            if (list) {
                list.classList.toggle('hidden');
            }
        }
        
        function getChapterStudyTime(classId, subjectId, chapterId) {
            let totalSeconds = 0;
            statsData.sessionsLog.forEach(session => {
                if (session.classId === classId && session.subjectId === subjectId && session.chapterId === chapterId) {
                    totalSeconds += session.duration;
                }
            });
            // Add current session if same chapter
            if(studySessionStart && currentStudyChapter === chapterId) {
                totalSeconds += Math.floor((Date.now() - studySessionStart) / 1000);
            }
            return formatTime(totalSeconds);
        }
        


        // --- PROGRESS TRACKING FUNCTIONS ---
        function toggleChapterCompletion(chapterId) {
            if (!progressData[currentClass.id]) progressData[currentClass.id] = {};
            if (!progressData[currentClass.id][currentSubject.id]) progressData[currentClass.id][currentSubject.id] = {};
            
            progressData[currentClass.id][currentSubject.id][chapterId] = !progressData[currentClass.id][currentSubject.id][chapterId];
            saveData();
            
            // Update UI
            const checkbox = document.querySelector(`[data-chapter-checkbox="${chapterId}"]`);
            if (checkbox) checkbox.checked = progressData[currentClass.id][currentSubject.id][chapterId];
            
            // Update progress bar in subject view if visible
            if (!document.getElementById('view-subjects').classList.contains('hidden')) {
                updateSubjectProgress(currentSubject.id);
            }
        }
        
        function isChapterCompleted(classId, subjectId, chapterId) {
            return progressData[classId]?.[subjectId]?.[chapterId] || false;
        }
        
        function calculateProgress(classId, subjectId, chapters) {
            if (!chapters || chapters.length === 0) return 0;
            
            let total = 0;
            let completed = 0;
            
            function countChapters(nodes) {
                nodes.forEach(node => {
                    total++;
                    if (isChapterCompleted(classId, subjectId, node.id)) completed++;
                    if (node.children && node.children.length > 0) countChapters(node.children);
                });
            }
            
            countChapters(chapters);
            return total > 0 ? Math.round((completed / total) * 100) : 0;
        }
        
        function updateSubjectProgress(subjectId) {
            const subject = subjectsData[currentClass.id].find(s => s.id === subjectId);
            if (!subject) return;
            
            const progress = calculateProgress(currentClass.id, subjectId, subject.chapters);
            const progressBar = document.querySelector(`[data-progress-bar="${subjectId}"]`);
            const progressText = document.querySelector(`[data-progress-text="${subjectId}"]`);
            
            if (progressBar) {
                progressBar.style.width = `${progress}%`;
                progressBar.className = `h-full rounded-full transition-all duration-300 ${progress === 100 ? 'bg-green-500' : 'bg-indigo-600'}`;
            }
            if (progressText) progressText.innerText = `${progress}%`;
        }

        // =============================================
        // SPLIT MODE — probe-based pixel-accurate pagination
        // =============================================
        let splitModeActive   = localStorage.getItem('splitMode') !== 'false'; // default: true
        let bookModeActive    = false; // true when split mode is actually rendered
        let bookPages         = [];
        let bookCurrentSpread = 0;
        let _bookRawHTML      = '';

        let _probeWidth    = 0;
        let _probeFontSize = '';
        let _probeLH       = '';

        function _syncProbeStyles() {
            const cs = getComputedStyle(document.documentElement);
            _probeFontSize = cs.getPropertyValue('--reader-font-size').trim()   || '1rem';
            _probeLH       = cs.getPropertyValue('--reader-line-height').trim() || '1.8';
        }

        function _probeHeight(html) {
            const probe = document.getElementById('book-measure-probe');
            if (!probe) return 0;
            probe.style.width = _probeWidth + 'px';
            probe.innerHTML = `<div class="prose dark:prose-invert max-w-none" style="font-size:${_probeFontSize};line-height:${_probeLH}">${html}</div>`;
            const h = probe.firstElementChild ? probe.firstElementChild.scrollHeight : probe.scrollHeight;
            probe.innerHTML = '';
            return h;
        }

        // Split one block across pages (sentence → word level)
        function _splitBlock(block, pages, curHTML, curH, pageH) {
            const tag      = (block.tagName || 'p').toLowerCase();
            const m        = block.outerHTML.match(/^<[a-z0-9]+([^>]*)>/i);
            const attrStr  = m ? m[1] : '';
            const inner    = block.innerHTML;
            const sentences = inner.match(/[^।。！？.!?\n]+[।。！？.!?\n]?/g) || [inner];

            let partHTML = '';

            for (const sentence of sentences) {
                const tryFull = curHTML + `<${tag}${attrStr}>${partHTML + sentence}</${tag}>`;
                if (_probeHeight(tryFull) <= pageH) {
                    partHTML += sentence;
                } else {
                    // Word-level split
                    const words = sentence.split(/(\s+)/);
                    for (const word of words) {
                        const tryW = curHTML + `<${tag}${attrStr}>${partHTML + word}</${tag}>`;
                        if (_probeHeight(tryW) <= pageH) {
                            partHTML += word;
                        } else {
                            if (partHTML.trim()) {
                                curHTML += `<${tag}${attrStr}>${partHTML}</${tag}>`;
                            }
                            pages.push(curHTML);
                            curHTML  = '';
                            curH     = 0;
                            partHTML = word;
                        }
                    }
                }
            }

            if (partHTML.trim()) {
                curHTML += `<${tag}${attrStr}>${partHTML}</${tag}>`;
                curH = _probeHeight(curHTML);
            }
            return { curHTML, curH };
        }

        // Main paginator
        function _paginateHTML(htmlContent, pageH) {
            const tmp    = document.createElement('div');
            tmp.innerHTML = htmlContent;
            const blocks  = Array.from(tmp.children);
            const pages   = [];
            let curHTML   = '';
            let curH      = 0;

            const SPLITTABLE = new Set(['p','h1','h2','h3','h4','h5','h6','li','blockquote','dt','dd']);

            function flushPage() {
                if (curHTML.trim()) pages.push(curHTML);
                curHTML = ''; curH = 0;
            }

            for (const block of blocks) {
                const outer  = block.outerHTML;
                const testH  = _probeHeight(curHTML + outer);

                if (testH <= pageH) {
                    curHTML += outer;
                    curH     = testH;
                    continue;
                }

                const tag = (block.tagName || '').toLowerCase();

                if (SPLITTABLE.has(tag)) {
                    const spaceLeft = pageH - curH;
                    const aloneH    = _probeHeight(outer);

                    if (spaceLeft < pageH * 0.12) {
                        // Almost full — flush first
                        flushPage();
                        if (aloneH <= pageH) {
                            curHTML = outer; curH = aloneH;
                        } else {
                            const r = _splitBlock(block, pages, '', 0, pageH);
                            curHTML = r.curHTML; curH = r.curH;
                        }
                    } else {
                        // Split across current page and next
                        const r = _splitBlock(block, pages, curHTML, curH, pageH);
                        curHTML = r.curHTML; curH = r.curH;
                    }
                } else {
                    // Non-splittable
                    flushPage();
                    const aloneH = _probeHeight(outer);
                    curHTML = outer; curH = aloneH;
                    if (aloneH > pageH) flushPage();
                }
            }

            flushPage();
            return pages.length ? pages : [''];
        }

        function renderBookSpread() {
            const total    = bookPages.length;
            const leftIdx  = bookCurrentSpread;
            const rightIdx = bookCurrentSpread + 1;

            const leftEl  = document.getElementById('book-left-content');
            const rightEl = document.getElementById('book-right-content');

            const styleStr = `font-size:${_probeFontSize};line-height:${_probeLH}`;
            leftEl.setAttribute('style',  styleStr);
            rightEl.setAttribute('style', styleStr);

            leftEl.innerHTML  = bookPages[leftIdx]  || '';
            const mobile   = _isMobile();
            rightEl.innerHTML = (!mobile && rightIdx < total) ? bookPages[rightIdx] : '';

            const chTitle = (currentChapterNode && currentChapterNode.title) ? currentChapterNode.title : '';
            document.getElementById('book-left-num').textContent  = chTitle ? `${chTitle}  —  ${leftIdx + 1} / ${total}` : `— ${leftIdx + 1} / ${total} —`;
            document.getElementById('book-right-num').textContent = (!mobile && rightIdx < total) ? `— ${rightIdx + 1} / ${total} —` : '';

            if (typeof lucide !== 'undefined') lucide.createIcons();
        }

        function _showBlankSplitPages() {
            const wrapper = document.getElementById('book-mode-wrapper');
            const leftEl  = document.getElementById('book-left-content');
            const rightEl = document.getElementById('book-right-content');
            const chTitle = (currentChapterNode && currentChapterNode.title) ? currentChapterNode.title : '';
            if (wrapper)  wrapper.classList.add('active');
            if (leftEl)   { leftEl.innerHTML = ''; leftEl.removeAttribute('style'); }
            if (rightEl)  { rightEl.innerHTML = ''; rightEl.removeAttribute('style'); }
            const leftNum  = document.getElementById('book-left-num');
            const rightNum = document.getElementById('book-right-num');
            if (leftNum)  leftNum.textContent  = chTitle || '';
            if (rightNum) rightNum.textContent = '';
        }

        function bookChangePage(dir) {
            const step = _pageStep();
            const next = bookCurrentSpread + dir * step;
            if (next < 0 || next >= bookPages.length) return;
            bookCurrentSpread = next;
            renderBookSpread();
        }

        // Returns true if mobile (single-page) mode
        function _isMobile() { return window.innerWidth <= 640; }

        // Page step: 1 on mobile (single page), 2 on desktop (spread)
        function _pageStep() { return _isMobile() ? 1 : 2; }

        // Mouse wheel page turning for book mode (desktop)
        (function() {
            let _lastWheelTime = 0;
            document.addEventListener('wheel', function(e) {
                if (!bookModeActive) return;
                const wrapper = document.getElementById('book-mode-wrapper');
                if (!wrapper || !wrapper.classList.contains('active')) return;
                if (!wrapper.contains(e.target)) return;
                e.preventDefault();
                const now = Date.now();
                if (now - _lastWheelTime < 80) return;
                _lastWheelTime = now;
                const dir = e.deltaY > 0 ? 1 : -1;
                const step = _pageStep();
                const next = bookCurrentSpread + dir * step;
                if (next < 0 || next >= bookPages.length) return;
                bookCurrentSpread = next;
                renderBookSpread();
            }, { passive: false });
        })();

        // Touch swipe page turning for book mode (mobile)
        (function() {
            let _touchStartX = 0;
            let _touchStartY = 0;
            document.addEventListener('touchstart', function(e) {
                if (!bookModeActive) return;
                _touchStartX = e.touches[0].clientX;
                _touchStartY = e.touches[0].clientY;
            }, { passive: true });
            document.addEventListener('touchend', function(e) {
                if (!bookModeActive) return;
                const wrapper = document.getElementById('book-mode-wrapper');
                if (!wrapper || !wrapper.classList.contains('active')) return;
                const dx = e.changedTouches[0].clientX - _touchStartX;
                const dy = e.changedTouches[0].clientY - _touchStartY;
                if (Math.abs(dx) < 40 || Math.abs(dy) > Math.abs(dx)) return; // not a horizontal swipe
                const dir = dx < 0 ? 1 : -1; // swipe left = next, swipe right = prev
                const step = _pageStep();
                const next = bookCurrentSpread + dir * step;
                if (next < 0 || next >= bookPages.length) return;
                bookCurrentSpread = next;
                renderBookSpread();
            }, { passive: true });
        })();

        // Direct activation — scrollView already hidden before calling
        function _activateBookModeNow() {
            const renderMd   = document.getElementById('render-markdown');
            const scrollView = document.getElementById('reader-scroll-view');
            const wrapper    = document.getElementById('book-mode-wrapper');
            const rawHTML    = renderMd ? renderMd.innerHTML : '';
            if (!rawHTML || !rawHTML.trim()) {
                if (scrollView) scrollView.style.display = '';
                return;
            }
            bookModeActive = true;
            _bookRawHTML   = rawHTML;
            if (scrollView) scrollView.style.display = 'none';
            if (wrapper)    wrapper.classList.add('active');
            requestAnimationFrame(() => requestAnimationFrame(() => {
                const contentArea = document.getElementById('book-left-content-area');
                if (!contentArea) return;
                const cs     = window.getComputedStyle(contentArea);
                const padTop = parseFloat(cs.paddingTop)    || 0;
                const padBot = parseFloat(cs.paddingBottom) || 0;
                const padL   = parseFloat(cs.paddingLeft)   || 0;
                const padR   = parseFloat(cs.paddingRight)  || 0;
                const pageH  = contentArea.clientHeight - padTop - padBot;
                _probeWidth  = contentArea.clientWidth  - padL   - padR;
                _syncProbeStyles();
                bookPages         = _paginateHTML(rawHTML, pageH);
                bookCurrentSpread = 0;
                renderBookSpread();
            }));
        }

        // =============================================
        // SPLIT MODE TOGGLE
        // =============================================

        function applySplitModeUI() {
            const badge  = document.getElementById('tools-split-mode-badge');
            if (splitModeActive) {
                if (badge) { badge.textContent = 'চালু'; badge.className = 'ml-auto text-xs px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 font-bold'; }
            } else {
                if (badge) { badge.textContent = 'বন্ধ'; badge.className = 'ml-auto text-xs px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400'; }
            }
        }

        function toggleSplitMode() {
            splitModeActive = !splitModeActive;
            localStorage.setItem('splitMode', splitModeActive);
            applySplitModeUI();
            if (activeTab === 'text' && currentChapterNode) {
                if (splitModeActive) {
                    _activateBookModeNow();
                } else {
                    deactivateBookModeIfActive();
                }
            }
        }

        function deactivateBookModeIfActive() {
            if (!bookModeActive) return;
            bookModeActive = false;
            bookPages = [];
            const renderMd = document.getElementById('render-markdown');
            const scrollView = document.getElementById('reader-scroll-view');
            const wrapper  = document.getElementById('book-mode-wrapper');
            if (renderMd)   renderMd.style.display = '';
            if (scrollView) scrollView.style.display = '';
            if (wrapper)    wrapper.classList.remove('active');
        }

        // Re-paginate on resize/font change
        function repaginateBookIfActive() {
            if (!bookModeActive || !_bookRawHTML) return;
            requestAnimationFrame(() => requestAnimationFrame(() => {
                const contentArea = document.getElementById('book-left-content-area');
                if (!contentArea) return;
                const cs     = window.getComputedStyle(contentArea);
                const padTop = parseFloat(cs.paddingTop) || 0;
                const padBot = parseFloat(cs.paddingBottom) || 0;
                const padL   = parseFloat(cs.paddingLeft) || 0;
                const padR   = parseFloat(cs.paddingRight) || 0;
                const pageH  = contentArea.clientHeight - padTop - padBot;
                _probeWidth  = contentArea.clientWidth  - padL   - padR;
                _syncProbeStyles();
                const prevLeft  = bookCurrentSpread;
                const prevTotal = bookPages.length;
                bookPages = _paginateHTML(_bookRawHTML, pageH);
                const ratio = prevTotal > 0 ? prevLeft / prevTotal : 0;
                let newLeft = Math.floor(ratio * bookPages.length);
                const step = (typeof _isMobile === "function" && _isMobile()) ? 1 : 2;
                if (step === 2 && newLeft % 2 !== 0) newLeft--;
                bookCurrentSpread = Math.max(0, Math.min(newLeft, bookPages.length - 1));
                renderBookSpread();
            }));
        }
