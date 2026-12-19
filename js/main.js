/**
 * Snowman Builder - boot, game flow and the way back to the hub.
 *
 *   Just Build    one Build button. Each press adds the next piece, from the
 *                 scene and the bottom snowball up to the mittens, in a
 *                 surprise style (9 presses).
 *   Custom Build  the player picks the scene, face, nose, hat, arms and
 *                 mittens. Highlighting a choice tries it on the snowman.
 *                 Snowballs and the face go on with a single Add press.
 *
 * Every finished snowman gets a celebration and a visiting animal, and is
 * saved to My Snowmen, where the player can look through them and change any
 * piece. There is no score, no timer and nothing to lose. While building,
 * Pause is always the last choice.
 *
 * All of these use the play screen (the scene, a banner and a bar of buttons);
 * `view` says which one is up: build, gallery (My Snowmen) or edit.
 */

window.SB = window.SB || {};

SB.Game = (function () {
    'use strict';

    const STEPS = {
        just: ['scene', 'bottom', 'middle', 'head', 'face', 'nose', 'hat', 'arms', 'mittens'],
        custom: ['scene', 'bottom', 'middle', 'head', 'face', 'expression', 'nose', 'hat', 'arms', 'mittens']
    };

    /** Pieces with no styles: they go on with one press. */
    const ADD = {
        bottom: { label: 'Bottom Snowball', speak: 'Add the bottom snowball.', line: 'Bottom snowball. Nice and big.' },
        middle: { label: 'Middle Snowball', speak: 'Add the middle snowball.', line: 'Middle snowball.' },
        head: { label: 'Head', speak: 'Add the head.', line: 'The head.' },
        face: { label: 'Face', speak: 'Add a face.', line: 'A face.' }
    };

    const PROMPT = {
        scene: 'Pick a scene.', expression: 'Pick a face.', nose: 'Pick a nose.',
        hat: 'Pick a hat.', arms: 'Pick the arms.', mittens: 'Pick the mittens.'
    };

    const NEXT = {
        scene: 'the scene', bottom: 'the bottom snowball', middle: 'the middle snowball', head: 'the head',
        face: 'the face', expression: 'the face', nose: 'the nose', hat: 'the hat', arms: 'the arms', mittens: 'the mittens'
    };

    const ANIMALS = [
        { id: 'deer', line: 'Here comes a deer to say hello.' },
        { id: 'rabbit', line: 'Here comes a rabbit to say hello.' },
        { id: 'dog', line: 'Here comes a dog to say hello.' },
        { id: 'cat', line: 'Here comes a cat to say hello.' }
    ];

    /** The pieces that can be changed on a saved snowman, and what each is called. */
    const EDIT_STEPS = ['scene', 'expression', 'nose', 'hat', 'arms', 'mittens'];
    const PIECE = { scene: 'Scene', expression: 'Face', nose: 'Nose', hat: 'Hat', arms: 'Arms', mittens: 'Mittens' };

    let view = 'build';          // build | gallery | edit
    let mode = 'just';
    let steps = STEPS.just;
    let stepIndex = 0;
    let phase = 'build';         // build | finish
    let lastPicks = {};          // so the next surprise is never the same as the last
    let lastAnimal = null;

    let gallery = [];            // My Snowmen, oldest first
    let galleryAt = 0;           // the one on screen
    let editStep = null;         // in edit: the piece being changed, or null for "what to change"

    const A = () => SB.Art;

    function pickStyle(step) {
        const list = A().OPTIONS[step].filter(o => o.id !== lastPicks[step]);
        const o = list[Math.floor(Math.random() * list.length)];
        lastPicks[step] = o.id;
        return o.id;
    }

    function pickAnimal() {
        const list = ANIMALS.filter(a => a.id !== lastAnimal);
        const a = list[Math.floor(Math.random() * list.length)];
        lastAnimal = a.id;
        return a;
    }

    function line(step, style) { const o = A().option(step, style); return o ? o.line : ''; }

    // --- the play screen ----------------------------------------------------------------

    function pauseItem() {
        return { id: 'pause', kind: 'pause', icon: 'pause', tone: 'slate', label: 'Pause', speak: 'Pause', onFocus: function () { preview(null); }, action: pause };
    }

    function updateBanner() {
        const step = steps[stepIndex];
        const sub = 'Step ' + (stepIndex + 1) + ' of ' + steps.length;
        if (mode === 'just') SB.UI.setBanner(stepIndex === 0 ? 'Press Build to start!' : 'Next: ' + NEXT[step], sub);
        else SB.UI.setBanner(ADD[step] ? 'Add ' + NEXT[step] : PROMPT[step].replace('.', ''), sub);
    }

    /** Put up the buttons for where the build is now. */
    function renderPlay() {
        if (view === 'gallery') { renderGallery(); return; }
        if (view === 'edit') { renderEdit(); return; }
        const step = steps[stepIndex];
        if (phase === 'finish') {
            SB.UI.setBar({
                key: 'finish', layout: 'finish', items: [
                    { id: 'again', kind: 'wide', icon: 'snowflake', tone: 'green', label: 'Build Another', speak: 'Build another snowman', action: restart },
                    { id: 'menu', kind: 'wide', icon: 'home', tone: 'teal', label: 'Main Menu', speak: 'Main Menu', action: toMenu },
                    pauseItem()
                ]
            });
            SB.UI.setBanner('Your snowman is done!', 'Snowman number ' + SB.Settings.get('built') + ', saved in My Snowmen');
            return;
        }
        if (mode === 'just') {
            SB.UI.setBar({
                key: 'just', layout: 'build', items: [
                    { id: 'build', kind: 'big', icon: 'snowflake', tone: 'build', label: 'Build', speak: 'Build', quiet: true, action: build },
                    pauseItem()
                ]
            });
        } else if (ADD[step]) {
            SB.UI.setBar({
                key: 'add', layout: 'build', items: [
                    {
                        id: 'add', kind: 'big', icon: 'plus', tone: 'build', label: 'Add ' + ADD[step].label, quiet: true, action: add,
                        speak: function () { const s = ADD[steps[stepIndex]]; return s ? s.speak : 'Add'; }
                    },
                    pauseItem()
                ]
            });
        } else {
            SB.UI.setBar({
                key: 'choose:' + step, layout: 'choices',
                items: A().OPTIONS[step].map(function (o) {
                    return {
                        id: step + ':' + o.id, kind: 'choice', thumb: { step: step, style: o.id }, label: o.name, speak: o.name, quiet: true,
                        onFocus: function () { preview(step, o.id); },
                        action: function () { choose(step, o.id); }
                    };
                }).concat([pauseItem()])
            });
        }
        updateBanner();
    }

    /** What is said on arriving at the play screen (from the menu, or back from Pause). */
    function arrivalLine() {
        if (view === 'gallery') return galleryLine(true);
        if (view === 'edit') return editLine();
        if (phase === 'finish') return 'Your snowman is done. Build another, or go to the main menu.';
        const step = steps[stepIndex];
        if (mode === 'just') return stepIndex === 0 ? 'Just Build. Press Build to start your snowman.' : 'Keep building. Next, ' + NEXT[step] + '.';
        const ask = ADD[step] ? ADD[step].speak : PROMPT[step];
        return stepIndex === 0 ? 'Custom Build. ' + ask : ask;
    }

    // --- building -----------------------------------------------------------------------

    /** Just Build: each press adds the next piece in a surprise style. */
    function build() {
        if (SB.UI.current() !== 'play' || mode !== 'just' || phase !== 'build') return;
        const step = steps[stepIndex];
        let said;
        if (step === 'face') {
            const ex = pickStyle('expression');
            A().place('face', true);
            A().place('expression', ex);
            said = line('expression', ex);
        } else if (A().OPTIONS[step]) {
            const style = pickStyle(step);
            A().place(step, style);
            said = line(step, style);
        } else {
            A().place(step, true);
            said = ADD[step].line;
        }
        SB.Sound.piece(step, stepIndex);
        SB.UI.bump('build');
        stepIndex++;
        if (stepIndex >= steps.length) { finish(said); return; }
        updateBanner();
        SB.Voice.speak(said);
    }

    /** Custom Build: add a snowball or the face. */
    function add() {
        if (SB.UI.current() !== 'play' || mode !== 'custom' || phase !== 'build') return;
        const step = steps[stepIndex];
        if (!ADD[step]) return;
        A().place(step, true);
        SB.Sound.piece(step, stepIndex);
        SB.UI.bump('add');
        stepIndex++;
        const next = steps[stepIndex];
        if (ADD[next]) {
            // Same button, next piece: the highlight stays on Add.
            SB.UI.setBarLabel('add', 'Add ' + ADD[next].label);
            updateBanner();
            SB.Voice.speak(ADD[step].line);
        } else {
            renderPlay();
            SB.Input.refresh(true);
            SB.Input.announce(ADD[step].line + ' ' + PROMPT[next]);
        }
    }

    /** Custom Build: keep the chosen style. */
    function choose(step, style) {
        if (SB.UI.current() !== 'play' || phase !== 'build' || steps[stepIndex] !== step) return;
        preview(null);
        A().place(step, style);
        SB.Sound.piece(step, stepIndex);
        stepIndex++;
        const said = line(step, style);
        if (stepIndex >= steps.length) { finish(said); return; }
        const next = steps[stepIndex];
        renderPlay();
        SB.Input.refresh(true);
        SB.Input.announce(said + ' ' + (ADD[next] ? ADD[next].speak : PROMPT[next]));
    }

    function finish(said) {
        phase = 'finish';
        const n = SB.Settings.addSnowman(A().styles());
        const animal = pickAnimal();
        A().celebrate(animal.id);
        setTimeout(function () { SB.Sound.finish(); }, 450);
        renderPlay();
        SB.Input.refresh(true);
        SB.Input.announce(said + ' Your snowman is done! That\'s snowman number ' + n + ', saved in My Snowmen. ' + animal.line);
    }

    /** Highlighting a choice tries it on the snowman. */
    function preview(step, style) {
        if (!step) { A().setPreview(null); return; }
        if (SB.UI.current() !== 'play') return;
        const choosing = view === 'edit' ? editStep : (view === 'build' && phase === 'build' ? steps[stepIndex] : null);
        if (choosing !== step) return;
        A().setPreview(step, style);
    }

    // --- My Snowmen ---------------------------------------------------------------------

    /** A saved snowman ({ scene, hat, ... }) as a full snowman for the art to draw. */
    function toState(s) {
        const st = {};
        STEPS.custom.forEach(function (k) {
            if (ADD[k]) { st[k] = { style: true }; return; }
            st[k] = { style: A().option(k, s[k]) ? s[k] : A().OPTIONS[k][0].id };
        });
        return st;
    }

    /** "Snowman number 3. A snowy forest, a cool face, carrot nose, cowboy hat, waving arms, red mittens." */
    function describe(s) {
        const parts = EDIT_STEPS.map(function (k) {
            const o = A().option(k, s[k]) || A().OPTIONS[k][0];
            return o.line.replace(/\.$/, '');
        }).map((p, i) => (i ? p.charAt(0).toLowerCase() + p.slice(1) : p));
        return 'Snowman number ' + s.n + '. ' + parts.join(', ') + '.';
    }

    function shown() { return gallery[galleryAt]; }

    /** Open My Snowmen at the newest snowman. */
    function openGallery() {
        view = 'gallery';
        editStep = null;
        gallery = SB.Settings.snowmen();
        galleryAt = Math.max(0, gallery.length - 1);
        if (shown()) A().showcase(toState(shown()), true);
        else A().clear();
        SB.UI.show('play');
    }

    function galleryLine(arriving) {
        if (!gallery.length) return 'My Snowmen. No snowmen yet. Every snowman you finish is saved here.';
        return (arriving ? 'My Snowmen. ' : '') + describe(shown()) +
            (arriving && gallery.length > 1 ? ' You have ' + gallery.length + ' snowmen. Choose Next to see another.' : '');
    }

    function renderGallery() {
        const n = gallery.length;
        if (!n) {
            SB.UI.setBar({
                key: 'gallery:empty', layout: 'gallery', items: [
                    { id: 'build', kind: 'wide', icon: 'snowflake', tone: 'green', label: 'Build One', speak: 'Build a snowman', action: function () { start('just'); } },
                    { id: 'menu', kind: 'wide', icon: 'home', tone: 'teal', label: 'Main Menu', speak: 'Main Menu', action: toMenu }
                ]
            });
            SB.UI.setBanner('No snowmen yet', 'Every snowman you finish is saved here');
            return;
        }
        const items = [];
        if (n > 1) {
            items.push(
                { id: 'next', kind: 'wide', icon: 'next', tone: 'blue', label: 'Next', speak: 'Next', action: function () { flip(1); } },
                { id: 'prev', kind: 'wide', icon: 'back', tone: 'blue', label: 'Previous', speak: 'Previous', action: function () { flip(-1); } }
            );
        }
        items.push(
            { id: 'edit', kind: 'wide', icon: 'pencil', tone: 'plum', label: 'Edit', speak: 'Edit this snowman', action: openEditor },
            { id: 'menu', kind: 'wide', icon: 'home', tone: 'teal', label: 'Main Menu', speak: 'Main Menu', action: toMenu }
        );
        SB.UI.setBar({ key: 'gallery', layout: 'gallery', items: items });
        galleryBanner();
    }

    function galleryBanner() {
        SB.UI.setBanner('Snowman number ' + shown().n, (galleryAt + 1) + ' of ' + gallery.length + ' in My Snowmen');
    }

    /** Next or Previous: the highlight stays put, so the player can keep pressing. */
    function flip(d) {
        if (view !== 'gallery' || gallery.length < 2) return;
        galleryAt = (galleryAt + d + gallery.length) % gallery.length;
        A().showcase(toState(shown()), true);
        galleryBanner();
        SB.Voice.speak(describe(shown()));
    }

    // --- editing a saved snowman ----------------------------------------------------------

    function openEditor() {
        if (!shown()) return;
        view = 'edit';
        editStep = null;
        renderPlay();
        SB.Input.refresh(true);
        SB.Input.announce(editLine());
    }

    function editLine() {
        if (editStep) return PROMPT[editStep] + ' Now it is ' + A().option(editStep, toState(shown())[editStep].style).name + '.';
        return 'Edit snowman number ' + shown().n + '. What do you want to change?';
    }

    function renderEdit() {
        const s = toState(shown());
        if (!editStep) {
            // What to change: a picture of each piece as it is now, then Done.
            SB.UI.setBar({
                key: 'edit', layout: 'choices',
                items: EDIT_STEPS.map(function (k) {
                    const name = A().option(k, s[k].style).name;
                    return {
                        id: 'piece:' + k, kind: 'choice', thumb: { step: k, style: s[k].style }, label: PIECE[k],
                        speak: PIECE[k] + '. ' + name, action: function () { pickPiece(k); }
                    };
                }).concat([
                    { id: 'done', kind: 'pause', icon: 'check', tone: 'green', label: 'Done', speak: 'Done. Back to My Snowmen.', action: closeEditor }
                ])
            });
            SB.UI.setBanner('What do you want to change?', 'Snowman number ' + shown().n);
            return;
        }
        // The styles for one piece. Highlighting one tries it on; Back keeps the piece as it was.
        const step = editStep;
        SB.UI.setBar({
            key: 'edit:' + step, layout: 'choices',
            items: A().OPTIONS[step].map(function (o) {
                return {
                    id: step + ':' + o.id, kind: 'choice', thumb: { step: step, style: o.id }, label: o.name,
                    speak: o.id === s[step].style ? o.name + '. The one it has now.' : o.name, quiet: true,
                    onFocus: function () { preview(step, o.id); },
                    action: function () { change(step, o.id); }
                };
            }).concat([
                { id: 'back', kind: 'pause', icon: 'back', tone: 'slate', label: 'Back', speak: 'Back. Keep it as it is.', onFocus: function () { preview(null); }, action: backToPieces }
            ])
        });
        SB.UI.setBanner(PROMPT[step].replace('.', ''), 'Snowman number ' + shown().n);
    }

    function pickPiece(k) {
        if (view !== 'edit') return;
        editStep = k;
        renderPlay();
        SB.Input.refresh(true);
        SB.Input.announce(editLine());
    }

    function change(step, style) {
        if (view !== 'edit' || editStep !== step) return;
        preview(null);
        A().place(step, style);
        SB.Sound.piece(step, STEPS.custom.indexOf(step));
        shown()[step] = style;
        SB.Settings.updateSnowman(shown().n, step, style);
        editStep = null;
        renderPlay();
        SB.Input.refresh(true);
        SB.Input.announce(line(step, style) + ' Saved. Change something else, or choose Done.');
    }

    function backToPieces() {
        if (view !== 'edit') return;
        preview(null);
        editStep = null;
        renderPlay();
        SB.Input.refresh(true);
        SB.Input.announce(editLine());
    }

    function closeEditor() {
        if (view !== 'edit') return;
        view = 'gallery';
        editStep = null;
        renderPlay();
        SB.Input.refresh(true);
        SB.Input.announce('Saved. ' + describe(shown()));
    }

    // --- flow ---------------------------------------------------------------------------

    function start(m) {
        view = 'build';
        editStep = null;
        mode = m === 'custom' ? 'custom' : 'just';
        SB.Settings.set('lastMode', mode);
        steps = STEPS[mode];
        stepIndex = 0;
        phase = 'build';
        A().clear();
        SB.UI.show('play');
    }

    function restart() { start(mode); }

    /** Pause is for building. My Snowmen and editing have their own way out (Main Menu, Done). */
    function pause() {
        if (SB.UI.current() !== 'play' || view !== 'build') return;
        preview(null);
        SB.UI.show('pause');
    }

    function toMenu() {
        view = 'build';
        editStep = null;
        phase = 'build';
        A().showcase(A().randomState());
        SB.UI.show('menu');
    }

    function exit() {
        SB.Voice.speak('Goodbye.');
        try {
            if (window.parent && window.parent !== window) {
                window.parent.postMessage({ action: 'focusBackButton' }, '*');
            } else {
                window.location.href = 'https://narbehouse.github.io/bennyshub/';
            }
        } catch (e) {
            console.warn('[SB] Could not message the hub:', e);
        }
    }

    function boot() {
        SB.UI.build();
        SB.Art.init(SB.UI.stageEl());
        SB.Art.showcase(SB.Art.randomState());
        SB.Sound.init();
        SB.Input.init();
        SB.Input.setProvider(SB.UI.scannables);
        SB.UI.show('menu');

        // Browsers only allow sound after a press or tap; the music starts then.
        const unlock = function () { SB.Sound.unlock(); };
        document.addEventListener('keydown', unlock, true);
        document.addEventListener('pointerdown', unlock, true);

        // Voices load asynchronously, so the first greeting may have had no
        // voice to speak with. Say it again once they are ready.
        try {
            window.NarbeVoiceManager.waitForVoices().then(function (loaded) {
                if (loaded && SB.UI.current() === 'menu' && !(SB.Input.state() || {}).id) {
                    SB.Input.announce('Snowman Builder. How do you want to build?');
                }
            });
        } catch (e) { /* no voice manager */ }
    }

    return {
        boot: boot,
        start: start,
        openGallery: openGallery,
        restart: restart,
        pause: pause,
        toMenu: toMenu,
        exit: exit,
        renderPlay: renderPlay,
        arrivalLine: arrivalLine,
        preview: preview,
        /** Where the build is (for testing). */
        state: function () { return { view, mode, step: steps[stepIndex] || null, stepIndex, phase, galleryAt, editStep }; }
    };
})();

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', SB.Game.boot);
} else {
    SB.Game.boot();
}
