const $ = selector => document.querySelector(selector);
const spread = $('.spread');
const painting = $('.landscape');
const copy = $('.copy');
const overview = $('#overview');
const motion = $('.motion');
const breeze = createBreeze($('canvas'));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const countFormat = new Intl.NumberFormat('en');
const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'long' });
const captions = {
    together: ['Jeremy <span><i>&amp;</i> Alyssa</span>', 'days together'],
    engagement: ['<span class="intro">Our</span>Engagement', 'days since we got engaged'],
    marriage: ['<span class="intro">Our</span>Wedding', 'days married'],
    nolan: ['Nolan', 'days with us'],
    saiya: ['Saiya', 'days with us']
};
let current = -1;

const moments = Array.from(document.querySelectorAll('.moments button'), (button, index) => {
    const { id } = button.dataset;
    const name = button.querySelector('.name').textContent;
    const iso = button.querySelector('time').dateTime;
    const fullDate = dateFormat.format(new Date(iso + 'T00:00:00'));
    button.setAttribute('aria-label', name + ', ' + fullDate);
    button.addEventListener('click', () => select(index));

    const row = document.createElement('button');
    row.type = 'button';
    row.dataset.id = id;
    row.innerHTML = '<span class="spot" aria-hidden="true"></span>' +
        '<span class="date-label"><span class="name"></span><time></time></span>' +
        '<span class="details"><strong></strong><small></small></span>';
    row.querySelector('.name').textContent = name;
    row.querySelector('time').dateTime = iso;
    row.querySelector('time').textContent = fullDate;
    row.addEventListener('click', () => {
        overview.close();
        select(index);
    });
    $('.dates').append(row);
    return { id, name, button, row, iso, fullDate, image: $('[data-scene="' + id + '"]') };
});

function durations({ years, months, days }) {
    const unit = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
    return [years && unit(years, 'year'), months && unit(months, 'month'), unit(days, 'day')].filter(Boolean);
}

function refresh() {
    const now = new Date();
    $('.as-of').textContent = dateFormat.format(now);
    moments.forEach(({ id, iso, row, name, fullDate }, index) => {
        const age = elapsedSince(iso, now);
        const total = countFormat.format(age.total);
        const parts = durations(age);
        row.querySelector('strong').textContent = total + ' days';
        row.querySelector('small').textContent = parts.join(', ');
        if (current !== index) return;
        $('#spoken').textContent = name + ', ' + fullDate + '. ';
        $('.total strong').textContent = total;
        $('.total em').textContent = captions[id][1];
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
    $('h1').innerHTML = captions[id][0];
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

function setPaused(value) {
    document.body.classList.toggle('paused', value);
    $('.keepsake').disabled = value;
    motion.title = value ? 'Play animation' : 'Pause animation';
    motion.setAttribute('aria-label', motion.title);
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
