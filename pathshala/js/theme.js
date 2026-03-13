    // ============================================================
    // CUSTOM THEME / COLOR SYSTEM
    // ============================================================
    const COLOR_THEMES = ['indigo','rose','emerald','amber','sky','purple'];

    function applyColorTheme(theme) {
        COLOR_THEMES.forEach(t => document.documentElement.classList.remove('theme-' + t));
        if (theme && theme !== 'indigo') {
            document.documentElement.classList.add('theme-' + theme);
        }
        localStorage.setItem('sp_color_theme', theme || 'indigo');
        // highlight active
        document.querySelectorAll('.theme-btn').forEach(b => {
            b.classList.toggle('ring-2', b.dataset.theme === theme);
            b.classList.toggle('ring-offset-2', b.dataset.theme === theme);
        });
        closeModal('modal-theme-picker');
    }

    function openThemePicker() {
        const saved = localStorage.getItem('sp_color_theme') || 'indigo';
        document.querySelectorAll('.theme-btn').forEach(b => {
            b.classList.toggle('ring-2', b.dataset.theme === saved);
            b.classList.toggle('ring-offset-2', b.dataset.theme === saved);
        });
        openModal('modal-theme-picker');
    }

    function initColorTheme() {
        const saved = localStorage.getItem('sp_color_theme') || 'indigo';
        COLOR_THEMES.forEach(t => document.documentElement.classList.remove('theme-' + t));
        if (saved !== 'indigo') document.documentElement.classList.add('theme-' + saved);
    }
