'use strict';

(function () {
    const BUTTON_ID = 'personal-navigation-trigger';
    const MODAL_ID = 'personal-navigation-modal';
    const THEME_LABELS = ['עיצובים', 'themes', 'theme'];
    let api = null;
    let items = [];
    let saving = false;
    let saveAgain = false;

    function normalize(value) {
        return String(value || '').replace(/\s+/g, ' ').trim().toLocaleLowerCase();
    }

    function isThemeControl(element) {
        const text = normalize(element.textContent);
        const label = normalize(element.getAttribute('aria-label') ||
            element.getAttribute('title') || element.getAttribute('data-original-title'));
        return THEME_LABELS.some((value) =>
            text === normalize(value) || label === normalize(value));
    }

    function findThemeControl() {
        const candidates = document.querySelectorAll(
            '#header .dropdown-menu a, #header .dropdown-menu button, #header a, #header button, nav a, nav button'
        );
        return Array.from(candidates).find((element) =>
            !element.closest('#' + MODAL_ID) && isThemeControl(element));
    }

    function request(method, data, callback) {
        if (!api) {
            callback(new Error('NodeBB API is not ready'));
            return;
        }
        api[method]('/plugins/personal-navigation', data || {}, callback);
    }

    function make(tag, className, text) {
        const element = document.createElement(tag);
        if (className) element.className = className;
        if (text !== undefined) element.textContent = text;
        return element;
    }

    function status(message, isError) {
        const target = document.getElementById('pn-status');
        if (!target) return;
        target.textContent = message || '';
        target.classList.toggle('is-error', !!isError);
    }

    function saveItems() {
        if (saving) {
            saveAgain = true;
            return;
        }
        saving = true;
        status('שומר…');
        request('post', { items }, (err) => {
            saving = false;
            if (err) {
                status('השמירה נכשלה. נסה שוב.', true);
                return;
            }
            if (saveAgain) {
                saveAgain = false;
                saveItems();
                return;
            }
            status('השינויים נשמרו בחשבון שלך');
        });
    }

    function createId() {
        return 'pn-' + Date.now().toString(36) + '-' +
            Math.random().toString(36).slice(2, 9);
    }

    function discoverLinks() {
        const select = document.getElementById('pn-existing-link');
        if (!select) return;
        select.replaceChildren();
        const placeholder = make('option', '', 'בחר קישור קיים מהפורום…');
        placeholder.value = '';
        select.appendChild(placeholder);
        const seen = new Set();
        const anchors = document.querySelectorAll(
            '#header a[href], nav a[href], .navbar a[href], #sidebar a[href]'
        );
        Array.from(anchors).forEach((anchor) => {
            if (anchor.closest('#' + MODAL_ID) || anchor.id === BUTTON_ID) return;
            const label = normalize(anchor.textContent);
            const href = anchor.getAttribute('href');
            if (!label || !href || href === '#' || isThemeControl(anchor)) return;
            let absolute;
            try {
                absolute = new URL(href, window.location.origin);
            } catch (err) {
                return;
            }
            if (!['http:', 'https:'].includes(absolute.protocol)) return;
            const url = absolute.origin === window.location.origin ?
                absolute.pathname + absolute.search + absolute.hash : absolute.href;
            const key = label + '|' + url;
            if (seen.has(key)) return;
            seen.add(key);
            const option = make('option', '', anchor.textContent.trim().replace(/\s+/g, ' '));
            option.value = JSON.stringify({ label: option.textContent.slice(0, 60), url });
            select.appendChild(option);
        });
    }

    function renderShortcuts() {
        const area = document.getElementById('pn-shortcuts');
        if (!area) return;
        area.replaceChildren();
        const active = items.filter((item) => item.enabled !== false);
        if (!active.length) {
            area.appendChild(make('div', 'pn-empty pn-shortcuts-empty', 'אין כרגע קיצורי דרך פעילים.'));
            return;
        }
        active.forEach((item) => {
            const link = make('a', 'pn-shortcut', item.label);
            link.href = item.url;
            link.title = item.url;
            if (/^https?:\\/\\//i.test(item.url)) {
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
            }
            area.appendChild(link);
        });
    }

    function renderItems() {
        renderShortcuts();
        const list = document.getElementById('pn-items');
        if (!list) return;
        list.replaceChildren();
        if (!items.length) {
            list.appendChild(make('div', 'pn-empty', 'עדיין לא הוספת פריטים לתפריט.'));
        }
        items.forEach((item, index) => {
            const row = make('div', 'pn-item');
            const details = make('div', 'pn-item__details');
            details.append(make('strong', 'pn-item__title', item.label));
            details.append(make('span', 'pn-item__url', item.url));
            const actions = make('div', 'pn-item__actions');

            const enabled = make('input', 'pn-item__enabled');
            enabled.type = 'checkbox';
            enabled.checked = item.enabled !== false;
            enabled.setAttribute('aria-label', 'הצג פריט');
            enabled.addEventListener('change', () => {
                items[index].enabled = enabled.checked;
                saveItems();
            });

            const up = make('button', 'pn-small-button', '↑');
            up.type = 'button'; up.title = 'העבר למעלה'; up.disabled = index === 0;
            up.addEventListener('click', () => moveItem(index, -1));
            const down = make('button', 'pn-small-button', '↓');
            down.type = 'button'; down.title = 'העבר למטה'; down.disabled = index === items.length - 1;
            down.addEventListener('click', () => moveItem(index, 1));
            const remove = make('button', 'pn-small-button pn-remove', 'הסר');
            remove.type = 'button';
            remove.addEventListener('click', () => {
                items.splice(index, 1);
                renderItems();
                saveItems();
            });
            actions.append(enabled, up, down, remove);
            row.append(details, actions);
            list.appendChild(row);
        });
    }

    function moveItem(index, direction) {
        const target = index + direction;
        if (target < 0 || target >= items.length) return;
        [items[index], items[target]] = [items[target], items[index]];
        renderItems();
        saveItems();
    }

    function addItem(label, url) {
        label = String(label || '').trim().slice(0, 60);
        url = String(url || '').trim().slice(0, 2048);
        if (!label || !url) {
            status('יש למלא גם שם וגם כתובת.', true);
            return;
        }
        if (url.startsWith('//') || url.startsWith('\\\\')) {
            status('כתובת הקישור אינה תקינה.', true);
            return;
        }
        if (!url.startsWith('/')) {
            try {
                const parsed = new URL(url);
                if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error();
            } catch (err) {
                status('יש להזין קישור שמתחיל ב־https:// או ב־http://', true);
                return;
            }
        }
        if (items.length >= 50) {
            status('אפשר להוסיף עד 50 פריטים.', true);
            return;
        }
        items.push({ id: createId(), label, url, enabled: true });
        document.getElementById('pn-new-label').value = '';
        document.getElementById('pn-new-url').value = '';
        renderItems();
        saveItems();
    }

    function createModal() {
        if (document.getElementById(MODAL_ID)) return;
        const modal = make('div', 'pn-modal');
        modal.id = MODAL_ID;
        modal.setAttribute('aria-hidden', 'true');
        modal.innerHTML = `
            <div class="pn-modal__backdrop" data-pn-close></div>
            <section class="pn-modal__dialog" role="dialog" aria-modal="true"
                aria-labelledby="pn-modal-title" dir="rtl">
                <header class="pn-modal__header">
                    <div><h2 id="pn-modal-title">התפריט שלי</h2>
                    <p>ניהול קישורים וקיצורי דרך אישיים</p></div>
                    <button type="button" class="pn-modal__close" aria-label="סגירה" data-pn-close>&times;</button>
                </header>
                <div class="pn-modal__body">
                    <div class="pn-section-title">קיצורי הדרך שלך</div>
                    <p class="pn-help">לחיצה על קיצור דרך תפתח את הקישור. קישורים חיצוניים ייפתחו בכרטיסייה חדשה.</p>
                    <div id="pn-shortcuts" class="pn-shortcuts"></div>
                    <div class="pn-section-title pn-manage-title">ניהול הפריטים</div>
                    <p class="pn-help">כאן אפשר לשנות את הסדר, להסתיר פריט או להסיר אותו. השינויים נשמרים בחשבון שלך.</p>
                    <div id="pn-items" class="pn-items"></div>
                    <div class="pn-add-panel">
                        <div class="pn-section-title">הוספת קישור קיים מהפורום</div>
                        <div class="pn-add-row">
                            <select id="pn-existing-link" aria-label="קישור קיים"></select>
                            <button type="button" id="pn-add-existing" class="pn-primary">הוסף</button>
                        </div>
                        <div class="pn-section-title pn-custom-title">הוספת קישור חדש</div>
                        <label for="pn-new-label">שם שיוצג</label>
                        <input id="pn-new-label" type="text" maxlength="60" placeholder="לדוגמה: האתר שלי">
                        <label for="pn-new-url">כתובת הקישור</label>
                        <input id="pn-new-url" type="url" maxlength="2048" placeholder="https://example.com או /recent">
                        <button type="button" id="pn-add-custom" class="pn-primary">הוסף לתפריט</button>
                    </div>
                    <div id="pn-status" class="pn-status" role="status" aria-live="polite"></div>
                </div>
                <footer class="pn-modal__footer">
                    <button type="button" class="pn-secondary" data-pn-close>סיום</button>
                </footer>
            </section>`;
        document.body.appendChild(modal);
        modal.addEventListener('click', (event) => {
            if (event.target.closest('[data-pn-close]')) closeModal();
        });
        modal.querySelector('#pn-add-existing').addEventListener('click', () => {
            const value = modal.querySelector('#pn-existing-link').value;
            if (!value) return;
            try {
                const link = JSON.parse(value);
                addItem(link.label, link.url);
            } catch (err) {
                status('לא ניתן להוסיף את הקישור שנבחר.', true);
            }
        });
        modal.querySelector('#pn-add-custom').addEventListener('click', () => {
            addItem(modal.querySelector('#pn-new-label').value,
                modal.querySelector('#pn-new-url').value);
        });
        modal.querySelector('#pn-new-url').addEventListener('keydown', (event) => {
            if (event.key === 'Enter') modal.querySelector('#pn-add-custom').click();
        });
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && modal.classList.contains('is-open')) closeModal();
        });
    }

    function openModal() {
        createModal();
        const modal = document.getElementById(MODAL_ID);
        modal.classList.add('is-open');
        modal.setAttribute('aria-hidden', 'false');
        document.body.classList.add('pn-modal-open');
        discoverLinks();
        renderItems();
        status('טוען את התפריט שלך…');
        request('get', {}, (err, response) => {
            if (err) {
                status('לא הצלחתי לטעון את התפריט. ודא שאתה מחובר.', true);
                return;
            }
            items = Array.isArray(response.items) ? response.items : [];
            renderItems();
            status(items.length ? 'התפריט נטען מהחשבון שלך.' : 'אפשר להתחיל להוסיף קישורים.');
        });
        modal.querySelector('.pn-modal__close').focus();
    }

    function closeModal() {
        const modal = document.getElementById(MODAL_ID);
        if (!modal) return;
        modal.classList.remove('is-open');
        modal.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('pn-modal-open');
    }

    function insertButton() {
        if (document.getElementById(BUTTON_ID)) return true;
        const themeControl = findThemeControl();
        if (!themeControl || !themeControl.parentElement) return false;
        const button = make('button');
        button.type = 'button';
        button.id = BUTTON_ID;
        button.className = themeControl.className || 'btn btn-link';
        button.setAttribute('aria-haspopup', 'dialog');
        button.setAttribute('aria-controls', MODAL_ID);
        button.innerHTML = '<i class="fa fa-list-ul" aria-hidden="true"></i> <span>התפריט שלי</span>';
        button.addEventListener('click', openModal);
        const themeItem = themeControl.closest('li, .dropdown-item, .list-group-item');
        if (themeItem && themeItem.parentElement) {
            const item = document.createElement(themeItem.tagName.toLowerCase());
            item.className = themeItem.className;
            item.appendChild(button);
            themeItem.parentElement.insertBefore(item, themeItem);
        } else {
            themeControl.parentElement.insertBefore(button, themeControl);
        }
        createModal();
        return true;
    }

    function start() {
        if (typeof require === 'function') {
            require(['api'], (apiModule) => { api = apiModule; });
        }
        insertButton();
        const observer = new MutationObserver(() => {
            if (!document.getElementById(BUTTON_ID)) insertButton();
        });
        observer.observe(document.body, { childList: true, subtree: true });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start, { once: true });
    } else {
        start();
    }
}());
