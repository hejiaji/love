const $ = selector => document.querySelector(selector);
const spread = $('.spread');
const painting = $('.landscape');
const copy = $('.copy');
const overview = $('#overview');
const motion = $('.motion');
const languageButton = $('.language');
const breeze = createBreeze($('canvas'));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const countFormat = new Intl.NumberFormat('en');
const languageKey = 'love.language';
const coverTitle = $('h1').innerHTML;
const captions = {
    together: { en: coverTitle, zh: coverTitle, suffix: 'days together', prefix: '在一起的第' },
    engagement: { en: '<span class="intro">Our</span>Engagement', zh: '订婚那天', suffix: 'days since we got engaged', prefix: '订婚至今' },
    marriage: { en: '<span class="intro">Our</span>Wedding', zh: '婚礼那天', suffix: 'days married', prefix: '结婚的第' },
    nolan: { suffix: 'days with us', prefix: '有你的第' },
    saiya: { suffix: 'days with us', prefix: '有你的第' }
};
let chinese;
let dateFormat;
let current = -1;

function preferredLanguage() {
    const requested = new URLSearchParams(location.search).get('lang');
    if (requested === 'zh' || requested === 'en') return requested;
    try {
        const saved = localStorage.getItem(languageKey);
        if (saved === 'zh' || saved === 'en') return saved;
    } catch { /* Storage may be disabled in a private browser or offline copy. */ }
    return /^zh\b/i.test(navigator.language) ? 'zh' : 'en';
}

// Keep the original English text alongside its translation, including nonvisual labels.
const translations = [];
for (const [source, attribute] of [
    ['data-zh', null], ['data-zh-label', 'aria-label'], ['data-zh-alt', 'alt'], ['data-zh-content', 'content']
]) {
    for (const element of document.querySelectorAll('[' + source + ']')) {
        const en = attribute ? element.getAttribute(attribute) : element.textContent;
        translations.push({ element, attribute, en, zh: element.getAttribute(source) });
    }
}

const moments = Array.from(document.querySelectorAll('.moments button'), (button, index) => {
    const { id } = button.dataset;
    const time = button.querySelector('time');
    const iso = time.dateTime;
    button.addEventListener('click', () => select(index));

    const row = document.createElement('button');
    row.type = 'button';
    row.dataset.id = id;
    row.innerHTML = '<span class="spot" aria-hidden="true"></span>' +
        '<span class="date-label"><span class="name"></span><time></time></span>' +
        '<span class="details"><strong></strong><small></small></span>';
    row.querySelector('time').dateTime = iso;
    row.addEventListener('click', () => {
        overview.close();
        select(index);
    });
    $('.dates').append(row);
    return { id, button, row, iso, time, shortDate: time.textContent, image: $('[data-scene="' + id + '"]') };
});

function setLanguage(language) {
    chinese = language === 'zh';
    document.documentElement.lang = chinese ? 'zh-Hans' : 'en';
    dateFormat = new Intl.DateTimeFormat(chinese ? 'zh-CN' : 'en-US', { dateStyle: 'long' });
    for (const { element, attribute, en, zh } of translations) {
        const value = chinese ? zh : en;
        if (attribute) element.setAttribute(attribute, value);
        else element.textContent = value;
    }
    languageButton.lang = chinese ? 'en' : 'zh-Hans';
    languageButton.textContent = chinese ? 'EN' : '中文';
    languageButton.title = chinese ? 'Switch to English' : '切换到中文';
    languageButton.setAttribute('aria-label', languageButton.title);
    $('.keepsake').title = $('.keepsake').getAttribute('aria-label');
    updateMotionLabel();
    for (const { button, row, time, iso, shortDate } of moments) {
        const name = button.querySelector('.name').textContent;
        const fullDate = dateFormat.format(new Date(iso + 'T00:00:00'));
        time.textContent = chinese ? iso.replaceAll('-', '.') : shortDate;
        button.setAttribute('aria-label', name + (chinese ? '，' : ', ') + fullDate);
        row.querySelector('.name').textContent = name;
        row.querySelector('time').textContent = fullDate;
    }
    if (current !== -1) refresh();
}

languageButton.addEventListener('click', () => {
    const language = chinese ? 'en' : 'zh';
    setLanguage(language);
    try { localStorage.setItem(languageKey, language); } catch { /* The page still works without storage. */ }
    if (location.protocol !== 'file:') {
        const url = new URL(location.href);
        url.searchParams.set('lang', language);
        history.replaceState(null, '', url);
    }
});
setLanguage(preferredLanguage());

function durations({ years, months, days }) {
    if (chinese) {
        return [years && years + '年', months && months + '个月', days + '天'].filter(Boolean);
    }
    const unit = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
    return [years && unit(years, 'year'), months && unit(months, 'month'), unit(days, 'day')].filter(Boolean);
}

function refresh() {
    const now = new Date();
    $('.as-of').textContent = (chinese ? '截至' : '') + dateFormat.format(now);
    moments.forEach(({ id, iso, row, button }, index) => {
        const age = elapsedSince(iso, now);
        const total = countFormat.format(age.total);
        const parts = durations(age);
        row.querySelector('strong').textContent = total + (chinese ? ' 天' : ' days');
        row.querySelector('small').textContent = parts.join(chinese ? '' : ', ');
        if (current !== index) return;
        const caption = captions[id];
        const title = chinese ? caption.zh : caption.en;
        if (title) $('h1').innerHTML = title;
        else $('h1').textContent = button.querySelector('.name').textContent;
        $('#spoken').textContent = button.getAttribute('aria-label') + (chinese ? '。' : '. ');
        $('.total span').textContent = chinese ? caption.prefix : '';
        $('.total strong').textContent = total;
        $('.total em').textContent = chinese ? '天' : caption.suffix;
        const units = parts.map(text => {
            const span = document.createElement('span');
            span.textContent = text;
            return span;
        });
        $('.elapsed').replaceChildren(...units);
    });
}

function select(index) {
    const next = (index + moments.length) % moments.length;
    if (current === next) return;
    const { id } = moments[next];
    moments.forEach(({ image, button }, i) => {
        image.classList.toggle('visible', i === next);
        image.setAttribute('aria-hidden', i !== next);
        if (i === next) button.setAttribute('aria-current', 'true');
        else button.removeAttribute('aria-current');
    });
    if (current !== -1) {
        history.replaceState(null, '', '#' + id);
        for (const animation of copy.getAnimations()) {
            animation.currentTime = 0;
            animation.play();
        }
        breeze.chapter(id);
    } else if (next !== 0) {
        breeze.chapter(id);
    }
    current = next;
    copy.dataset.page = id;
    refresh();
}

function readHash() {
    const index = moments.findIndex(m => m.id === location.hash.slice(1));
    select(index < 0 ? 0 : index);
}
window.addEventListener('hashchange', readHash);
readHash();

$('.wordmark').addEventListener('click', () => select(0));
$('.previous').addEventListener('click', () => select(current - 1));
$('.next').addEventListener('click', () => select(current + 1));
$('.all').addEventListener('click', () => {
    refresh();
    overview.showModal();
});
$('.close').addEventListener('click', () => overview.close());
overview.addEventListener('click', event => {
    if (event.target !== overview) return;
    const r = overview.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) overview.close();
});
document.addEventListener('keydown', event => {
    if (overview.open || event.altKey || event.ctrlKey || event.metaKey) return;
    const directions = { ArrowRight: current + 1, ArrowLeft: current - 1, Home: 0, End: moments.length - 1 };
    if (!Object.hasOwn(directions, event.key)) return;
    event.preventDefault();
    select(directions[event.key]);
    if (event.target.closest('.moments')) moments[current].button.focus({ preventScroll: true });
});

function updateMotionLabel() {
    const paused = document.body.classList.contains('paused');
    motion.title = paused ? (chinese ? '播放动画' : 'Play animation') : (chinese ? '暂停动画' : 'Pause animation');
    motion.setAttribute('aria-label', motion.title);
}
function setPaused(value) {
    document.body.classList.toggle('paused', value);
    $('.keepsake').disabled = value;
    updateMotionLabel();
    breeze.pause(value);
}
setPaused(reducedMotion.matches);
motion.addEventListener('click', () => setPaused(!document.body.classList.contains('paused')));
reducedMotion.addEventListener('change', () => setPaused(reducedMotion.matches));

$('.keepsake').addEventListener('click', () => {
    breeze.celebrate(.71, .60);
});

// One-finger swipes turn the page. Tapping the artwork releases a handful of hearts.
let start;
spread.addEventListener('pointerdown', event => {
    start = !event.isPrimary || event.target.closest('button') ? null :
        { x: event.clientX, y: event.clientY, id: event.pointerId };
});
spread.addEventListener('pointercancel', () => { start = null; });
spread.addEventListener('pointerup', event => {
    if (!start || event.pointerId !== start.id) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    start = null;
    if (Math.abs(dx) > 42 && Math.abs(dx) > 1.4 * Math.abs(dy)) {
        select(current + (dx < 0 ? 1 : -1));
    } else if (Math.hypot(dx, dy) < 12 && painting.contains(event.target)) {
        const rect = painting.querySelector('canvas').getBoundingClientRect();
        breeze.celebrate((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height);
    }
});

// Schedule calendar rollover without assuming that every local day is 24 hours long.
let midnight;
function scheduleUpdate() {
    clearTimeout(midnight);
    const now = new Date();
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    midnight = setTimeout(() => { refresh(); scheduleUpdate(); }, tomorrow - now + 100);
}
scheduleUpdate();
document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { refresh(); scheduleUpdate(); }
});
