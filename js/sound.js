/**
 * Snowman Builder - sound effects, winter music and speech.
 *
 * NO WEB AUDIO. An AudioContext can take down the renderer in the hub's
 * Electron desktop build (hub-reference/ACCESSIBILITY.md section 5), so every
 * sound, the music included, is synthesised here sample by sample into a small
 * WAV file in memory and played through the hub's SafeAudio, which uses plain
 * <audio> elements. (The same approach as the NARBE Magic Button demo.)
 *
 * The music is an original, gentle music-box waltz written for this game.
 * Rendering happens in small slices after boot, so nothing blocks the menu.
 */

window.SB = window.SB || {};

SB.Sound = (function () {
    'use strict';

    const SR = 24000;
    const TAU = Math.PI * 2;
    const rand = (a, b) => a + Math.random() * (b - a);
    const pick = a => a[Math.floor(Math.random() * a.length)];

    // A major pentatonic, two octaves and a bit: nothing in it can clash.
    const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760];
    const SPARKLE = [1567.98, 1760, 2093, 2349.32, 2637.02, 3135.96];

    const SFX_LEVEL = 0.7;     // effects, under the spoken voice
    const MUSIC_LEVEL = 0.2;   // quiet, so it never covers the words

    const ready = {};          // family -> list of SafeAudio names that have loaded

    // --- the synthesiser (from the demo) ------------------------------------------

    function buffer(seconds) { return new Float32Array(Math.ceil(seconds * SR)); }

    function envAt(t, attack, peak, decay) {
        if (t < 0) return 0;
        if (t < attack) return 0.0001 * Math.pow(peak / 0.0001, t / attack);
        const u = t - attack;
        if (u > decay) return 0;
        return peak * Math.pow(0.0001 / peak, u / decay);
    }

    function sweep(t, f0, f1, T) {
        if (f0 === f1) return f0;
        const u = Math.min(1, Math.max(0, t / T));
        return f0 * Math.pow(f1 / f0, u);
    }

    function wave(type, ph) {
        if (type === 'triangle') return 4 * Math.abs(ph - 0.5) - 1;
        return Math.sin(TAU * ph);
    }

    function tone(out, t0, type, f0, f1, dur, peak, attack, vib) {
        f1 = f1 || f0;
        attack = attack || 0.005;
        const T = attack + dur;
        const s0 = Math.floor(t0 * SR), n = Math.ceil((T + 0.02) * SR);
        let ph = Math.random();
        for (let i = 0; i < n && s0 + i < out.length; i++) {
            const t = i / SR;
            let f = sweep(t, f0, f1, T);
            if (vib) f *= 1 + vib.depth * Math.sin(TAU * vib.rate * t);
            ph += f / SR;
            ph -= Math.floor(ph);
            out[s0 + i] += wave(type, ph) * envAt(t, attack, peak, dur);
        }
    }

    function coeffs(type, fc, Q) {
        fc = Math.min(fc, SR * 0.45);
        const w = TAU * fc / SR, cs = Math.cos(w), sn = Math.sin(w), a = sn / (2 * Q);
        let b0, b1, b2;
        if (type === 'lowpass') { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = (1 - cs) / 2; }
        else if (type === 'highpass') { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = (1 + cs) / 2; }
        else { b0 = a; b1 = 0; b2 = -a; }
        const a0 = 1 + a;
        return [b0 / a0, b1 / a0, b2 / a0, (-2 * cs) / a0, (1 - a) / a0];
    }

    function noise(out, t0, dur, type, f0, f1, peak, attack, Q) {
        Q = Q || (type === 'bandpass' ? 1 : 0.9);
        const T = attack + dur;
        const s0 = Math.floor(t0 * SR), n = Math.ceil((T + 0.02) * SR);
        let c = coeffs(type, f0, Q), x1 = 0, x2 = 0, y1 = 0, y2 = 0;
        for (let i = 0; i < n && s0 + i < out.length; i++) {
            const t = i / SR;
            if ((i & 15) === 0) c = coeffs(type, sweep(t, f0, f1, T), Q);
            const x = Math.random() * 2 - 1;
            const y = c[0] * x + c[1] * x1 + c[2] * x2 - c[3] * y1 - c[4] * y2;
            x2 = x1; x1 = x; y2 = y1; y1 = y;
            out[s0 + i] += y * envAt(t, attack, peak, dur);
        }
    }

    function finish(out, target) {
        let peak = 0;
        for (let i = 0; i < out.length; i++) {
            out[i] = Math.tanh(out[i] * 1.4) / 1.4;
            const a = Math.abs(out[i]);
            if (a > peak) peak = a;
        }
        if (peak > 0) {
            const k = target / peak;
            for (let i = 0; i < out.length; i++) out[i] *= k;
        }
        const fade = Math.min(out.length, Math.floor(SR * 0.01));
        for (let i = 0; i < fade; i++) out[out.length - 1 - i] *= i / fade;
        return out;
    }

    function toWavUrl(samples) {
        const n = samples.length;
        const view = new DataView(new ArrayBuffer(44 + n * 2));
        const str = (o, s) => { for (let i = 0; i < s.length; i++) view.setUint8(o + i, s.charCodeAt(i)); };
        str(0, 'RIFF'); view.setUint32(4, 36 + n * 2, true); str(8, 'WAVE');
        str(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
        view.setUint16(22, 1, true); view.setUint32(24, SR, true); view.setUint32(28, SR * 2, true);
        view.setUint16(32, 2, true); view.setUint16(34, 16, true);
        str(36, 'data'); view.setUint32(40, n * 2, true);
        for (let i = 0; i < n; i++) {
            view.setInt16(44 + i * 2, Math.max(-32768, Math.min(32767, Math.round(samples[i] * 32767))), true);
        }
        return URL.createObjectURL(new Blob([view.buffer], { type: 'audio/wav' }));
    }

    // --- the effects -------------------------------------------------------------

    /** A snowball landing: a soft, crunchy pat in the snow. */
    function pat(out) {
        noise(out, 0, rand(0.22, 0.3), 'lowpass', rand(900, 1300), 140, 0.6, 0.004);
        tone(out, 0, 'sine', rand(105, 125), 62, 0.22, 0.55, 0.004);
        for (let i = 0; i < 6; i++) noise(out, 0.01 + Math.random() * 0.12, 0.03, 'highpass', 2500, 3800, rand(0.04, 0.09), 0.002);
    }

    /** A piece going on: a bright pop and a music-box note that climbs with each step. */
    function popNote(out, f) {
        tone(out, 0, 'sine', f * 0.5, f, 0.07, 0.3, 0.002);
        tone(out, 0.03, 'sine', f * 2, f * 2, 0.7, 0.2, 0.002);
        tone(out, 0.03, 'sine', f * 5.4, f * 5.4, 0.2, 0.04, 0.002);
        noise(out, 0, 0.02, 'highpass', 2500, 4000, 0.06, 0.001);
    }

    /** A new scene: a soft breeze rising into a shimmer. */
    function sceneSound(out) {
        noise(out, 0, 1.0, 'bandpass', 300, 1500, 0.22, 0.3);
        for (let i = 0; i < 7; i++) {
            const f = NOTES[i + 1];
            tone(out, 0.12 + i * 0.07, 'triangle', f, f, 0.7, 0.09);
        }
    }

    /** The arms going in: a quick swish. */
    function swish(out) { noise(out, 0, 0.22, 'bandpass', 500, 2200, 0.3, 0.03, 1.4); }

    /** The finished snowman: a strummed chord, or a short happy jingle. */
    function chord(out) {
        [0, 2, 4, 5, 7].forEach((n, i) => {
            const f = NOTES[n];
            tone(out, i * 0.06, 'triangle', f, f, 1.6, 0.16);
            tone(out, i * 0.06, 'sine', f * 2, f * 2, 1.0, 0.06);
        });
        for (let i = 0; i < 5; i++) tone(out, 0.5 + i * 0.08, 'sine', SPARKLE[i], 0, 0.4, 0.04);
    }
    function jingle(out, tune) {
        tune.forEach((n, i) => {
            const f = NOTES[n];
            tone(out, i * 0.13, 'sine', f, f, 0.3, 0.28, 0.003);
            tone(out, i * 0.13, 'sine', f * 4, f * 4, 0.08, 0.06, 0.002);
        });
        const end = tune.length * 0.13;
        [0, 2, 5].forEach(n => tone(out, end, 'triangle', NOTES[n] * 2, 0, 0.9, 0.12));
    }

    /** The visiting animal says hello: two soft rising notes. */
    function hello(out) {
        tone(out, 0, 'sine', 784, 784, 0.35, 0.25, 0.01);
        tone(out, 0.16, 'sine', 1046.5, 1046.5, 0.5, 0.25, 0.01);
        for (let i = 0; i < 3; i++) tone(out, 0.3 + i * 0.06, 'sine', pick(SPARKLE), 0, 0.2, 0.03);
    }

    /** A rabbit's hop. */
    function hop(out) {
        tone(out, 0, 'sine', rand(150, 190), rand(300, 360), 0.12, 0.25, 0.005);
        noise(out, 0.1, 0.05, 'lowpass', 600, 200, 0.08, 0.003);
    }

    // --- the music ---------------------------------------------------------------
    //
    // An original waltz in C major, 66 beats a minute: a music-box tune over soft
    // pads and a quiet bass, with a little echo. Twelve bars, about 33 seconds,
    // made to loop seamlessly (the echo tail wraps round to the start).

    const MIDI = m => 440 * Math.pow(2, (m - 69) / 12);
    const CHORDS = {
        C: [48, 60, 64, 67], Am: [45, 57, 60, 64], F: [41, 53, 57, 60], G: [43, 55, 59, 62], Em: [40, 52, 55, 59]
    };
    const PROGRESSION = ['C', 'Am', 'F', 'G', 'C', 'Em', 'F', 'C', 'Am', 'F', 'G', 'C'];
    // [midi note, beat in bar, length in beats]
    const TUNE = [
        [[76, 0, 1], [79, 1, 1], [84, 2, 1]],
        [[81, 0, 1], [84, 1, 1], [76, 2, 1]],
        [[77, 0, 1], [81, 1, 1], [84, 2, 0.5], [81, 2.5, 0.5]],
        [[79, 0, 2], [74, 2, 1]],
        [[76, 0, 1], [79, 1, 1], [88, 2, 1]],
        [[86, 0, 1], [83, 1, 1], [79, 2, 1]],
        [[81, 0, 1], [84, 1, 1], [77, 2, 1]],
        [[76, 0, 2], [79, 2, 1]],
        [[81, 0, 1], [76, 1, 0.5], [81, 1.5, 0.5], [84, 2, 1]],
        [[84, 0, 1], [81, 1, 1], [77, 2, 1]],
        [[74, 0, 1], [79, 1, 1], [83, 2, 1]],
        [[84, 0, 3]]
    ];

    function musicJobs() {
        const beat = 60 / 66, bar = beat * 3;
        const length = PROGRESSION.length * bar;
        const out = buffer(length + 3);
        const jobs = [];
        PROGRESSION.forEach(function (name, b) {
            const t = b * bar, ch = CHORDS[name];
            jobs.push(function () {
                // Quiet bass on the downbeat, and a soft pad under the bar.
                tone(out, t, 'triangle', MIDI(ch[0]), 0, bar * 0.85, 0.11, 0.02);
                for (let i = 1; i < 4; i++) tone(out, t + 0.02 * i, 'sine', MIDI(ch[i]), 0, bar * 1.05, 0.035, 0.5);
            });
            TUNE[b].forEach(function (n) {
                jobs.push(function () {
                    const f = MIDI(n[0]), at = t + n[1] * beat;
                    tone(out, at, 'sine', f, 0, 1.5 + n[2] * 0.4, 0.2, 0.004);
                    tone(out, at, 'sine', f * 2, 0, 0.6, 0.045, 0.003);
                    tone(out, at, 'sine', f * 5.4, 0, 0.18, 0.015, 0.002);
                });
            });
        });
        jobs.push(function () {
            // A little echo, then wrap the tail round so the loop has no seam.
            const d = Math.round(beat * 0.75 * SR);
            for (let i = d; i < out.length; i++) out[i] += out[i - d] * 0.28;
            const n = Math.round(length * SR);
            for (let i = n; i < out.length; i++) out[i - n] += out[i];
            // finish() also fades the last 10 ms, which is too short to hear at the loop point.
            return finish(out.subarray(0, n), 0.5);
        });
        return jobs;
    }

    // --- what gets rendered ----------------------------------------------------------

    const RECIPES = [];
    function add(family, seconds, target, draw) { RECIPES.push({ family, seconds, target, draw }); }

    add('blip', 0.08, 0.35, o => tone(o, 0, 'sine', 700, 760, 0.05, 0.5, 0.004));
    add('choose', 0.2, 0.45, o => { tone(o, 0, 'sine', 660, 660, 0.08, 0.4); tone(o, 0.07, 'sine', 990, 990, 0.1, 0.4); });
    for (let v = 0; v < 3; v++) add('pat', 0.4, 0.75, pat);
    NOTES.forEach((f, i) => add('pop-' + i, 0.8, 0.55, o => popNote(o, f)));
    for (let v = 0; v < 2; v++) add('scene', 1.3, 0.55, sceneSound);
    for (let v = 0; v < 2; v++) add('swish', 0.3, 0.4, swish);
    add('finish', 2.2, 0.7, chord);
    add('finish', 1.8, 0.7, o => jingle(o, [0, 2, 4, 7, 4, 7]));
    add('finish', 1.8, 0.7, o => jingle(o, [4, 2, 0, 2, 4, 5, 7]));
    add('hello', 0.9, 0.5, hello);
    for (let v = 0; v < 3; v++) add('hop', 0.22, 0.4, hop);

    let renderedUpTo = 0;
    let music = null;               // { jobs, done } while rendering
    let musicReady = false, musicEl = null, unlocked = false;

    function renderSome() {
        const until = performance.now() + 12;
        while (renderedUpTo < RECIPES.length && performance.now() < until) {
            const r = RECIPES[renderedUpTo];
            const name = 'sb-' + r.family + '-' + renderedUpTo;
            renderedUpTo++;
            try {
                const out = buffer(r.seconds);
                r.draw(out);
                window.SafeAudio.preload(name, toWavUrl(finish(out, r.target)));
                (ready[r.family] = ready[r.family] || []).push(name);
            } catch (e) {
                console.warn('[SB] Could not build sound', r.family, e);
            }
        }
        if (renderedUpTo < RECIPES.length) { setTimeout(renderSome, 0); return; }
        if (!music) { music = { jobs: musicJobs(), done: 0 }; setTimeout(renderMusic, 200); }
    }

    function renderMusic() {
        const until = performance.now() + 12;
        while (music.done < music.jobs.length && performance.now() < until) {
            const job = music.jobs[music.done++];
            try {
                const result = job();
                if (result) {
                    window.SafeAudio.preload('sb-music', toWavUrl(result));
                    musicReady = true;
                    startMusic();
                }
            } catch (e) {
                console.warn('[SB] Could not build the music', e);
                music.done = music.jobs.length;
            }
        }
        if (music.done < music.jobs.length) setTimeout(renderMusic, 0);
    }

    // --- playing ------------------------------------------------------------------

    function on() { return SB.Settings.get('sound') && !!window.SafeAudio; }

    function play(family, gain) {
        if (!on()) return false;
        const list = ready[family];
        if (!list || !list.length) return false;
        const level = Math.max(0, Math.min(1, SFX_LEVEL * (gain === undefined ? 1 : gain)));
        window.SafeAudio.play(pick(list), level);
        return true;
    }

    /** Music starts once the player has pressed something (browsers need a gesture). */
    function startMusic() {
        if (!musicReady || !unlocked || !SB.Settings.get('music') || !window.SafeAudio) return;
        if (musicEl && !musicEl.paused) return;
        musicEl = window.SafeAudio.play('sb-music', MUSIC_LEVEL);
        if (musicEl) musicEl.loop = true;
    }

    function stopMusic() {
        try { window.SafeAudio.stop('sb-music'); } catch (e) { /* nothing playing */ }
        musicEl = null;
    }

    return {
        init: function () { renderSome(); },
        /** The first key press or tap: the browser now allows sound, so start the music. */
        unlock: function () { unlocked = true; startMusic(); },
        /** Called after the Music setting changes. */
        musicSetting: function () { if (SB.Settings.get('music')) startMusic(); else stopMusic(); },
        musicPlaying: function () { return !!(musicEl && !musicEl.paused); },

        /** A piece going on the snowman. `step` is its place in the build, for the climbing note. */
        piece: function (kind, step) {
            if (kind === 'scene') play('scene', 0.8);
            else if (kind === 'bottom' || kind === 'middle' || kind === 'head') play('pat', 0.9);
            else {
                play('pop-' + Math.min(NOTES.length - 1, Math.max(0, step)), 0.75);
                if (kind === 'arms') play('swish', 0.6);
            }
        },
        finish: function () { play('finish', 0.45); },
        hello: function () { play('hello', 0.55); },
        hop: function () { play('hop', 0.4); },
        blip: function () { play('blip', 0.6); },
        choose: function () { play('choose', 0.6); },
        /** A short sample, so a caregiver turning sound on hears it. */
        sample: function () { play('choose', 0.6); }
    };
})();

/**
 * Speech, through the hub's shared voice manager. Text to Speech on/off and
 * the chosen voice live there; this never keeps its own copy.
 */
SB.Voice = (function () {
    'use strict';
    function vm() { return window.NarbeVoiceManager; }
    return {
        speak: function (text) {
            try { return text && vm() ? vm().speak(text) : null; } catch (e) { return null; }
        },
        cancel: function () { try { vm() && vm().cancel(); } catch (e) { /* no voice manager */ } }
    };
})();
