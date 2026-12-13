'use strict';

(function () {
    const BUTTON_ID = 'personal-navigation-trigger';
    const MODAL_ID = 'personal-navigation-modal';
    const THEME_LABELS = ['עיצובים', 'themes', 'theme'];

    function normalize(value) {
        return String(value || '').replace(/\\s+/g, ' ').trim().toLocaleLowerCase();
    }

    function isThemeControl(element) {
        const text = normalize(element.textContent);
        const label = normalize(
            element.getAttribute('aria-label') ||
            element.getAttribute('title') ||
            element.getAttribute('data-original-title')
        );

        return THEME_LABELS.some((labelText) =>
            text === normalize(labelText) || label === normalize(labelText)
        );
    }

    function findThemeControl() {
        const candidates = document.querySelectorAll(
            '#header .dropdown-menu a, #header .dropdown-menu button, ' +
            '#header a, #header button, nav a, nav button'
        );

        return Array.from(candidates).find((element) =>
            !element.closest('#' + MODAL_ID) &&
            isThemeControl(element)
        );
    }

    function createModal() {
        if (document.getElementById(MODAL_ID)) {
            return;
        }

        const modal = document.createElement('div');
        modal.id = MODAL_ID;
        modal.className = 'pn-modal';
        modal.setAttribute('aria-hidden', 'true');
        modal.innerHTML = `
            <div class="pn-modal__backdrop" data-pn-close></div>
            <section class="pn-modal__dialog" role="dialog" aria-modal="true"
                aria-labelledby="pn-modal-title" dir="rtl">
                <header class="pn-modal__header">
                    <div>
                        <h2 id="pn-modal-title">התפריט שלי</h2>
                        <p>התאמה אישית של קיצורי הדרך שלך</p>
                    </div>
                    <button type="button" class="pn-modal__close"
                        aria-label="סגירה" data-pn-close>&times;</button>
                </header>
                <div class="pn-modal__body">
                    <div class="pn-modal__empty-icon" aria-hidden="true">☷</div>
                    <h3>בקרוב אפשר יהיה להתאים את התפריט</h3>
                    <p>כאן נוכל להוסיף קישורים אישיים, לשנות את הסדר שלהם
                        ולבחור אילו פריטים יוצגו.</p>
                </div>
                <footer class="pn-modal__footer">
                    <button type="button" class="pn-modal__done" data-pn-close>סגירה</button>
                </footer>
            </section>
        `;

        document.body.appendChild(modal);

        modal.addEventListener('click', (event) => {
            if (event.target.closest('[data-pn-close]')) {
                closeModal();
            }
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && modal.classList.contains('is-open')) {
                closeModal();
            }
        });
    }

    function openModal() {
        createModal();
        const modal = document.getElementById(MODAL_ID);
        modal.classList.add('is-open');
        modal.setAttribute('aria-hidden', 'false');
        document.body.classList.add('pn-modal-open');
        modal.querySelector('[data-pn-close]').focus();
    }

    function closeModal() {
        const modal = document.getElementById(MODAL_ID);
        if (!modal) {
            return;
        }
        modal.classList.remove('is-open');
        modal.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('pn-modal-open');
    }

    function insertButton() {
        if (document.getElementById(BUTTON_ID)) {
            return true;
        }

        const themeControl = findThemeControl();
        if (!themeControl) {
            return false;
        }

        const button = document.createElement('button');
        button.type = 'button';
        button.id = BUTTON_ID;
        button.className = themeControl.className || 'btn btn-link';
        button.setAttribute('aria-haspopup', 'dialog');
        button.setAttribute('aria-controls', MODAL_ID);
        button.innerHTML = '<i class="fa fa-list-ul" aria-hidden="true"></i> <span>התפריט שלי</span>';
        button.addEventListener('click', openModal);

        // Keep the same menu/list structure and place the new item immediately
        // before the existing Themes/עיצובים control.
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
        insertButton();

        // NodeBB uses client-side page navigation; retry when header content changes.
        const observer = new MutationObserver(() => {
            if (!document.getElementById(BUTTON_ID)) {
                insertButton();
            }
        });

        observer.observe(document.body, { childList: true, subtree: true });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start, { once: true });
    } else {
        start();
    }
}());
