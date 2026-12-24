// The five paintings share a 1774 × 887 coordinate system, including the quiet left margin.
function createBreeze(canvas) {
    const ctx = canvas.getContext('2d');
    const { sin, cos, PI, random } = Math;
    const heart = new Path2D('M0 8Q-15 -2 -8 -8Q-4 -11 0 -5Q5 -13 9 -6Q13 0 0 8Z');
    const star = new Path2D('M0 -11Q1 -1 9 0Q1 1 0 11Q-1 1 -9 0Q-1 -1 0 -11Z');
    const leaf = new Path2D('M-12 0Q-3 -10 12 0Q3 9 -12 0M-12 0l-4 2 4 -1Z');
    const petal = new Path2D('M-8 2C-10 -4 -1 -10 8 -4Q8 8 -8 2Z');
    const wing = new Path2D('M0 1Q-6 -8 -20 -5Q-7 -5 0 5Q5 -4 19 -9Q7 -9 0 1Z');
    const moth = new Path2D('M0 0C-18 -29 -22 -2 -11 1C-18 12 -5 14 0 3C10 16 14 6 11 1C23 -7 15 -23 0 0');
    const disc = new Path2D();
    disc.arc(0, 0, 1, 0, 2 * PI);
    const bulbs = [[1068,25],[1117,52],[1231,34],[1312,64],[1181,94],[1239,120],[1307,139],
        [1401,103],[1372,147],[1437,148],[1520,132],[1579,135],[1612,109],[1679,85]];
    // Areas of open water, away from the faces and figures.
    const water = {
        together: [[715,378,244,82],[916,458,230,45],[1520,411,237,92]],
        marriage: [[906,368,140,76],[1463,365,193,50]],
        nolan: [[739,380,410,130],[810,532,139,88],[1410,388,326,112]]
    };
    const seeds = Array.from({ length: 64 }, () => [random(), random(), random()]);
    let scene = 'together', t = 0, previous = 0, frame, paused = false, bursts = [];
    let fade = 1;

    function stamp(shape, x, y, color, alpha, angle, sx, sy = sx) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.scale(sx, sy);
        ctx.globalAlpha = alpha * fade;
        ctx.fillStyle = color;
        ctx.fill(shape);
        ctx.restore();
    }

    function shimmer() {
        const zones = water[scene];
        for (let i = 0; i < 51; i++) {
            const [a, b, c] = seeds[i];
            const [left, top, w, h] = zones[i % zones.length];
            const phase = t * (1.4 + a) + c * 40;
            const x = left + w * a + 7 * sin(phase);
            const y = top + h * b + 2 * cos(phase);
            const shine = Math.max(0, sin(phase)) ** 4;
            if (shine < 0.02) continue;
            stamp(disc, x, y, '#fffbcb', shine, -.04, 4 + 13 * shine, 1.5);
            if (i % 4 === 0) stamp(star, x, y, '#fff', shine, 0, shine * 1.4);
        }
    }

    function dusk() {
        bulbs.forEach(([x, y], i) => {
            const light = .6 + .4 * sin(2.5 * t - i * .6);
            stamp(disc, x, y, '#ffda69', light * .23, 0, 27);
            stamp(disc, x, y, '#fff7ba', light * .45, 0, 13);
            stamp(star, x, y, '#ffffdc', light ** 3, .5, light * 1.5);
        });
        for (let i = 0; i < 25; i++) {
            const [a, b, c] = seeds[i];
            const x = 830 + 910 * a + 32 * cos(t + b * 88);
            const y = 743 - 300 * b + 37 * sin(.94 * t + c * 90);
            const glow = (.5 + .5 * sin(t * 3.1 + a * 20)) ** 2;
            stamp(disc, x, y, '#ffe07a', glow * .24, 0, 9);
            stamp(disc, x, y, '#fffac6', glow, 0, 3);
        }
    }

    function fly() {
        if (scene === 'saiya' || scene === 'marriage') {
            for (let i = 0; i < 2; i++) {
                const p = t + i * 43;
                const x = 885 + 118 * sin(p * .8) + 36 * sin(2 * p) + 663 * i;
                const y = 420 + 131 * cos(p * .57) - 19 * sin(p * 2.4);
                const flap = .52 + .46 * cos(p * 15);
                stamp(moth, x, y, '#713f29', .96, sin(p * 1.6), flap * 1.25, 1.22);
                stamp(moth, x, y, i ? '#ffb13e' : '#ffe29b', 1, sin(p * 1.6), flap, 1);
            }
        } else {
            for (let i = 0; i < 3; i++) {
                const p = (t / 14 + .36 + i * .045) % 1;
                const x = 628 + p * 850;
                const y = 175 + 26 * i - 109 * p + 23 * cos(11 * p);
                const flap = Math.max(0, sin(1.9 * t - i)) * sin(11 * t + i * 3);
                stamp(wing, x, y, scene === 'nolan' ? '#fffcef' : '#403937',
                    .85 * Math.min(1, p * 9, (1 - p) * 9), -.14 * sin(11 * p), .75 + i * .16, .64 + flap);
            }
        }
    }

    function drift() {
        const roses = scene === 'marriage';
        const colors = roses ? ['#fff8e8', '#fb9d86', '#ffcdc0'] : ['#e98d21', '#fdb832', '#9e9937'];
        for (let i = 0; i < (roses ? 28 : 15); i++) {
            const [a, b, c] = seeds[i];
            const p = (t / (8 + b * 5) + c) % 1;
            const x = 1170 + 820 * a - 535 * p + 50 * sin(18 * p + b * 50);
            const y = 103 + 724 * p + 13 * sin(26 * p);
            const size = .5 + b * .82;
            const alpha = (x > 1040 && x < 1500 && y > 205 && y < 567) ? .3 : .9;
            stamp(roses ? petal : leaf, x, y, colors[i % 3], alpha * sin(PI * p) ** .5,
                sin(18 * p) + 7 * p + c * 7, size, size * cos(p * 22));
        }
    }

    function paint() {
        ctx.clearRect(0, 0, 1774, 887);
        if (water[scene]) shimmer();
        if (scene === 'engagement') dusk();
        if (scene !== 'nolan') drift();
        fly();
        bursts = bursts.filter(({ start, x, y }) => {
            const age = t - start;
            if (age > 2) return false;
            for (let i = 0; i < 18; i++) {
                const [a, b, c] = seeds[i];
                const u = Math.min(1, age / (1.25 + .75 * c));
                const spread = (a - .5) * 406 * (1 - (1 - u) ** 3);
                const height = 360 * u * (1 + b * .5 - .6 * u);
                const color = ['#d94e38', '#f38969', '#fff1bd'][i % 3];
                stamp(i % 3 === 2 ? star : heart, x + spread + 14 * sin(u * 9 + c), y - height, color,
                    1 - u ** 3, .62 * sin(a * 20 + 6 * u), (1.15 + c) * Math.min(1, u * 9));
            }
            return true;
        });
    }

    function tick(now) {
        if (now - previous >= 32) {
            const dt = Math.min(.08, (now - previous) / 1000);
            t += dt;
            fade = Math.min(1, fade + dt * 2);
            previous = now;
            paint();
        }
        frame = requestAnimationFrame(tick);
    }

    function sync() {
        cancelAnimationFrame(frame);
        ctx.clearRect(0, 0, 1774, 887);
        if (paused || document.hidden) return;
        previous = performance.now();
        paint();
        frame = requestAnimationFrame(tick);
    }
    new ResizeObserver(() => {
        const w = Math.ceil(Math.min(2048, canvas.clientWidth * devicePixelRatio) / 2) * 2;
        if (!w) return;
        canvas.width = w;
        canvas.height = w / 2;
        ctx.setTransform(w / 1774, 0, 0, w / 1774, 0, 0);
        sync();
    }).observe(canvas);
    document.addEventListener('visibilitychange', sync);

    return {
        chapter(id) { scene = id; fade = 0; bursts = []; sync(); },
        pause(value) { paused = value; if (value) bursts = []; sync(); },
        celebrate(x, y) {
            if (paused || document.hidden) return;
            bursts.push({ start: t, x: x * 1774, y: y * 887 });
            if (bursts.length > 3) bursts.shift();
        }
    };
}
