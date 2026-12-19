/**
 * Snowman Builder - the cut-paper art, drawn on one canvas.
 *
 * Everything is flat construction paper: shapes with slightly rough cut
 * edges, a small dark offset under each piece so it looks layered, and a
 * light paper grain over the whole picture. The rough edges come from a
 * seeded random generator, so each piece is cut the same way every frame.
 *
 * Five scenes (Starry Night, Forest, Home, Frozen Pond, Snowy Mountains), the
 * snowman's pieces with their styles, the celebration, and the animals that
 * visit a finished snowman (deer, rabbit, dog, cat).
 */

window.SB = window.SB || {};

SB.Art = (function () {
    'use strict';

    const TAU = Math.PI * 2;
    const rand = (a, b) => a + Math.random() * (b - a);
    const pick = a => a[Math.floor(Math.random() * a.length)];
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const easeOutBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
    function easeOutBounce(t) {
        const n1 = 7.5625, d1 = 2.75;
        if (t < 1 / d1) return n1 * t * t;
        if (t < 2 / d1) { t -= 1.5 / d1; return n1 * t * t + 0.75; }
        if (t < 2.5 / d1) { t -= 2.25 / d1; return n1 * t * t + 0.9375; }
        t -= 2.625 / d1; return n1 * t * t + 0.984375;
    }
    const reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    /** Every choice, with the words shown on its button and said when it goes on. */
    const OPTIONS = {
        scene: [
            { id: 'night', name: 'Starry Night', line: 'Starry night.' },
            { id: 'forest', name: 'Forest', line: 'A snowy forest.' },
            { id: 'home', name: 'Home', line: 'In front of a home.' },
            { id: 'pond', name: 'Frozen Pond', line: 'A frozen pond.' },
            { id: 'mountains', name: 'Snowy Mountains', line: 'Snowy mountains.' }
        ],
        expression: [
            { id: 'happy', name: 'Happy', line: 'A happy face.' },
            { id: 'surprised', name: 'Surprised', line: 'A surprised face.' },
            { id: 'silly', name: 'Silly', line: 'A silly face.' },
            { id: 'sleepy', name: 'Sleepy', line: 'A sleepy face.' },
            { id: 'cool', name: 'Cool', line: 'A cool face.' }
        ],
        nose: [
            { id: 'carrot', name: 'Carrot', line: 'Carrot nose.' },
            { id: 'button', name: 'Button', line: 'Button nose.' },
            { id: 'pinecone', name: 'Pinecone', line: 'Pinecone nose.' },
            { id: 'berry', name: 'Red Berry', line: 'Red berry nose.' }
        ],
        hat: [
            { id: 'top', name: 'Top Hat', line: 'Top hat.' },
            { id: 'bobble', name: 'Bobble Hat', line: 'Bobble hat.' },
            { id: 'cowboy', name: 'Cowboy Hat', line: 'Cowboy hat.' },
            { id: 'crown', name: 'Crown', line: 'A crown.' },
            { id: 'bucket', name: 'Bucket', line: 'A bucket hat.' }
        ],
        arms: [
            { id: 'waving', name: 'Waving', line: 'Waving arms.' },
            { id: 'cheering', name: 'Cheering', line: 'Cheering arms.' },
            { id: 'relaxed', name: 'Relaxed', line: 'Relaxed arms.' },
            { id: 'pointing', name: 'Pointing', line: 'Pointing arms.' }
        ],
        mittens: [
            { id: 'red', name: 'Red Mittens', line: 'Red mittens.' },
            { id: 'striped', name: 'Striped Mittens', line: 'Striped mittens.' },
            { id: 'spotted', name: 'Spotted Mittens', line: 'Spotted mittens.' },
            { id: 'gloves', name: 'Knitted Gloves', line: 'Knitted gloves.' }
        ]
    };

    function option(step, id) { return (OPTIONS[step] || []).find(o => o.id === id) || null; }

    // --- paper helpers -------------------------------------------------------------

    /** A small seeded random generator, so a rough edge is cut the same every frame. */
    function rng(seed) {
        let s = (seed >>> 0) || 1;
        return function () {
            s = (s + 0x6D2B79F5) | 0;
            let t = Math.imul(s ^ (s >>> 15), 1 | s);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    let sh = 3;   // how far the paper shadow sits under each piece, in pixels
    const SHADOW = 'rgba(28, 22, 52, 0.28)';
    const COAL = '#2a2630';
    const SNOW = '#f6f8fd';

    /** Fill a piece of paper: its shadow first, then the piece. `path` builds the shape. */
    function paper(c, path, color, shadow) {
        if (shadow !== false && sh > 0) {
            c.save(); c.translate(sh, sh * 1.15); path(); c.fillStyle = SHADOW; c.fill(); c.restore();
        }
        path(); c.fillStyle = color; c.fill();
    }

    /** A paper strip (a stick, a stem): a thick round-ended line, with its shadow. */
    function strip(c, path, color, width, shadow) {
        c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = width;
        if (shadow !== false && sh > 0) {
            c.save(); c.translate(sh, sh * 1.15); path(); c.strokeStyle = SHADOW; c.stroke(); c.restore();
        }
        path(); c.strokeStyle = color; c.stroke();
    }

    /** A roughly cut oval. */
    function blob(c, x, y, rx, ry, seed, jag, rot) {
        const r = rng(seed), j = jag === undefined ? 0.03 : jag;
        const n = Math.max(12, Math.min(56, Math.round((rx + ry) * 0.45)));
        const cs = Math.cos(rot || 0), sn = Math.sin(rot || 0);
        c.beginPath();
        for (let i = 0; i < n; i++) {
            const a = i / n * TAU, k = 1 + (r() - 0.5) * 2 * j;
            const px = Math.cos(a) * rx * k, py = Math.sin(a) * ry * k;
            const qx = x + px * cs - py * sn, qy = y + px * sn + py * cs;
            if (i) c.lineTo(qx, qy); else c.moveTo(qx, qy);
        }
        c.closePath();
    }

    /** A roughly cut polygon: corners nudged and long edges given a slight wobble. */
    function poly(c, pts, seed, jag) {
        const r = rng(seed), j = jag || 0;
        const J = () => (r() - 0.5) * 2 * j;
        const P = pts.map(p => [p[0] + J() * 0.6, p[1] + J() * 0.6]);
        c.beginPath();
        for (let i = 0; i < P.length; i++) {
            const x0 = P[i][0], y0 = P[i][1], x1 = P[(i + 1) % P.length][0], y1 = P[(i + 1) % P.length][1];
            if (i === 0) c.moveTo(x0, y0);
            const len = Math.hypot(x1 - x0, y1 - y0) || 1;
            const n = j > 0 ? Math.max(1, Math.min(10, Math.round(len / Math.max(5, j * 10)))) : 1;
            const nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
            for (let k = 1; k < n; k++) {
                const t = k / n, d = J();
                c.lineTo(x0 + (x1 - x0) * t + nx * d, y0 + (y1 - y0) * t + ny * d);
            }
            if (i < P.length - 1) c.lineTo(x1, y1);
        }
        c.closePath();
    }

    function arcPts(x, y, rx, ry, a0, a1, n) {
        const p = [];
        for (let i = 0; i <= n; i++) {
            const a = a0 + (a1 - a0) * i / n;
            p.push([x + Math.cos(a) * rx, y + Math.sin(a) * ry]);
        }
        return p;
    }

    function starPath(c, x, y, r, rot) {
        c.beginPath();
        for (let i = 0; i < 10; i++) {
            const a = (rot || 0) - Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
            const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
            if (i) c.lineTo(px, py); else c.moveTo(px, py);
        }
        c.closePath();
    }

    function heartPath(c, x, y, s) {
        c.beginPath();
        c.moveTo(x, y + s * 0.35);
        c.bezierCurveTo(x - s * 0.9, y - s * 0.25, x - s * 0.45, y - s * 0.95, x, y - s * 0.45);
        c.bezierCurveTo(x + s * 0.45, y - s * 0.95, x + s * 0.9, y - s * 0.25, x, y + s * 0.35);
        c.closePath();
    }

    /** A paper band whose top edge is a gentle torn wave, filling down to the bottom. */
    function waveTop(c, w, h, y, amp, freq, seed) {
        const r = rng(seed), ph = r() * TAU, step = Math.max(6, w / 70);
        c.beginPath();
        c.moveTo(-20, h + 20);
        c.lineTo(-20, y);
        for (let x = -20; x <= w + 20; x += step) {
            c.lineTo(x, y + Math.sin(x / w * TAU * freq + ph) * amp + (r() - 0.5) * amp * 0.5);
        }
        c.lineTo(w + 20, y);
        c.lineTo(w + 20, h + 20);
        c.closePath();
    }

    // --- scenes ----------------------------------------------------------------------

    function skyBands(c, w, h, cols, seed) {
        c.fillStyle = cols[0];
        c.fillRect(0, 0, w, h);
        for (let i = 1; i < cols.length; i++) {
            paper(c, () => waveTop(c, w, h, h * (0.1 + i * 0.16), h * 0.016, 1.2 + i * 0.4, seed + i * 11), cols[i], false);
        }
    }

    function ground(c, w, h, hy, seed) {
        paper(c, () => waveTop(c, w, h, hy - h * 0.012, h * 0.012, 1.7, seed), '#d6e0ef');
        paper(c, () => waveTop(c, w, h, hy + h * 0.004, h * 0.01, 1.1, seed + 3), SNOW);
        paper(c, () => blob(c, w * 0.16, hy + (h - hy) * 0.6, w * 0.24, (h - hy) * 0.1, seed + 5, 0.05), '#e8eef8', false);
        paper(c, () => blob(c, w * 0.86, hy + (h - hy) * 0.42, w * 0.2, (h - hy) * 0.08, seed + 6, 0.05), '#e8eef8', false);
    }

    function pine(c, x, base, hgt, color, snowCol, seed) {
        const wdt = hgt * 0.56, tj = Math.max(0.8, hgt * 0.01);
        paper(c, () => poly(c, [[x - hgt * 0.045, base], [x + hgt * 0.045, base], [x + hgt * 0.045, base - hgt * 0.22], [x - hgt * 0.045, base - hgt * 0.22]], seed, tj), '#6b4a34');
        for (let i = 0; i < 3; i++) {
            const b = base - hgt * 0.16 - i * hgt * 0.25, tw = wdt * (1 - i * 0.24), th = hgt * 0.42;
            paper(c, () => poly(c, [[x - tw / 2, b], [x + tw / 2, b], [x, b - th]], seed + i * 7, tj), color);
            if (snowCol) {
                paper(c, () => poly(c, [[x - tw * 0.17, b - th * 0.66], [x + tw * 0.17, b - th * 0.66], [x, b - th]], seed + i * 7 + 3, tj * 0.5), snowCol, false);
            }
        }
    }

    function mountainRange(c, w, h, base, height, color, seed, n) {
        const r = rng(seed);
        for (let i = 0; i < n; i++) {
            const mx = w * (i + 0.5) / n + (r() - 0.5) * w * 0.08;
            const pk = height * (0.7 + r() * 0.3), half = w / n * (0.78 + r() * 0.3);
            const apex = [mx, base - pk], k = 0.36, y = base - pk * (1 - k);
            paper(c, () => poly(c, [[mx - half, base], apex, [mx + half, base]], seed * 10 + i, h * 0.004), color);
            paper(c, () => poly(c, [apex, [mx + half * k, y], [mx + half * k * 0.45, y - pk * 0.06], [mx, y + pk * 0.04],
                [mx - half * k * 0.5, y - pk * 0.07], [mx - half * k, y]], seed * 10 + i + 5, h * 0.003), SNOW, false);
        }
    }

    function homeGeo(w, h, hy) {
        const hw = Math.min(w * 0.3, h * 0.45), x0 = w * 0.05, base = hy + h * 0.03, wh = hw * 0.6, rh = hw * 0.4;
        return { hw, x0, base, wh, rh, top: base - wh, chimX: x0 + hw * 0.72, chimY: base - wh - rh * 0.95 };
    }

    const SCENES = {
        blank: {
            paint(c, w, h, hy) {
                skyBands(c, w, h, ['#c7d3e5', '#d0dbea', '#d9e3ef'], 10);
                ground(c, w, h, hy, 20);
            }
        },

        night: {
            paint(c, w, h, hy) {
                const m = Math.min(w, h);
                skyBands(c, w, h, ['#121a4a', '#18225a', '#1f2b69'], 30);
                const mx = w * 0.84, my = h * 0.17, mr = m * 0.075;
                paper(c, () => blob(c, mx, my, mr, mr, 31, 0.02), '#f7efcd');
                paper(c, () => blob(c, mx - mr * 0.3, my - mr * 0.15, mr * 0.2, mr * 0.18, 32, 0.08), '#e6d9a8', false);
                paper(c, () => blob(c, mx + mr * 0.3, my + mr * 0.3, mr * 0.14, mr * 0.13, 33, 0.08), '#e6d9a8', false);
                paper(c, () => blob(c, mx + mr * 0.25, my - mr * 0.35, mr * 0.09, mr * 0.09, 34, 0.08), '#e6d9a8', false);
                paper(c, () => waveTop(c, w, h, hy - h * 0.11, h * 0.04, 1.6, 35), '#2c3878');
                paper(c, () => waveTop(c, w, h, hy - h * 0.055, h * 0.03, 2.3, 36), '#3a4a92');
                const r = rng(37);
                for (let i = 0; i < 9; i++) {
                    const x = w * (0.03 + i * 0.115 + r() * 0.04), ph = r(), hh = r();
                    if (Math.abs(x - w / 2) < w * 0.13) continue;
                    pine(c, x, hy - h * 0.03 + ph * h * 0.012, h * (0.09 + hh * 0.05), '#1b2456', '#c9d4f0', 40 + i);
                }
                ground(c, w, h, hy, 38);
            },
            anim(c, w, h, hy, t) {
                const r = rng(39), m = Math.min(w, h);
                for (let i = 0; i < 24; i++) {
                    const x = r() * w, y = r() * Math.max(10, hy - h * 0.18), s = m * (0.008 + r() * 0.012), ph = r() * TAU, sp = 1.2 + r();
                    if (Math.hypot(x - w * 0.84, y - h * 0.17) < m * 0.12) continue;
                    const k = 0.78 + 0.22 * Math.sin(t * sp + ph);
                    paper(c, () => starPath(c, x, y, s * k, ph), '#ffe48a', false);
                }
            }
        },

        forest: {
            paint(c, w, h, hy) {
                skyBands(c, w, h, ['#b7cde2', '#c5d8ea', '#d4e3f0'], 50);
                paper(c, () => waveTop(c, w, h, hy - h * 0.07, h * 0.03, 1.4, 51), '#c3d3e2', false);
                const r = rng(52);
                for (let i = 0; i < 16; i++) {
                    const x = w * (i / 15) + (r() - 0.5) * w * 0.04;
                    pine(c, x, hy - h * 0.01, h * (0.12 + r() * 0.06), '#93abc0', '#e8f0f7', 60 + i);
                }
                for (let i = 0; i < 8; i++) {
                    const side = i % 2 ? 1 : -1;
                    const x = w / 2 + side * w * (0.2 + Math.floor(i / 2) * 0.09 + r() * 0.03);
                    pine(c, x, hy + h * 0.01, h * (0.24 + r() * 0.08), '#3d7656', SNOW, 80 + i);
                }
                ground(c, w, h, hy, 53);
                pine(c, w * 0.05, hy + h * 0.14, h * 0.5, '#2a5a42', SNOW, 90);
                pine(c, w * 0.96, hy + h * 0.16, h * 0.55, '#2a5a42', SNOW, 91);
            }
        },

        home: {
            paint(c, w, h, hy) {
                skyBands(c, w, h, ['#2e3a78', '#45488a', '#6c5f9e', '#a97aa6'], 100);
                paper(c, () => starPath(c, w * 0.78, h * 0.13, Math.min(w, h) * 0.022, 0), '#ffe48a', false);
                paper(c, () => waveTop(c, w, h, hy - h * 0.04, h * 0.02, 1.2, 101), '#5b5a95');
                pine(c, w * 0.88, hy + h * 0.01, h * 0.28, '#2f5f48', SNOW, 115);
                const g = homeGeo(w, h, hy), { hw, x0, base, wh, rh, top } = g;
                const j = Math.max(0.8, hw * 0.006);
                // chimney, walls, roof and the snow on it
                paper(c, () => poly(c, [[x0 + hw * 0.66, top - rh * 0.2], [x0 + hw * 0.78, top - rh * 0.2], [x0 + hw * 0.78, top - rh * 0.85], [x0 + hw * 0.66, top - rh * 0.85]], 102, j), '#8f3d35');
                paper(c, () => poly(c, [[x0 + hw * 0.64, top - rh * 0.85], [x0 + hw * 0.8, top - rh * 0.85], [x0 + hw * 0.79, top - rh * 0.97], [x0 + hw * 0.65, top - rh * 0.97]], 103, j), SNOW);
                paper(c, () => poly(c, [[x0 + hw * 0.06, base], [x0 + hw * 0.94, base], [x0 + hw * 0.94, top], [x0 + hw * 0.06, top]], 104, j), '#b9433a');
                paper(c, () => poly(c, [[x0 - hw * 0.04, top + hw * 0.02], [x0 + hw * 1.04, top + hw * 0.02], [x0 + hw * 0.5, top - rh]], 105, j), '#3f2f4c');
                paper(c, () => poly(c, [[x0 - hw * 0.05, top + hw * 0.03], [x0 + hw * 0.5, top - rh - hw * 0.02], [x0 + hw * 1.05, top + hw * 0.03],
                    [x0 + hw * 0.92, top - hw * 0.02], [x0 + hw * 0.5, top - rh + hw * 0.07], [x0 + hw * 0.08, top - hw * 0.02]], 106, j), SNOW);
                // windows with their warm light
                [0.14, 0.66].forEach(function (f, i) {
                    const wx = x0 + hw * f, wy = top + wh * 0.2, ww = hw * 0.2, wht = wh * 0.32;
                    paper(c, () => poly(c, [[wx, wy], [wx + ww, wy], [wx + ww, wy + wht], [wx, wy + wht]], 107 + i, j), '#ffd766');
                    c.fillStyle = '#7a3a33';
                    c.fillRect(wx + ww * 0.47, wy, ww * 0.07, wht);
                    c.fillRect(wx, wy + wht * 0.46, ww, ww * 0.07);
                    paper(c, () => blob(c, wx + ww / 2, wy + wht + hw * 0.01, ww * 0.62, hw * 0.022, 109 + i, 0.08), SNOW, false);
                });
                // the door and its wreath
                const dx = x0 + hw * 0.41, dw = hw * 0.18, dt = base - wh * 0.56;
                paper(c, () => poly(c, [[dx, base], [dx + dw, base], [dx + dw, dt], [dx, dt]], 111, j), '#5a3829');
                paper(c, () => blob(c, dx + dw * 0.8, dt + wh * 0.3, hw * 0.012, hw * 0.012, 112, 0.1), '#f0c24a', false);
                paper(c, () => blob(c, dx + dw / 2, dt + wh * 0.13, dw * 0.3, dw * 0.3, 113, 0.08), '#2f7a45');
                paper(c, () => blob(c, dx + dw / 2, dt + wh * 0.13, dw * 0.16, dw * 0.16, 114, 0.08), '#5a3829', false);
                paper(c, () => blob(c, dx + dw / 2, dt + wh * 0.22, dw * 0.12, dw * 0.07, 116, 0.1), '#d6323f', false);
                ground(c, w, h, hy, 117);
                // a little fence on the right
                const fb = hy + h * 0.06, fh = h * 0.075, n = 9;
                for (let i = 0; i < n; i++) {
                    const fx = w * (0.68 + i * 0.037), pw = w * 0.014;
                    paper(c, () => poly(c, [[fx, fb], [fx + pw, fb], [fx + pw, fb - fh], [fx + pw / 2, fb - fh - pw * 0.8], [fx, fb - fh]], 120 + i, 0.6), '#efe3cf');
                }
                paper(c, () => poly(c, [[w * 0.675, fb - fh * 0.68], [w * 0.99, fb - fh * 0.68], [w * 0.99, fb - fh * 0.56], [w * 0.675, fb - fh * 0.56]], 131, 0.6), '#e2d3b9');
            },
            anim(c, w, h, hy, t) {
                const g = homeGeo(w, h, hy);
                for (let i = 0; i < 4; i++) {
                    const p = (t * 0.16 + i / 4) % 1;
                    const x = g.chimX + Math.sin(p * 5 + i) * g.hw * 0.04 + p * g.hw * 0.16;
                    const y = g.chimY - p * h * 0.2;
                    c.globalAlpha = (1 - p) * 0.75;
                    paper(c, () => blob(c, x, y, g.hw * (0.035 + p * 0.06), g.hw * (0.03 + p * 0.05), 140 + i, 0.08), '#cfc7e0', false);
                    c.globalAlpha = 1;
                }
            }
        },

        pond: {
            paint(c, w, h, hy) {
                const m = Math.min(w, h);
                skyBands(c, w, h, ['#9ccbea', '#b3d8f0', '#c9e4f5'], 200);
                paper(c, () => blob(c, w * 0.17, h * 0.17, m * 0.07, m * 0.07, 201, 0.02), '#fff3c2');
                paper(c, () => waveTop(c, w, h, hy - h * 0.09, h * 0.04, 1.2, 202), '#d5e4f0');
                paper(c, () => waveTop(c, w, h, hy - h * 0.045, h * 0.03, 2.1, 203), '#c2d6e7');
                pine(c, w * 0.08, hy - h * 0.015, h * 0.2, '#4c7d66', SNOW, 204);
                pine(c, w * 0.14, hy - h * 0.005, h * 0.14, '#4c7d66', SNOW, 205);
                ground(c, w, h, hy, 206);
                const p = pondGeo(w, h, hy);
                paper(c, () => blob(c, p.x, p.y, p.rx * 1.05, p.ry * 1.2, 207, 0.03), '#cfe0ee', false);
                paper(c, () => blob(c, p.x, p.y, p.rx, p.ry, 208, 0.025), '#8fc6e6');
                paper(c, () => blob(c, p.x + p.rx * 0.1, p.y + p.ry * 0.15, p.rx * 0.78, p.ry * 0.58, 209, 0.04), '#a9d5ee', false);
                c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineCap = 'round'; c.lineWidth = Math.max(1.5, p.ry * 0.08);
                [[-0.5, -0.2, -0.2, -0.35], [0.05, 0.1, 0.45, -0.05], [-0.3, 0.35, -0.05, 0.25]].forEach(function (s) {
                    c.beginPath(); c.moveTo(p.x + s[0] * p.rx, p.y + s[1] * p.ry); c.lineTo(p.x + s[2] * p.rx, p.y + s[3] * p.ry); c.stroke();
                });
                for (let i = 0; i < 4; i++) {
                    const x = p.x - p.rx * 0.98 + i * p.rx * 0.07, top = p.y - p.ry * (1.5 + (i % 2) * 0.6);
                    strip(c, () => { c.beginPath(); c.moveTo(x, p.y + p.ry * 0.3); c.lineTo(x + p.rx * 0.02, top); }, '#6d7a3a', Math.max(1.5, p.ry * 0.07));
                    paper(c, () => blob(c, x + p.rx * 0.02, top + p.ry * 0.2, p.ry * 0.11, p.ry * 0.3, 210 + i, 0.05), '#6b4426');
                }
            },
            anim(c, w, h, hy, t) {
                const p = pondGeo(w, h, hy);
                [[0.3, -0.3, 0], [-0.1, 0.2, 2], [0.6, 0.1, 4]].forEach(function (g) {
                    const k = Math.max(0, Math.sin(t * 1.3 + g[2]));
                    if (k > 0.05) paper(c, () => starPath(c, p.x + g[0] * p.rx, p.y + g[1] * p.ry, p.ry * 0.16 * k, 0), '#ffffff', false);
                });
            }
        },

        mountains: {
            paint(c, w, h, hy) {
                const m = Math.min(w, h);
                skyBands(c, w, h, ['#78ade2', '#92c0ea', '#b2d4f1'], 300);
                paper(c, () => blob(c, w * 0.8, h * 0.16, m * 0.09, m * 0.09, 301, 0.03), '#fff0b8', false);
                paper(c, () => blob(c, w * 0.8, h * 0.16, m * 0.065, m * 0.065, 302, 0.02), '#ffd76a');
                mountainRange(c, w, h, hy - h * 0.02, h * 0.42, '#8c9fca', 303, 5);
                mountainRange(c, w, h, hy + h * 0.01, h * 0.3, '#6176a6', 304, 4);
                const r = rng(305);
                for (let i = 0; i < 13; i++) {
                    const x = w * (i / 12) + (r() - 0.5) * w * 0.03;
                    pine(c, x, hy + h * 0.015, h * (0.07 + r() * 0.04), '#2e6a50', SNOW, 310 + i);
                }
                ground(c, w, h, hy, 306);
            }
        }
    };

    function pondGeo(w, h, hy) {
        return { x: w * 0.74, y: hy + (h - hy) * 0.2, rx: Math.min(w * 0.21, h * 0.42), ry: Math.max(6, (h - hy) * 0.11) };
    }

    // --- the snowman ------------------------------------------------------------------

    function geo(x, gy, u) {
        return {
            bx: x, by: gy - 1.0 * u, br: 1.0 * u,
            mx: x, my: gy - 2.54 * u, mr: 0.72 * u,
            hx: x, hy: gy - 3.64 * u, hr: 0.5 * u
        };
    }

    function ball(c, x, y, r, seed) {
        paper(c, () => blob(c, x, y, r, r * 0.97, seed, 0.016), '#fbfcff');
        c.save();
        blob(c, x, y, r, r * 0.97, seed, 0.016);
        c.clip();
        blob(c, x + r * 0.38, y + r * 0.42, r * 0.95, r * 0.86, seed + 1, 0.03);
        c.fillStyle = '#e0e8f4'; c.fill();
        blob(c, x - r * 0.38, y - r * 0.42, r * 0.22, r * 0.13, seed + 2, 0.05, -0.6);
        c.fillStyle = '#ffffff'; c.fill();
        c.restore();
        blob(c, x, y, r, r * 0.97, seed, 0.016);
        c.strokeStyle = '#b4c2d9'; c.lineWidth = Math.max(1.2, r * 0.025); c.stroke();
    }

    function coal(c, x, y, r, seed) { paper(c, () => blob(c, x, y, r, r * 0.92, seed, 0.12), COAL); }

    /*
     * The face, buttons, nose, hat and mittens are drawn flat, with no paper
     * shadow: a shadow next to an eye or a button smudged the features and
     * made them harder to see. The snowballs and the stick arms keep theirs.
     */

    /** The three coal buttons down the middle snowball. */
    function buttons(c, x, y, r, u, seed) {
        const keepSh = sh; sh = 0;
        [-0.32, 0, 0.32].forEach((f, i) => coal(c, x, y + f * r, 0.07 * u, seed + i));
        sh = keepSh;
    }

    function smile(c, hx, hy, u, n, a0, a1, rx, ry, seed) {
        for (let i = 0; i < n; i++) {
            const a = a0 + (a1 - a0) * i / (n - 1);
            coal(c, hx + Math.cos(a) * rx, hy + Math.sin(a) * ry, 0.04 * u, seed + i);
        }
    }

    function drawFace(c, hx, hy, u, expr, t) {
        const keepSh = sh; sh = 0;
        const E = 0.17 * u, ey = hy - 0.1 * u, line = Math.max(1.5, 0.045 * u);
        const closed = function (x) {
            strip(c, () => { c.beginPath(); c.moveTo(x - 0.075 * u, ey); c.quadraticCurveTo(x, ey + 0.08 * u, x + 0.075 * u, ey); }, COAL, line, false);
        };
        switch (expr) {
            case 'surprised':
                [-1, 1].forEach(function (s, i) {
                    paper(c, () => blob(c, hx + s * E, ey, 0.1 * u, 0.115 * u, 500 + i, 0.04), '#ffffff');
                    blob(c, hx + s * E, ey, 0.1 * u, 0.115 * u, 500 + i, 0.04);
                    c.strokeStyle = '#8b9ab4'; c.lineWidth = Math.max(1, 0.015 * u); c.stroke();
                    coal(c, hx + s * E, ey + 0.015 * u, 0.055 * u, 502 + i);
                    strip(c, () => { c.beginPath(); c.moveTo(hx + s * E - 0.08 * u, ey - 0.2 * u); c.quadraticCurveTo(hx + s * E, ey - 0.27 * u, hx + s * E + 0.08 * u, ey - 0.2 * u); }, COAL, line * 0.8, false);
                });
                paper(c, () => blob(c, hx, hy + 0.25 * u, 0.07 * u, 0.09 * u, 505, 0.08), COAL);
                break;
            case 'silly':
                coal(c, hx - E, ey, 0.065 * u, 510);
                strip(c, () => { c.beginPath(); c.moveTo(hx + E - 0.075 * u, ey + 0.02 * u); c.quadraticCurveTo(hx + E, ey - 0.09 * u, hx + E + 0.075 * u, ey + 0.02 * u); }, COAL, line, false);
                smile(c, hx, hy, u, 5, Math.PI * 0.22, Math.PI * 0.78, 0.26 * u, 0.24 * u, 512);
                paper(c, () => blob(c, hx + 0.07 * u, hy + 0.3 * u, 0.07 * u, 0.085 * u, 518, 0.05), '#f27d9c');
                break;
            case 'sleepy':
                closed(hx - E); closed(hx + E);
                smile(c, hx, hy, u, 3, Math.PI * 0.35, Math.PI * 0.65, 0.2 * u, 0.22 * u, 520);
                for (let k = 0; k < 3; k++) {
                    const p = (t * 0.35 + k / 3) % 1;
                    const size = (0.16 + 0.12 * p) * u;
                    c.globalAlpha = Math.sin(p * Math.PI);
                    c.font = '800 ' + size.toFixed(1) + "px 'Baloo 2', 'Trebuchet MS', sans-serif";
                    c.lineWidth = Math.max(2, size * 0.18); c.lineJoin = 'round';
                    c.strokeStyle = '#ffffff'; c.strokeText('z', hx + 0.45 * u + p * 0.4 * u, hy - 0.35 * u - p * 0.75 * u);
                    c.fillStyle = '#4b5e9c'; c.fillText('z', hx + 0.45 * u + p * 0.4 * u, hy - 0.35 * u - p * 0.75 * u);
                    c.globalAlpha = 1;
                }
                break;
            case 'cool':
                strip(c, () => { c.beginPath(); c.moveTo(hx - E, ey); c.lineTo(hx + E, ey); }, '#1d1b26', line, false);
                [-1, 1].forEach(function (s, i) {
                    paper(c, () => blob(c, hx + s * E, ey + 0.01 * u, 0.135 * u, 0.095 * u, 530 + i, 0.03), '#1d1b26');
                    strip(c, () => { c.beginPath(); c.moveTo(hx + s * E - 0.07 * u, ey - 0.02 * u); c.lineTo(hx + s * E - 0.02 * u, ey - 0.06 * u); }, '#ffffff', Math.max(1, 0.025 * u), false);
                });
                for (let i = 0; i < 4; i++) {
                    const f = i / 3;
                    coal(c, hx - 0.15 * u + f * 0.32 * u, hy + 0.22 * u - f * f * 0.09 * u, 0.04 * u, 535 + i);
                }
                break;
            default: // happy
                coal(c, hx - E, ey, 0.065 * u, 540);
                coal(c, hx + E, ey, 0.065 * u, 541);
                smile(c, hx, hy, u, 5, Math.PI * 0.22, Math.PI * 0.78, 0.26 * u, 0.24 * u, 542);
        }
        sh = keepSh;
    }

    function drawNose(c, hx, hy, u, style) {
        const keepSh = sh; sh = 0;
        const ny = hy + 0.04 * u;
        switch (style) {
            case 'button':
                paper(c, () => blob(c, hx, ny, 0.085 * u, 0.085 * u, 600, 0.04), '#8a5a3c');
                blob(c, hx, ny, 0.06 * u, 0.06 * u, 601, 0.04); c.strokeStyle = '#a97650'; c.lineWidth = Math.max(1, 0.012 * u); c.stroke();
                [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (d, i) {
                    blob(c, hx + d[0] * 0.022 * u, ny + d[1] * 0.022 * u, 0.012 * u, 0.012 * u, 602 + i, 0.1); c.fillStyle = '#4e3222'; c.fill();
                });
                break;
            case 'pinecone':
                paper(c, () => blob(c, hx, ny + 0.01 * u, 0.075 * u, 0.11 * u, 610, 0.05), '#8b5a2b');
                c.strokeStyle = '#5e3b1b'; c.lineWidth = Math.max(1, 0.014 * u);
                for (let row = 0; row < 3; row++) {
                    for (let k = -1; k <= 1; k += 2) {
                        c.beginPath();
                        c.arc(hx + k * 0.025 * u, ny - 0.05 * u + row * 0.045 * u, 0.025 * u, 0.15 * Math.PI, 0.85 * Math.PI);
                        c.stroke();
                    }
                }
                break;
            case 'berry':
                paper(c, () => blob(c, hx + 0.07 * u, ny - 0.07 * u, 0.06 * u, 0.028 * u, 621, 0.08, -0.6), '#3f9a4e');
                paper(c, () => blob(c, hx, ny, 0.08 * u, 0.078 * u, 620, 0.03), '#d6283b');
                paper(c, () => blob(c, hx - 0.025 * u, ny - 0.03 * u, 0.02 * u, 0.014 * u, 622, 0.1, -0.5), '#ffd6dc', false);
                break;
            default: { // carrot
                const j = Math.max(0.5, 0.008 * u);
                paper(c, () => poly(c, [[hx - 0.03 * u, ny - 0.06 * u], [hx - 0.03 * u, ny + 0.06 * u], [hx + 0.44 * u, ny + 0.035 * u]], 630, j), '#f08a24');
                c.strokeStyle = '#c9661a'; c.lineWidth = Math.max(1, 0.014 * u); c.lineCap = 'round';
                [[0.08, -0.04, 0.1, 0.0], [0.18, 0.03, 0.2, 0.0], [0.28, -0.015, 0.3, 0.01]].forEach(function (s) {
                    c.beginPath(); c.moveTo(hx + s[0] * u, ny + s[1] * u); c.lineTo(hx + s[2] * u, ny + s[3] * u); c.stroke();
                });
            }
        }
        sh = keepSh;
    }

    function drawHat(c, hx, hy, u, style) {
        const keepSh = sh; sh = 0;
        const top = hy - 0.41 * u, j = Math.max(0.6, 0.008 * u);
        c.save();
        c.translate(hx, top); c.rotate(-0.07); c.translate(-hx, -top);
        switch (style) {
            case 'bobble': {
                const dome = arcPts(hx, top + 0.06 * u, 0.55 * u, 0.6 * u, Math.PI, TAU, 18);
                paper(c, () => poly(c, dome, 700, j), '#2f8f9d');
                c.save(); poly(c, dome, 700, j); c.clip();
                c.fillStyle = '#f2e6cf';
                c.fillRect(hx - 0.6 * u, top - 0.22 * u, 1.2 * u, 0.09 * u);
                c.fillRect(hx - 0.6 * u, top - 0.42 * u, 1.2 * u, 0.08 * u);
                c.restore();
                paper(c, () => poly(c, [[hx - 0.58 * u, top + 0.13 * u], [hx + 0.58 * u, top + 0.13 * u], [hx + 0.57 * u, top - 0.07 * u], [hx - 0.57 * u, top - 0.07 * u]], 701, j), '#256f7a');
                c.strokeStyle = '#1b5660'; c.lineWidth = Math.max(1, 0.018 * u);
                for (let i = -5; i <= 5; i++) { c.beginPath(); c.moveTo(hx + i * 0.1 * u, top - 0.05 * u); c.lineTo(hx + i * 0.1 * u, top + 0.11 * u); c.stroke(); }
                paper(c, () => blob(c, hx, top - 0.6 * u, 0.17 * u, 0.16 * u, 702, 0.14), '#f6ecda');
                break;
            }
            case 'cowboy':
                paper(c, () => poly(c, [[hx - 0.32 * u, top], [hx - 0.36 * u, top - 0.5 * u], [hx - 0.13 * u, top - 0.58 * u], [hx, top - 0.47 * u],
                    [hx + 0.13 * u, top - 0.58 * u], [hx + 0.36 * u, top - 0.5 * u], [hx + 0.32 * u, top]], 710, j), '#9a6235');
                paper(c, () => poly(c, [[hx - 0.33 * u, top - 0.04 * u], [hx + 0.33 * u, top - 0.04 * u], [hx + 0.335 * u, top - 0.13 * u], [hx - 0.335 * u, top - 0.13 * u]], 711, j), '#4f321d', false);
                paper(c, () => poly(c, [[hx - 0.88 * u, top - 0.22 * u], [hx - 0.55 * u, top + 0.03 * u], [hx, top + 0.08 * u], [hx + 0.55 * u, top + 0.03 * u],
                    [hx + 0.88 * u, top - 0.22 * u], [hx + 0.6 * u, top - 0.05 * u], [hx, top - 0.02 * u], [hx - 0.6 * u, top - 0.05 * u]], 712, j), '#b07443');
                break;
            case 'crown': {
                const P = [[-0.42, 0.04], [-0.46, -0.42], [-0.33, -0.18], [-0.22, -0.5], [-0.11, -0.18], [0, -0.58], [0.11, -0.18], [0.22, -0.5], [0.33, -0.18], [0.46, -0.42], [0.42, 0.04]];
                paper(c, () => poly(c, P.map(p => [hx + p[0] * u, top + p[1] * u]), 720, j), '#f3c23c');
                [[-0.46, -0.42], [-0.22, -0.5], [0, -0.58], [0.22, -0.5], [0.46, -0.42]].forEach(function (p, i) {
                    paper(c, () => blob(c, hx + p[0] * u, top + p[1] * u, 0.045 * u, 0.045 * u, 721 + i, 0.08), '#ffe38a', false);
                });
                [['#d6283b', -0.24], ['#2e6fd8', 0], ['#2f9e5b', 0.24]].forEach(function (g, i) {
                    paper(c, () => blob(c, hx + g[1] * u, top - 0.1 * u, 0.055 * u, 0.06 * u, 730 + i, 0.06), g[0], false);
                });
                break;
            }
            case 'bucket':
                paper(c, () => poly(c, [[hx - 0.5 * u, top + 0.06 * u], [hx + 0.5 * u, top + 0.06 * u], [hx + 0.37 * u, top - 0.62 * u], [hx - 0.37 * u, top - 0.62 * u]], 740, j), '#9aa7b6');
                paper(c, () => poly(c, [[hx - 0.5 * u, top + 0.06 * u], [hx + 0.5 * u, top + 0.06 * u], [hx + 0.48 * u, top - 0.05 * u], [hx - 0.48 * u, top - 0.05 * u]], 741, j), '#77869a', false);
                paper(c, () => poly(c, [[hx - 0.38 * u, top - 0.52 * u], [hx + 0.38 * u, top - 0.52 * u], [hx + 0.37 * u, top - 0.62 * u], [hx - 0.37 * u, top - 0.62 * u]], 742, j), '#77869a', false);
                c.strokeStyle = '#c3ccd7'; c.lineWidth = Math.max(1, 0.025 * u);
                [-0.25, 0.05, 0.3].forEach(function (f) { c.beginPath(); c.moveTo(hx + f * u, top - 0.06 * u); c.lineTo(hx + f * 0.78 * u, top - 0.5 * u); c.stroke(); });
                break;
            default: // top hat
                paper(c, () => poly(c, [[hx - 0.36 * u, top], [hx + 0.36 * u, top], [hx + 0.4 * u, top - 0.8 * u], [hx - 0.4 * u, top - 0.8 * u]], 750, j), '#26232e');
                paper(c, () => poly(c, [[hx - 0.365 * u, top - 0.08 * u], [hx + 0.365 * u, top - 0.08 * u], [hx + 0.375 * u, top - 0.24 * u], [hx - 0.375 * u, top - 0.24 * u]], 751, j), '#c8323f', false);
                paper(c, () => blob(c, hx, top + 0.01 * u, 0.64 * u, 0.09 * u, 752, 0.02), '#1d1b24');
        }
        c.restore();
        sh = keepSh;
    }

    const POSES = { waving: [-0.45, 0.95], cheering: [0.8, 0.8], relaxed: [-0.55, -0.55], pointing: [-0.5, 0.02] };

    function armGeo(g, u, style, t, side) {
        const pose = POSES[style] || POSES.relaxed;
        let ang = side < 0 ? pose[0] : pose[1];
        if (!reduced) {
            if (style === 'waving' && side > 0) ang += Math.sin(t * 5) * 0.2;
            if (style === 'cheering') ang += Math.sin(t * 3 + (side > 0 ? 0 : 1.5)) * 0.06;
        }
        const sx = g.mx + side * g.mr * 0.8, sy = g.my - g.mr * 0.12, L = 1.45 * u;
        const dx = side * Math.cos(ang), dy = -Math.sin(ang);
        return { sx, sy, ex: sx + dx * L, ey: sy + dy * L, dx, dy, L, side };
    }

    function stick(c, a, u) {
        const brown = '#7a5233';
        const nx = -a.dy, ny = a.dx;
        const mx = a.sx + a.dx * a.L * 0.5 + nx * 0.05 * u, my = a.sy + a.dy * a.L * 0.5 + ny * 0.05 * u;
        strip(c, () => { c.beginPath(); c.moveTo(a.sx, a.sy); c.quadraticCurveTo(mx, my, a.ex, a.ey); }, brown, 0.09 * u);
        const twig = function (f, turn, len) {
            const bx = a.sx + a.dx * a.L * f, by = a.sy + a.dy * a.L * f;
            const ca = Math.cos(turn), sa = Math.sin(turn);
            const tx = a.dx * ca - a.dy * sa, ty = a.dx * sa + a.dy * ca;
            strip(c, () => { c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + tx * len * u, by + ty * len * u); }, brown, 0.05 * u);
        };
        twig(0.58, -0.7 * a.side, 0.32);
        twig(0.78, 0.7 * a.side, 0.22);
    }

    const MITTENS = {
        red: { main: '#d6323f', cuff: '#f3ead7' },
        striped: { main: '#2f6fd6', cuff: '#ffffff', stripe: '#ffffff' },
        spotted: { main: '#7b3fb8', cuff: '#ffd54a', dot: '#ffd54a' },
        gloves: { main: '#2f9e5b', cuff: '#1d7442' }
    };

    /** How big the mittens are, so they read clearly at the ends of the arms. */
    const MITTEN_SIZE = 1.5;

    /** A mitten at the end of an arm, pointing along (dx, dy). Drawn pointing right, then turned. */
    function mitten(c, x, y, dx, dy, side, u, style) {
        const M = MITTENS[style] || MITTENS.red, j = Math.max(0.5, 0.008 * u);
        const keepSh = sh; sh = 0;
        c.save();
        c.translate(x, y);
        c.rotate(Math.atan2(dy, dx));
        if (side < 0) c.scale(1, -1);
        c.scale(MITTEN_SIZE, MITTEN_SIZE);
        if (style === 'gloves') {
            for (let k = 0; k < 4; k++) {
                const a = -0.5 + k * 0.33;
                paper(c, () => blob(c, 0.14 * u + Math.cos(a) * 0.17 * u, Math.sin(a) * 0.15 * u, 0.075 * u, 0.036 * u, 800 + k, 0.05, a), M.main);
            }
            paper(c, () => blob(c, 0.06 * u, -0.15 * u, 0.06 * u, 0.035 * u, 805, 0.05, -1.1), M.main);
            paper(c, () => blob(c, 0.12 * u, 0, 0.12 * u, 0.12 * u, 806, 0.04), M.main);
        } else {
            paper(c, () => blob(c, 0.1 * u, -0.13 * u, 0.08 * u, 0.055 * u, 810, 0.05, -0.8), M.main);
            paper(c, () => blob(c, 0.2 * u, 0, 0.17 * u, 0.14 * u, 811, 0.03), M.main);
            c.save(); blob(c, 0.2 * u, 0, 0.17 * u, 0.14 * u, 811, 0.03); c.clip();
            c.fillStyle = M.stripe || M.dot || M.main;
            if (M.stripe) for (let k = 0; k < 3; k++) c.fillRect(0.08 * u + k * 0.1 * u, -0.2 * u, 0.035 * u, 0.4 * u);
            if (M.dot) [[0.13, -0.05], [0.24, 0.05], [0.3, -0.07], [0.16, 0.08]].forEach(function (d) { c.beginPath(); c.arc(d[0] * u, d[1] * u, 0.025 * u, 0, TAU); c.fill(); });
            c.restore();
        }
        paper(c, () => poly(c, [[-0.1 * u, -0.12 * u], [0.04 * u, -0.13 * u], [0.04 * u, 0.13 * u], [-0.1 * u, 0.12 * u]], 820, j), M.cuff);
        c.restore();
        sh = keepSh;
    }

    /**
     * The whole snowman. `st` maps each piece to { style, t0 } (t0 is when it
     * went on, for its little arrival animation); pieces not in `st` are not drawn.
     */
    function snowman(c, x, gy, u, st, t, wiggle) {
        const g = geo(x, gy, u);
        const age = k => (st[k] ? t - st[k].t0 : -1);
        const pop = (k, d) => { const a = age(k); return a < 0 ? 0 : easeOutBack(clamp(a / (d || 0.45), 0, 1)); };
        const drop = function (k, y, r) {
            const a = age(k);
            if (a < 0) return null;
            const e = easeOutBounce(clamp(a / 0.75, 0, 1));
            return (1 - e) * -(y + r + 20);
        };
        const scaled = function (k, ax, ay, draw) {
            const s = pop(k);
            if (s <= 0.01) return;
            c.save(); c.translate(ax, ay); c.scale(s, s); c.translate(-ax, -ay); draw(); c.restore();
        };
        const keepSh = sh;
        sh = Math.max(1.2, u * 0.06);
        c.save();
        if (wiggle) { c.translate(x, gy); c.rotate(wiggle); c.translate(-x, -gy); }

        if (st.arms) {
            [-1, 1].forEach(function (side) {
                const a = armGeo(g, u, st.arms.style, t, side);
                scaled('arms', a.sx, a.sy, function () {
                    stick(c, a, u);
                    if (st.mittens) scaled('mittens', a.ex, a.ey, () => mitten(c, a.ex, a.ey, a.dx, a.dy, side, u, st.mittens.style));
                });
            });
        }
        const dB = drop('bottom', g.by, g.br);
        if (dB !== null) ball(c, g.bx, g.by + dB, g.br, 900);
        const dM = drop('middle', g.my, g.mr);
        if (dM !== null) {
            ball(c, g.mx, g.my + dM, g.mr, 910);
            buttons(c, g.mx, g.my + dM, g.mr, u, 915);
        }
        const dH = drop('head', g.hy, g.hr);
        if (dH !== null) ball(c, g.hx, g.hy + dH, g.hr, 920);
        if (st.face) {
            const s = Math.min(pop('face'), st.expression ? pop('expression') : 1);
            if (s > 0.01) {
                c.save(); c.translate(g.hx, g.hy); c.scale(s, s); c.translate(-g.hx, -g.hy);
                drawFace(c, g.hx, g.hy, u, st.expression ? st.expression.style : 'happy', t);
                c.restore();
            }
        }
        if (st.nose) scaled('nose', g.hx, g.hy + 0.04 * u, () => drawNose(c, g.hx, g.hy, u, st.nose.style));
        if (st.hat) scaled('hat', g.hx, g.hy - 0.41 * u, () => drawHat(c, g.hx, g.hy, u, st.hat.style));
        c.restore();
        sh = keepSh;
    }

    // --- the animals ------------------------------------------------------------------
    //
    // Each is drawn facing right with its feet at (0, 0), in units of `s`.

    const ANIMAL_SIZE = { deer: 1.8, rabbit: 1.0, dog: 1.15, cat: 1.05 };

    function legs(c, xs, top, len, width, color, phase, moving) {
        xs.forEach(function (x, k) {
            const a = moving ? Math.sin(phase + (k % 2 ? Math.PI : 0) + (k > 1 ? 0.6 : 0)) * 0.38 : 0;
            strip(c, () => { c.beginPath(); c.moveTo(x, top); c.lineTo(x + Math.sin(a) * len, top + Math.cos(a) * len); }, color, width);
        });
    }

    function drawRabbit(c, s, phase, moving, t) {
        const hop = moving ? -Math.abs(Math.sin(phase)) * 0.35 * s : 0;
        c.translate(0, hop);
        paper(c, () => blob(c, -0.1 * s, -0.05 * s, 0.17 * s, 0.06 * s, 1000, 0.08), '#ddd6cd');
        paper(c, () => blob(c, -0.36 * s, -0.36 * s, 0.09 * s, 0.09 * s, 1001, 0.15), '#ffffff');
        paper(c, () => blob(c, 0, -0.3 * s, 0.34 * s, 0.25 * s, 1002, 0.04), '#ece7e1');
        paper(c, () => blob(c, -0.13 * s, -0.24 * s, 0.2 * s, 0.17 * s, 1003, 0.05), '#e2dcd4', false);
        paper(c, () => blob(c, 0.2 * s, -0.05 * s, 0.09 * s, 0.05 * s, 1004, 0.08), '#ddd6cd');
        [[0.24, -0.06], [0.34, -0.02]].forEach(function (e, i) {
            const ex = e[0] * s, ey = -0.8 * s, rot = e[1] + (moving ? 0 : Math.sin(t * 3 + i) * 0.08);
            paper(c, () => blob(c, ex, ey, 0.055 * s, 0.22 * s, 1005 + i, 0.05, rot), '#ece7e1');
            paper(c, () => blob(c, ex, ey + 0.02 * s, 0.025 * s, 0.15 * s, 1007 + i, 0.05, rot), '#f3b3c2', false);
        });
        paper(c, () => blob(c, 0.3 * s, -0.55 * s, 0.17 * s, 0.15 * s, 1009, 0.04), '#ece7e1');
        coal(c, 0.36 * s, -0.59 * s, 0.028 * s, 1010);
        paper(c, () => blob(c, 0.46 * s, -0.53 * s, 0.025 * s, 0.02 * s, 1011, 0.1), '#e98aa2', false);
    }

    function drawCat(c, s, phase, moving, t) {
        const fur = '#e08a3c', dark = '#c06a24';
        const sway = Math.sin(t * 2) * 0.06 * s;
        strip(c, () => { c.beginPath(); c.moveTo(-0.34 * s, -0.42 * s); c.quadraticCurveTo(-0.62 * s + sway, -0.6 * s, -0.5 * s + sway, -0.9 * s); }, fur, 0.07 * s);
        legs(c, [-0.26 * s, -0.14 * s, 0.18 * s, 0.3 * s], -0.32 * s, 0.3 * s, 0.075 * s, dark, phase, moving);
        paper(c, () => blob(c, 0, -0.42 * s, 0.38 * s, 0.16 * s, 1020, 0.04), fur);
        [-0.18, -0.04, 0.1].forEach((x, i) => paper(c, () => blob(c, x * s, -0.53 * s, 0.035 * s, 0.07 * s, 1021 + i, 0.1, 0.2), dark, false));
        paper(c, () => poly(c, [[0.28 * s, -0.66 * s], [0.31 * s, -0.86 * s], [0.4 * s, -0.7 * s]], 1025, 0.5), fur);
        paper(c, () => poly(c, [[0.42 * s, -0.7 * s], [0.5 * s, -0.86 * s], [0.53 * s, -0.66 * s]], 1026, 0.5), fur);
        paper(c, () => blob(c, 0.42 * s, -0.58 * s, 0.17 * s, 0.15 * s, 1027, 0.04), fur);
        coal(c, 0.47 * s, -0.62 * s, 0.026 * s, 1028);
        paper(c, () => blob(c, 0.57 * s, -0.56 * s, 0.022 * s, 0.018 * s, 1029, 0.1), '#e98aa2', false);
        c.strokeStyle = '#5a4030'; c.lineWidth = Math.max(1, 0.012 * s);
        [-0.04, 0.02].forEach(function (d) { c.beginPath(); c.moveTo(0.56 * s, -0.54 * s); c.lineTo(0.72 * s, -0.54 * s + d * s * 2); c.stroke(); });
    }

    function drawDog(c, s, phase, moving, t) {
        const fur = '#c99a5e', dark = '#8a5f35';
        const wag = Math.sin(t * 12) * 0.25;
        strip(c, () => { c.beginPath(); c.moveTo(-0.38 * s, -0.55 * s); c.lineTo(-0.38 * s - Math.cos(0.9 + wag) * 0.28 * s, -0.55 * s - Math.sin(0.9 + wag) * 0.28 * s); }, fur, 0.08 * s);
        legs(c, [-0.3 * s, -0.17 * s, 0.2 * s, 0.33 * s], -0.38 * s, 0.36 * s, 0.09 * s, '#b5864c', phase, moving);
        paper(c, () => blob(c, 0, -0.5 * s, 0.42 * s, 0.2 * s, 1040, 0.04), fur);
        paper(c, () => blob(c, -0.12 * s, -0.58 * s, 0.13 * s, 0.09 * s, 1041, 0.08), dark, false);
        paper(c, () => poly(c, [[0.3 * s, -0.6 * s], [0.4 * s, -0.6 * s], [0.42 * s, -0.68 * s], [0.31 * s, -0.68 * s]], 1042, 0.5), '#d83a3a');
        paper(c, () => blob(c, 0.44 * s, -0.75 * s, 0.19 * s, 0.17 * s, 1043, 0.04), fur);
        paper(c, () => blob(c, 0.6 * s, -0.69 * s, 0.13 * s, 0.085 * s, 1044, 0.05), '#e2c08f');
        coal(c, 0.72 * s, -0.72 * s, 0.035 * s, 1045);
        coal(c, 0.5 * s, -0.8 * s, 0.028 * s, 1046);
        paper(c, () => blob(c, 0.36 * s, -0.72 * s, 0.07 * s, 0.15 * s, 1047, 0.06, 0.25 + Math.sin(t * 4) * 0.05), dark);
    }

    function drawDeer(c, s, phase, moving, t) {
        const fur = '#a86a3c';
        legs(c, [-0.36 * s, -0.24 * s, 0.24 * s, 0.36 * s], -0.72 * s, 0.7 * s, 0.065 * s, '#8a5530', phase, moving);
        paper(c, () => blob(c, -0.47 * s, -0.92 * s, 0.07 * s, 0.07 * s, 1060, 0.12), '#ffffff');
        paper(c, () => blob(c, 0, -0.86 * s, 0.5 * s, 0.2 * s, 1061, 0.03), fur);
        paper(c, () => poly(c, [[0.24 * s, -0.95 * s], [0.42 * s, -0.78 * s], [0.62 * s, -1.34 * s], [0.48 * s, -1.42 * s]], 1062, 0.8), fur);
        [[-0.2, -0.95], [-0.05, -0.92], [0.1, -0.96], [-0.12, -0.84]].forEach((p, i) => paper(c, () => blob(c, p[0] * s, p[1] * s, 0.03 * s, 0.025 * s, 1063 + i, 0.1), '#f4e6d0', false));
        const nod = moving ? 0 : Math.sin(t * 2) * 0.05;
        c.save(); c.translate(0.56 * s, -1.4 * s); c.rotate(nod); c.translate(-0.56 * s, 1.4 * s);
        strip(c, () => {
            c.beginPath();
            c.moveTo(0.52 * s, -1.5 * s); c.lineTo(0.44 * s, -1.82 * s); c.moveTo(0.47 * s, -1.68 * s); c.lineTo(0.34 * s, -1.76 * s);
            c.moveTo(0.6 * s, -1.5 * s); c.lineTo(0.68 * s, -1.84 * s); c.moveTo(0.65 * s, -1.7 * s); c.lineTo(0.78 * s, -1.76 * s);
        }, '#e3cfa6', 0.035 * s);
        paper(c, () => blob(c, 0.44 * s, -1.47 * s, 0.07 * s, 0.035 * s, 1068, 0.08, -0.5), fur);
        paper(c, () => blob(c, 0.64 * s, -1.42 * s, 0.18 * s, 0.1 * s, 1069, 0.04, 0.3), fur);
        coal(c, 0.62 * s, -1.46 * s, 0.025 * s, 1070);
        coal(c, 0.8 * s, -1.36 * s, 0.03 * s, 1071);
        c.restore();
    }

    const ANIMAL_DRAW = { rabbit: drawRabbit, cat: drawCat, dog: drawDog, deer: drawDeer };

    // --- the main canvas ----------------------------------------------------------------

    let canvas, ctx, W = 0, H = 0, DPR = 1;
    let insetB = 120, insetT = 70;
    let u = 40, cx = 0, groundY = 0, horizon = 0;
    let time = 0, last = 0;

    let st = {};               // the snowman being built
    let preview = null;        // { step, style } while a choice is highlighted
    let shownScene = 'blank', fromScene = 'blank', fadeT0 = -100;
    let flakes = [], confetti = [], hearts = [], animal = null, celebrateT0 = -100;
    const cache = {};
    let grain = null, grainPattern = null;

    function layout() {
        u = Math.max(8, Math.min((H - insetB - insetT) / 6.0, W / 4.9));
        cx = W / 2;
        groundY = H - insetB - 0.55 * u;
        horizon = groundY - Math.max(0.75 * u, H * 0.07);
        Object.keys(cache).forEach(k => delete cache[k]);
    }

    function makeFlakes() {
        const n = reduced ? 18 : Math.round(clamp(W * H / 9000, 40, 150));
        flakes = [];
        for (let i = 0; i < n; i++) {
            flakes.push({ x: Math.random() * W, y: Math.random() * H, r: rand(1.4, 3.6) * Math.max(1, Math.min(W, H) / 700), v: rand(14, 34), ph: rand(0, TAU), sw: rand(8, 22) });
        }
    }

    function resize() {
        DPR = Math.min(window.devicePixelRatio || 1, 2);
        W = window.innerWidth; H = window.innerHeight;
        canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        layout();
        makeFlakes();
    }

    function sceneCanvas(id) {
        let cv = cache[id];
        if (cv) return cv;
        cv = document.createElement('canvas');
        cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
        const c = cv.getContext('2d');
        c.setTransform(DPR, 0, 0, DPR, 0, 0);
        const keep = sh;
        sh = Math.max(1.5, Math.min(W, H) * 0.006);
        try { (SCENES[id] || SCENES.blank).paint(c, W, H, horizon); } catch (e) { console.warn('[SB] scene', id, e); }
        sh = keep;
        cache[id] = cv;
        return cv;
    }

    function drawScene(id, alpha) {
        if (alpha <= 0) return;
        ctx.globalAlpha = alpha;
        ctx.drawImage(sceneCanvas(id), 0, 0, W, H);
        const sc = SCENES[id];
        if (sc && sc.anim) {
            const keep = sh;
            sh = Math.max(1.5, Math.min(W, H) * 0.006);
            sc.anim(ctx, W, H, horizon, time);
            sh = keep;
        }
        ctx.globalAlpha = 1;
    }

    function effectiveState() {
        const s = Object.assign({}, st);
        delete s.scene;
        if (preview && preview.step !== 'scene') s[preview.step] = { style: preview.style, t0: -100 };
        return s;
    }

    function effectiveScene() {
        if (preview && preview.step === 'scene') return preview.style;
        return st.scene ? st.scene.style : 'blank';
    }

    // --- celebration and the visiting animal -----------------------------------------

    function makeAnimal(id) {
        const s = u * (ANIMAL_SIZE[id] || 1);
        const behind = id === 'deer';
        return {
            id, s, behind,
            y: behind ? groundY - 0.4 * u : groundY + 0.32 * u,
            startX: -1.2 * s,
            stopX: cx - (behind ? 2.6 : 2.35) * u - (behind ? 0.6 * s : 0.5 * s),
            v: Math.max(W * 0.12, u * 1.8),
            wait: 2.0,
            t0: time + 1.1,
            greeted: false,
            hops: 0
        };
    }

    function animalAt(a) {
        const age = time - a.t0;
        if (age < 0) return null;
        const walk1 = (a.stopX - a.startX) / a.v;
        const step = a.id === 'rabbit' ? 7 : a.id === 'deer' ? 5 : 8;
        if (age < walk1) return { x: a.startX + a.v * age, moving: true, phase: age * step };
        if (age < walk1 + a.wait) return { x: a.stopX, moving: false, phase: 0, waiting: true };
        const x = a.stopX + a.v * (age - walk1 - a.wait);
        if (x > W + 2 * a.s) return 'gone';
        return { x, moving: true, phase: (age - walk1 - a.wait) * step };
    }

    function drawAnimal(a) {
        const p = animalAt(a);
        if (p === 'gone') { animal = null; return; }
        if (!p) return;
        if (p.waiting && !a.greeted) {
            a.greeted = true;
            hearts.push({ x: p.x + a.s * 0.4, y: a.y - a.s * (a.id === 'deer' ? 1.7 : 0.9), t0: time });
            if (window.SB.Sound) SB.Sound.hello();
        }
        if (a.id === 'rabbit' && p.moving) {
            const n = Math.floor(p.phase / Math.PI);
            if (n !== a.hops) { a.hops = n; if (window.SB.Sound) SB.Sound.hop(); }
        }
        const keep = sh;
        sh = Math.max(1.2, a.s * 0.05);
        ctx.save();
        ctx.translate(p.x, a.y);
        ANIMAL_DRAW[a.id](ctx, a.s, p.phase, p.moving, time);
        ctx.restore();
        sh = keep;
    }

    const CONFETTI_COLORS = ['#ffffff', '#ffe48a', '#ffc56b', '#ff9fb8', '#9fd8ff', '#bff0d4'];

    /**
     * The celebration fills the whole scene, not just the snowman: a burst
     * from the snowman out to the edges, a popper from each bottom corner,
     * snowflakes and stars drifting down across the full width, and sparkles
     * twinkling all over the sky. Sizes and speeds follow the window, so it
     * covers a phone and a wide screen alike. Reduced motion keeps a third.
     */
    function celebrate(animalId) {
        celebrateT0 = time;
        confetti = [];
        const n = m => Math.max(1, Math.round(m * (reduced ? 0.3 : 1)));
        const add = function (o) {
            confetti.push(Object.assign({
                rot: rand(0, TAU), vr: rand(-4, 4), s: rand(0.12, 0.22) * u,
                kind: Math.random() < 0.65 ? 'flake' : 'star', color: pick(CONFETTI_COLORS),
                age: 0, delay: 0, k: confetti.length, g: H * 0.2, drag: 0.4, sway: u * 0.6
            }, o));
        };

        // A burst from the snowman, out toward every edge.
        const y0 = groundY - 2.6 * u;
        for (let i = 0; i < n(60); i++) {
            const a = rand(0, TAU), f = rand(0.25, 1);
            add({ x: cx, y: y0, vx: Math.cos(a) * f * W * 0.75, vy: Math.sin(a) * f * H * 0.5 - H * 0.25, life: rand(2.6, 3.6) });
        }
        // A popper from each bottom corner, up and across the scene.
        [-1, 1].forEach(function (side) {
            for (let i = 0; i < n(36); i++) {
                add({ x: side < 0 ? -10 : W + 10, y: groundY, vx: -side * rand(0.15, 0.75) * W * 0.92, vy: -rand(0.75, 1.1) * H, delay: rand(0, 0.25), life: rand(2.8, 3.8) });
            }
        });
        // Snowflakes and stars drifting down over the whole width.
        for (let i = 0; i < n(70); i++) {
            const vy = rand(0.16, 0.28) * H;
            add({ x: rand(0, W), y: -rand(10, 40), vx: 0, vy, g: 0, drag: 1, sway: u * 1.5, delay: rand(0, 2.4), life: (groundY + 40) / vy });
        }
        // Sparkles twinkling all over the sky.
        for (let i = 0; i < n(26); i++) {
            add({
                kind: 'sparkle', x: rand(0.04, 0.96) * W, y: rand(insetT, groundY - 0.5 * u), vx: 0, vy: 0, g: 0, drag: 1, sway: 0, vr: rand(-1, 1),
                s: rand(0.14, 0.26) * u, color: pick(['#ffffff', '#ffe48a', '#fff3b0']), delay: rand(0.1, 3.0), life: rand(0.7, 1.1)
            });
        }
        animal = animalId ? makeAnimal(animalId) : null;
        hearts = [];
    }

    function updateConfetti(dt) {
        for (const p of confetti) {
            if (p.delay > 0) { p.delay -= dt; continue; }
            p.age += dt;
            const f = Math.pow(p.drag, dt);
            p.vx = p.vx * f + Math.sin(p.age * 3 + p.k) * p.sway * dt;
            p.vy = p.vy * f + p.g * dt;
            p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        }
        confetti = confetti.filter(p => p.age < p.life);
    }

    const EDGE = 'rgba(40, 40, 80, 0.35)';

    function drawConfetti() {
        for (const p of confetti) {
            if (p.delay > 0) continue;
            ctx.save();
            ctx.translate(p.x, p.y); ctx.rotate(p.rot);
            if (p.kind === 'sparkle') {
                // Grows, then shrinks away: a twinkle.
                const r = p.s * Math.sin(Math.PI * clamp(p.age / p.life, 0, 1)), w = r * 0.26;
                ctx.beginPath();
                [[0, -r], [w, -w], [r, 0], [w, w], [0, r], [-w, w], [-r, 0], [-w, -w]].forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
                ctx.closePath();
                ctx.fillStyle = p.color; ctx.fill();
                ctx.strokeStyle = EDGE; ctx.lineWidth = 1; ctx.stroke();
            } else {
                ctx.globalAlpha = clamp((p.life - p.age) / 0.6, 0, 1);
                if (p.kind === 'star') {
                    starPath(ctx, 0, 0, p.s, 0); ctx.fillStyle = p.color; ctx.fill();
                    ctx.strokeStyle = EDGE; ctx.lineWidth = 1; ctx.stroke();
                } else {
                    // A thin dark edge under each flake keeps it visible over snow.
                    const lw = Math.max(1.5, p.s * 0.22);
                    ctx.lineCap = 'round';
                    [[EDGE, lw + 2], [p.color, lw]].forEach(function (pass) {
                        ctx.strokeStyle = pass[0]; ctx.lineWidth = pass[1];
                        for (let i = 0; i < 3; i++) {
                            const a = i * Math.PI / 3;
                            ctx.beginPath(); ctx.moveTo(-Math.cos(a) * p.s, -Math.sin(a) * p.s); ctx.lineTo(Math.cos(a) * p.s, Math.sin(a) * p.s); ctx.stroke();
                        }
                    });
                }
            }
            ctx.restore();
        }
    }

    function drawHearts() {
        hearts = hearts.filter(hh => time - hh.t0 < 1.8);
        for (const hh of hearts) {
            const k = (time - hh.t0) / 1.8;
            ctx.globalAlpha = 1 - k;
            const keep = sh; sh = 2;
            paper(ctx, () => heartPath(ctx, hh.x, hh.y - k * u * 0.8, u * 0.22 * (0.6 + Math.min(1, k * 4) * 0.4)), '#e84a6a');
            sh = keep;
            ctx.globalAlpha = 1;
        }
    }

    function drawSnowfall(dt) {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = 'rgba(110, 130, 175, 0.45)';
        ctx.lineWidth = 1;
        for (const f of flakes) {
            if (!reduced) {
                f.y += f.v * dt; f.ph += dt * 0.8;
                if (f.y > H + 6) { f.y = -6; f.x = Math.random() * W; }
            }
            const x = f.x + Math.sin(f.ph) * f.sw;
            ctx.beginPath(); ctx.arc(x, f.y, f.r, 0, TAU); ctx.fill(); ctx.stroke();
        }
    }

    function makeGrain() {
        grain = document.createElement('canvas');
        grain.width = grain.height = 128;
        const g = grain.getContext('2d'), img = g.createImageData(128, 128);
        for (let i = 0; i < 128 * 128; i++) {
            const v = 226 + Math.random() * 29;
            img.data[i * 4] = v; img.data[i * 4 + 1] = v; img.data[i * 4 + 2] = v - 3; img.data[i * 4 + 3] = 255;
        }
        g.putImageData(img, 0, 0);
    }

    function addGrain(c, w, h) {
        if (!grain) makeGrain();
        if (!grainPattern || grainPattern.c !== c) grainPattern = { c, p: c.createPattern(grain, 'repeat') };
        c.save();
        c.globalCompositeOperation = 'multiply';
        c.globalAlpha = 0.5;
        c.fillStyle = grainPattern.p;
        c.fillRect(0, 0, w, h);
        c.restore();
    }

    function frame(now) {
        const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
        last = now; time += dt;

        const want = effectiveScene();
        if (want !== shownScene) { fromScene = shownScene; shownScene = want; fadeT0 = time; }
        const fade = clamp((time - fadeT0) / 0.55, 0, 1);
        if (fade < 1) drawScene(fromScene, 1);
        drawScene(shownScene, fade);

        if (animal && animal.behind) drawAnimal(animal);

        const ca = time - celebrateT0;
        const wiggle = !reduced && ca < 2.2 ? Math.sin(ca * 8) * 0.06 * (1 - ca / 2.2) : 0;
        snowman(ctx, cx, groundY, u, effectiveState(), time, wiggle);

        if (animal && !animal.behind) drawAnimal(animal);
        drawHearts();
        updateConfetti(dt);
        drawConfetti();
        drawSnowfall(dt);
        addGrain(ctx, W, H);
        requestAnimationFrame(frame);
    }

    // --- small pictures for buttons and menu tiles -----------------------------------------

    /** A picture of one choice, for its button. */
    function drawThumb(cv, step, style) {
        const c = cv.getContext('2d'), w = cv.width, h = cv.height, keep = sh;
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.clearRect(0, 0, w, h);
        const T = 100;
        try {
            if (step === 'scene') {
                sh = Math.max(1, h * 0.012);
                const sc = SCENES[style] || SCENES.blank;
                sc.paint(c, w, h, h * 0.66);
                if (sc.anim) sc.anim(c, w, h, h * 0.66, 1);
            } else {
                c.fillStyle = '#cddcee'; c.fillRect(0, 0, w, h);
                sh = 0;
                paper(c, () => waveTop(c, w, h, h * 0.84, h * 0.02, 1.3, 77), '#eef3fa', false);
                if (step === 'expression' || step === 'nose' || step === 'hat') {
                    const uu = step === 'hat' ? h / 1.75 : h / 1.2;
                    const hx = step === 'nose' ? w * 0.42 : w / 2, hy = step === 'hat' ? h * 0.74 : h * 0.54;
                    sh = Math.max(1, uu * 0.05);
                    ball(c, hx, hy, 0.5 * uu, 11);
                    drawFace(c, hx, hy, uu, step === 'expression' ? style : 'happy', 0.9);
                    if (step === 'nose') drawNose(c, hx, hy, uu, style);
                    if (step === 'hat') drawHat(c, hx, hy, uu, style);
                } else if (step === 'arms') {
                    const uu = h / 3.3, g = { mx: w / 2, my: h * 0.66, mr: 0.72 * uu };
                    sh = Math.max(1, uu * 0.06);
                    [-1, 1].forEach(side => stick(c, armGeo(g, uu, style, 0, side), uu));
                    ball(c, g.mx, g.my, g.mr, 12);
                    buttons(c, g.mx, g.my, g.mr, uu, 13);
                } else if (step === 'mittens') {
                    const uu = h * 1.2;
                    sh = Math.max(1, uu * 0.025);
                    const a = { sx: w * 0.05, sy: h * 1.05, dx: Math.cos(-0.6), dy: Math.sin(-0.6), L: 0, side: 1 };
                    a.ex = w * 0.42; a.ey = h * 0.62; a.L = Math.hypot(a.ex - a.sx, a.ey - a.sy);
                    a.dx = (a.ex - a.sx) / a.L; a.dy = (a.ey - a.sy) / a.L;
                    strip(c, () => { c.beginPath(); c.moveTo(a.sx, a.sy); c.lineTo(a.ex, a.ey); }, '#7a5233', 0.09 * uu);
                    mitten(c, a.ex, a.ey, a.dx, a.dy, 1, uu / MITTEN_SIZE, style);
                }
            }
            addGrain(c, w, h);
        } catch (e) {
            console.warn('[SB] thumb', step, style, e);
        }
        sh = keep;
    }

    /** A whole snowman in a scene, for the menu tiles. */
    function drawPicture(cv, state) {
        const c = cv.getContext('2d'), w = cv.width, h = cv.height, keep = sh;
        c.setTransform(1, 0, 0, 1, 0, 0);
        sh = Math.max(1, h * 0.012);
        const hy = h * 0.72;
        (SCENES[state.scene && state.scene.style] || SCENES.blank).paint(c, w, h, hy);
        const s = Object.assign({}, state); delete s.scene;
        snowman(c, w / 2, h * 0.93, h / 6.6, s, 100, 0);
        addGrain(c, w, h);
        sh = keep;
    }

    // --- state ----------------------------------------------------------------------------

    function randomState(steps) {
        const s = {};
        (steps || ['scene', 'bottom', 'middle', 'head', 'face', 'expression', 'nose', 'hat', 'arms', 'mittens']).forEach(function (k) {
            s[k] = { style: OPTIONS[k] ? pick(OPTIONS[k]).id : true, t0: -100 };
        });
        return s;
    }

    function init(el) {
        canvas = el;
        ctx = canvas.getContext('2d');
        resize();
        window.addEventListener('resize', resize);
        last = performance.now();
        requestAnimationFrame(frame);
    }

    return {
        OPTIONS,
        option,
        init,
        /** Room the buttons take at the bottom and the banner at the top, so the snowman fits between. */
        setInsets: function (bottom, top) {
            bottom = Math.round(bottom); top = Math.round(top);
            if (bottom === insetB && top === insetT) return;
            insetB = bottom; insetT = top;
            if (canvas) layout();
        },
        place: function (step, style) { st[step] = { style: style, t0: time }; },
        clear: function () { st = {}; preview = null; animal = null; confetti = []; hearts = []; celebrateT0 = -100; },
        setPreview: function (step, style) { preview = step ? { step, style } : null; },
        celebrate,
        /**
         * Show a finished snowman straight away (behind the main menu, and in
         * My Snowmen). With `fade`, the scene behind it crossfades from the last one.
         */
        showcase: function (state, fade) {
            st = {};
            Object.keys(state).forEach(k => { st[k] = { style: state[k].style, t0: -100 }; });
            preview = null; animal = null; confetti = []; hearts = []; celebrateT0 = -100;
            if (!fade) { shownScene = fromScene = effectiveScene(); fadeT0 = -100; }
        },
        /** The styles of the snowman on screen, for saving: { scene: 'forest', hat: 'crown', ... }. */
        styles: function () {
            const o = {};
            Object.keys(st).forEach(k => { if (typeof st[k].style === 'string') o[k] = st[k].style; });
            return o;
        },
        randomState,
        drawThumb,
        drawPicture,
        /** What is on screen right now (for testing). */
        stats: function () {
            return { pieces: Object.keys(st), preview, scene: shownScene, animal: animal ? animal.id : null, confetti: confetti.length, u: Math.round(u), groundY: Math.round(groundY) };
        }
    };
})();
