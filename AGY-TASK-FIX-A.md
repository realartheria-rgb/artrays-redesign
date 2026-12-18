# AGY-TASK-FIX-A — АртРэйс: устранение багов и уязвимостей (CSS + JS)

Каталог проекта: текущий (`--dir`).
Изменяй ТОЛЬКО два файла: **`styles.css`** и **`main.js`**.
Ниже — точный список правок. Ничего не добавляй сверх списка, ничего не переименовывай,
дизайн, вёрстку, копирайт и структуру файлов не меняй. После правок выполни самопроверку.

---

## ЧАСТЬ 1. `styles.css`

### 1.1 Новый токен цвета + исправление контраста (WCAG AA провален, проверено)

Причина: белый текст на `--accent: #ff4e16` даёт **3.31:1** (нужно 4.5:1) —
это `.wipe-btn` (все основные кнопки, 14–16px) и `.filter-pill.is-active` (14px).
`--text-5: #5c5c5c` даёт **2.85:1** на `#101010` и **2.94:1** на `#0b0b0b` —
это `.breadcrumbs__sep`, `.footer__bottom`, плейсхолдеры.
Яркий `--accent` нужен как ЦВЕТ ТЕКСТА на тёмном (там 5.76:1 — проходит),
поэтому вводится отдельный тёмный тон для заливок под белым текстом.

**Правка А** — в блоке `:root` сразу после строки `--accent-warm: #ff763b;` добавь:

```
  --accent-ink: #cc3c0e;
```

**Правка Б** — замени в `:root`:

```
  --text-5: #5c5c5c;
```
на
```
  --text-5: #8a8a8a;
```

**Правка В** — в правиле `.wipe-btn {` (примерно строка 342) замени
`background: var(--accent);` на `background: var(--accent-ink);`

**Правка Г** — в правиле `.wipe-btn--outline::before {` (строка 383) замени
`background: var(--accent);` на `background: var(--accent-ink);`

**Правка Д** — в правиле `.filter-pill.is-active {` (строка 1986) замени
`background: var(--accent);` и `border-color: var(--accent);`
на `background: var(--accent-ink);` и `border-color: var(--accent-ink);`

**Правка Е** — в правиле `.fly-pill:hover {` (строка 798) замени
`background: var(--accent);` на `background: var(--accent-ink);`

**Правка Ж** — в правиле `.cursor-badge {` (строка 86) замени
`background: var(--accent);` на `background: var(--accent-ink);`

НЕ трогай `--accent` там, где он используется как цвет текста/границы/линии
(`.kicker`, `.breadcrumbs__current`, `border-color`, `::after` и т.п.).

### 1.2 Скрытые панели попадали в Tab и читались скринридером (проверено)

Закрытые `.top-drawer`, `.mobile-drawer`, `.modal` имели только
`opacity:0` / `transform` и оставались `visibility: visible` → их ссылки и
поля формы были доступны с клавиатуры и видны скринридеру (30 фокусируемых
элементов в невидимых панелях). Фикс — `visibility` с задержкой, чтобы
анимация закрытия не обрезалась.

**1.2.1** В `.top-drawer {` (строка 430):
- добавь строку `visibility: hidden;` (после `pointer-events: none;`)
- замени `transition: transform 0.5s var(--ease), opacity 0.3s ease;`
  на `transition: transform 0.5s var(--ease), opacity 0.3s ease, visibility 0s linear 0.5s;`

В `.top-drawer.is-open {` (строка 446) замени целиком на:
```
.top-drawer.is-open { transform: translateY(0); opacity: 1; pointer-events: auto; visibility: visible; transition: transform 0.5s var(--ease), opacity 0.3s ease, visibility 0s linear 0s; }
```

**1.2.2** В `.mobile-drawer {` (строка 524):
- добавь `visibility: hidden;`
- замени `transition: transform 0.42s var(--ease);`
  на `transition: transform 0.42s var(--ease), visibility 0s linear 0.42s;`

В `.mobile-drawer.is-open {` (строка 543) замени целиком на:
```
.mobile-drawer.is-open { transform: translateX(0); visibility: visible; transition: transform 0.42s var(--ease), visibility 0s linear 0s; }
```

**1.2.3** В `.modal {` (строка 1718):
- добавь `visibility: hidden;` (после `pointer-events: none;`)
- замени `transition: opacity 0.28s ease;`
  на `transition: opacity 0.28s ease, visibility 0s linear 0.28s;`

В `.modal.is-open {` (строка 1733) замени целиком на:
```
.modal.is-open { opacity: 1; pointer-events: auto; visibility: visible; transition: opacity 0.28s ease, visibility 0s linear 0s; }
```

ВАЖНО: `visibility: hidden` НЕ ставь на `.drawer-backdrop` и НЕ ставь на
`.page-curtain`, `.cursor-badge`, `.dir-float-preview` — они и так скрыты и
не содержат фокусируемых элементов.

### 1.3 Стиль уведомления для `<noscript>`

В конец `styles.css` добавь:

```css
/* ==========================================================================
   No-JS fallback
   ========================================================================== */
.noscript-note {
  display: block;
  margin: 0 auto;
  max-width: var(--container);
  padding: 18px var(--pad);
  background: var(--bg-3);
  border-bottom: 1px solid var(--line);
  color: var(--text-2);
  font-size: 15px;
  text-align: center;
}
```

---

## ЧАСТЬ 2. `main.js`

### 2.1 XSS: пользовательский ввод попадает в `innerHTML` (КРИТИЧНО)

Строка ~621–623: `status.innerHTML = ... ${name} ... ${phone} ... ${topic} ...`
вставляет значения полей формы в HTML без экранирования. Поле «Имя» со значением
`<img src=x onerror=alert(1)>` исполняется. Плюс ломается на `&` и `<`.

**Шаг 1.** Сразу после строки `  'use strict';` и пустой строки добавь хелпер:

```js
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
```

**Шаг 2.** В блоке отправки формы (примерно строки 619–625) замени интерполяции:

```js
      if (status) {
        status.innerHTML = ok
          ? `Спасибо, <strong>${esc(name) || 'коллега'}</strong>! Заявка по теме «${esc(topic)}» отправлена на <strong>info@artrays.ru</strong>. Свяжемся с вами по номеру ${esc(phone)}.`
          : `Не удалось отправить автоматически. Откройте готовое письмо: <a href="${mailtoHref}" style="color:#ff763b;text-decoration:underline;">info@artrays.ru</a> или позвоните <a href="tel:+749

****5352" style="color:#ff763b;text-decoration:underline;">+7 495 532 53 52</a>.`;
        status.classList.add('is-visible');
      }
```
(заметь: в этом же блоке исправлен сломанный `tel:` — см. 2.5)

**Шаг 3.** В обработчике клика по `.plate[data-case-title]` (строки ~534–539) тоже
экранируй данные из `data-*` атрибутов:

```js
      caseModalBody.innerHTML =
        `<img src="${esc(img)}" alt="${esc(title)}" />` +
        `<p>${esc(scope)}</p>` +
        `<h4>Состав работ и инженерные решения</h4>` +
        `<ul>${points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` +
        `<button type="button" class="wipe-btn wipe-btn--lg" id="caseOrderBtn">Обсудить аналогичный объект →</button>`;
```

### 2.2 Зависание кнопки при недоступной сети

`fetch` без таймаута: если `formsubmit.co` не отвечает, кнопка навсегда
остаётся «Отправляем…» и заблокирована.

Замени блок (строки ~607–617):

```js
      let ok = false;
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 15000);
      try {
        const res = await fetch('https://formsubmit.co/ajax/info@artrays.ru', {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: payload,
          signal: ctrl.signal
        });
        ok = res.ok;
      } catch (_err) {
        ok = false;
      } finally {
        clearTimeout(timer);
      }
```

### 2.3 Спам-защита: поле-ловушка (honeypot)

Endpoint `formsubmit.co/ajax/info@artrays.ru` виден в исходнике, капча отключена
(`_captcha: false`) — на ящик можно слать что угодно.

Внутри обработчика `submit`, СРАЗУ после вычитки полей (после строки с
`const fileInput = ...`), добавь:

```js
      const honey = fd.get('_honey');
      if (honey && String(honey).trim() !== '') {
        form.reset();
        return;
      }
```

### 2.4 Доступность: фокус и подпись бургера

**2.4.1 Подпись бургера.** `aria-label` навсегда остаётся «Открыть меню», хотя
меню открыто. Добавь функцию и вызовы:

```js
  function syncBurgerLabel(open) {
    document.querySelectorAll('[data-drawer-toggle="mobile"]').forEach((b) => {
      b.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    });
  }
```
- в `closeAllDrawers()` перед `activeDrawer = null;` добавь `syncBurgerLabel(false);`
- в `openDrawer()` после `activeDrawer = name;` добавь `if (name === 'mobile') syncBurgerLabel(true);`

**2.4.2 Возврат фокуса.** Сейчас при закрытии дровера/модалки фокус теряется
(уходит в `<body>`), и Tab начинается с начала страницы.

- Объяви рядом с `let activeDrawer = null;`:
```js
  let lastFocused = null;
```
- В `closeAllDrawers()` в самом начале запоминай состояние и возвращай фокус ТОЛЬКО
  если что-то было открыто:
```js
  function closeAllDrawers() {
    const hadOpen = activeDrawer !== null;
    const restore = lastFocused;
    Object.values(drawers).forEach((el) => el && el.classList.remove('is-open'));
    document.querySelectorAll('[data-drawer-toggle]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
    if (backdrop) backdrop.classList.remove('is-open');
    if (header) header.classList.remove('drawer-open');
    document.body.classList.remove('no-scroll');
    syncBurgerLabel(false);
    activeDrawer = null;
    lastFocused = null;
    if (hadOpen && restore && document.contains(restore)) restore.focus();
  }
```
- В `openDrawer()` после строки `closeAllDrawers();` (второй вызов, идущий перед
  `const target = drawers[name];`) вставь `lastFocused = document.activeElement;`
  и после `activeDrawer = name;` — перевод фокуса внутрь панели:
```js
    const focusable = target.querySelector('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])');
    if (focusable) focusable.focus();
```
  ВАЖНО: `lastFocused` записывай ДО того, как `closeAllDrawers()` сбросит его
  в `null`, и не давай `closeAllDrawers()` затереть только что записанное значение:
  запись `lastFocused = document.activeElement;` должна идти ПОСЛЕ `closeAllDrawers();`.
- Для модалок аналогично: обяжи `let lastModalFocus = null;` рядом с `closeModals`;
  в `closeModals()` сохраняй/восстанавливай фокус по той же схеме
  (`hadOpen` = у любой модалки был класс `is-open`), а в обработчиках
  `[data-open-modal]` и клика по `.plate[...]` записывай `lastModalFocus = document.activeElement;`
  перед `m.classList.add('is-open')` и после — `m.querySelector('.modal__close')?.focus();`

### 2.5 Сломанная ссылка `tel:` (весь сайт)

Во всём `main.js` замени `tel:+749

****5352` на `tel:+749

****5352`.
(текст для человека `+7 495 532 53 52` НЕ меняй).

### 2.6 Перехват средней кнопки мыши при переходе между страницами

Обработчик клика по ссылке (строки ~99–106) вызывает `e.preventDefault()` без
проверки кнопки: средний клик (открыть в новой вкладке) блокируется и вместо
новой вкладки открывается текущая. Замени начало обработчика:

```js
      a.addEventListener('click', (e) => {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.defaultPrevented) return;
        e.preventDefault();
```

---

## САМОПРОВЕРКА (обязательно, выполни и приложи результат)

1. `node --check main.js` → должно быть `OK` (0 ошибок).
2. CSS: убедись, что в `styles.css` нет незакрытых скобок —
   `python3 -c "s=open('styles.css').read(); print('braces', s.count('{'), s.count('}'))"` → `{` и `}` равны.
3. `grep -n "var(--accent)" styles.css` → убедись, что в `background:` у
   `.wipe-btn`, `.filter-pill.is-active`, `.cursor-badge`, `.fly-pill:hover`,
   `.wipe-btn--outline::before` больше НЕТ `var(--accent)` (только `--accent-ink`).
4. `grep -c "visibility: hidden" styles.css` → должно стать ≥3 новых.
5. `grep -n "tel:" main.js` → все вхождения `+749

****5352`.
6. `grep -n "status.innerHTML" main.js` → в интерполяциях обязан быть `esc(`.
7. В отчёте укажи: файл:строка каждой правки и вывод проверок.

НЕ меняй: разметку HTML, порядок секций, тексты, изображения, другие CSS-свойства,
а также файлы `*.html`. Их правит отдельный заход.
