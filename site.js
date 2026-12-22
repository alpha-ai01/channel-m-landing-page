(() => {
    const root = document.documentElement;
    const themeColor = document.querySelector('meta[name="theme-color"]');
    const menuToggle = document.querySelector('.menu-toggle');
    const menu = document.querySelector('.mobile-menu');
    const languageButtons = document.querySelectorAll('[data-language], [data-language-button]');
    const themeButtons = document.querySelectorAll('[data-theme-toggle]');
    const saved = (key, value) => {
        try {
            if (value === undefined) return localStorage.getItem(key);
            localStorage.setItem(key, value);
            return value;
        } catch (error) {
            console.warn(`Unable to access the ${key} preference.`, error);
            return null;
        }
    };
    const language = saved('language') === 'en' ? 'en' : 'th';

    function setTheme(theme) {
        const selected = theme === 'dark' ? 'dark' : 'light';
        root.dataset.theme = selected;
        if (themeColor) themeColor.content = selected === 'dark' ? '#101827' : '#f3f7fb';
        themeButtons.forEach(button => {
            button.setAttribute('aria-pressed', String(selected === 'dark'));
            button.setAttribute('aria-label', selected === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
            button.textContent = selected === 'dark' ? '☀' : '☾';
        });
        saved('theme', selected);
    }

    function setLanguage(selectedLanguage) {
        const selected = selectedLanguage === 'en' ? 'en' : 'th';
        root.lang = selected;
        document.querySelectorAll('[data-th][data-en]').forEach(element => {
            element.textContent = element.dataset[selected];
        });
        document.querySelectorAll('[data-language-content]').forEach(element => {
            element.hidden = element.dataset.languageContent !== selected;
        });
        languageButtons.forEach(button => {
            button.setAttribute('aria-pressed', String((button.dataset.language || button.dataset.languageButton) === selected));
        });
        saved('language', selected);
    }

    setTheme(saved('theme'));
    setLanguage(language);
    themeButtons.forEach(button => button.addEventListener('click', () => {
        setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
    }));
    languageButtons.forEach(button => button.addEventListener('click', () => {
        setLanguage(button.dataset.language || button.dataset.languageButton);
    }));
    if (menuToggle && menu) {
        menuToggle.addEventListener('click', () => {
            const isOpen = menu.dataset.open === 'true';
            menu.dataset.open = String(!isOpen);
            menuToggle.setAttribute('aria-expanded', String(!isOpen));
        });
        menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
            menu.dataset.open = 'false';
            menuToggle.setAttribute('aria-expanded', 'false');
        }));
    }

    const year = document.getElementById('current-year');
    if (year) year.textContent = String(new Date().getFullYear());

    const chatPanel = document.getElementById('chat-panel');
    const chatToggle = document.getElementById('chat-toggle');
    const chatClose = document.getElementById('chat-close');
    const chatForm = document.getElementById('chat-form');
    const chatInput = document.getElementById('chat-input');
    const chatMessages = document.getElementById('chat-messages');
    if (!chatPanel || !chatToggle || !chatForm || !chatInput || !chatMessages) return;

    const endpoint = 'https://techsmartfix-ai-landing.onrender.com/api/demo-chat';
    const history = [];

    function appendMessage(text, type = '') {
        const message = document.createElement('p');
        message.className = `chat-message ${type}`.trim();
        message.textContent = text;
        chatMessages.append(message);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function toggleChat(open) {
        chatPanel.hidden = !open;
        chatToggle.setAttribute('aria-expanded', String(open));
        if (open) chatInput.focus();
    }

    chatToggle.addEventListener('click', () => toggleChat(chatPanel.hidden));
    chatClose?.addEventListener('click', () => toggleChat(false));
    chatForm.addEventListener('submit', async event => {
        event.preventDefault();
        const message = chatInput.value.trim();
        if (!message) {
            chatInput.focus();
            return;
        }
        appendMessage(message, 'user');
        chatInput.value = '';
        const submit = chatForm.querySelector('button[type="submit"]');
        submit.disabled = true;
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 15000);
        try {
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify({ message, history }),
                signal: controller.signal
            });
            if (!response.ok) throw new Error(`Chat service returned HTTP ${response.status}.`);
            const data = await response.json();
            const reply = data && (data.reply || data.answer || data.response || data.message);
            if (typeof reply !== 'string' || !reply.trim()) throw new TypeError('Chat service returned an empty reply.');
            appendMessage(reply.trim());
            history.push({ role: 'user', text: message }, { role: 'model', text: reply.trim() });
            if (history.length > 12) history.splice(0, history.length - 12);
        } catch (error) {
            console.error('[Channel M AI] Unable to complete chat request.', { endpoint }, error);
            appendMessage(
                error.name === 'AbortError'
                    ? 'ระบบแชทใช้เวลานานเกินไป กรุณาลองใหม่อีกครั้ง'
                    : 'ขณะนี้ระบบแชทไม่พร้อมใช้งาน กรุณาลองใหม่ภายหลัง',
                'error'
            );
        } finally {
            clearTimeout(timeout);
            submit.disabled = false;
            chatInput.focus();
        }
    });

    const activityGrid = document.getElementById('activity-grid');
    const activityError = document.getElementById('activity-error');
    if (activityGrid && activityError) {
        fetch('data/posts.json')
            .then(response => {
                if (!response.ok) throw new Error(`Activity board request failed with HTTP ${response.status}.`);
                return response.json();
            })
            .then(posts => {
                if (!Array.isArray(posts)) throw new TypeError('Activity board data must be an array.');
                posts.forEach(post => {
                    const article = document.createElement('article');
                    article.className = 'card';
                    const title = document.createElement('h3');
                    title.textContent = post[`title_${root.lang}`] || post.title_th || '';
                    const excerpt = document.createElement('p');
                    excerpt.textContent = post[`excerpt_${root.lang}`] || post.excerpt_th || '';
                    const date = document.createElement('p');
                    date.className = 'muted';
                    date.textContent = post.date || '';
                    article.append(title, excerpt, date);
                    activityGrid.append(article);
                });
            })
            .catch(error => {
                console.error('[Channel M] Unable to load the activity board.', error);
                activityError.hidden = false;
            });
    }
})();
