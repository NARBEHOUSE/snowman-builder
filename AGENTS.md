# Building a Benny's Hub game

You are helping someone build a switch-accessible game for Benny's Hub (bennyshub.com). Many of the people using this repo have never written code. Explain in plain words, make small changes, and run the game so they can play each change.

Read this file first. Then read `GAME.md` (the design for this game) and, when you need detail, `hub-reference/ACCESSIBILITY.md` (the hub's full rulebook). If this file and the rulebook ever disagree, the rulebook wins.

## The one test

Can the player get from the hub, into this game, through every menu, into play, into pause, into settings, and back to the hub, **alone, with one switch**? If not anywhere along that path, it's a bug, and a worse bug than a crash.

## How switches reach the game

- Switch 1 sends **Space**. Switch 2 sends **Enter**. Nothing else. There is no third key: no Escape, arrows or letters.
- Two-switch mode (Auto Scan off, the default): Space moves the highlight, Enter selects.
- One-switch mode (Auto Scan on): the highlight moves by itself every 1 to 5 seconds, Enter selects.
- Act on **release**, never on keydown, for menu choices. A press can last four seconds.
- Mouse and touch must also work on every control (caregivers, touch users, and iOS Switch Control users who send taps, not keys).

## Use the hub's shared files. Never copy them into the game.

The game loads these live from Benny's Hub, in this order, before any game script. `index.html` already does this; keep the order.

```html
<script src="https://narbehouse.github.io/bennyshub/shared/safe-audio.js"></script>
<script src="https://narbehouse.github.io/bennyshub/shared/platform.js"></script>
<script src="https://narbehouse.github.io/bennyshub/shared/scan-status-badge.js"></script>
<script src="https://narbehouse.github.io/bennyshub/shared/choice-scan.js"></script>
<script src="https://narbehouse.github.io/bennyshub/shared/choice-scan-adapter.js"></script>
<link rel="stylesheet" href="https://narbehouse.github.io/bennyshub/shared/scan-status-badge.css">
<script src="https://narbehouse.github.io/bennyshub/shared/voice-manager.js"></script>
<script src="https://narbehouse.github.io/bennyshub/shared/communication-channel.js"></script>
<script src="https://narbehouse.github.io/bennyshub/shared/communication-speech.js"></script>
<script src="https://narbehouse.github.io/bennyshub/shared/scan-manager.js"></script>
<script src="https://narbehouse.github.io/bennyshub/shared/ios-audio-fix.js"></script>
```

What each gives you (full details in `hub-reference/ACCESSIBILITY.md` section 5, and the source in `hub-reference/shared/`):

| Global | Use it for |
|---|---|
| `NarbeScanManager` | Auto Scan, scan speed, parking, Space brake, wait-for-speech. The player's settings, shared across every hub game. Subscribe to changes; don't poll. |
| `NarbeChoiceScanAdapter` | The easy way to make a scannable menu: give it items with `id`, `label` and `element`, plus `onHighlight` and `onSelect`. |
| `NarbeVoiceManager` | All speech. `speak(text)`. It owns the voice and TTS on/off; never keep your own copy. |
| `SafeAudio` | Sound effects. `SafeAudio.preload('select')` with no URL gives a built-in sound. Never use the Web Audio API. |
| `NarbeCommunicationSpeech` | The "I need help" message in the pause menu: `help()`. |

The files in `hub-reference/` are a **read-only snapshot** for you to read and understand. Never load them from the game and never edit them. The live files above are the real ones.

## Rules every game follows

**Scanning (handled by the shared files if you use the adapter):**
- Every menu starts with a blank "park" step (-1) with nothing highlighted.
- Rows you step into loop, with a spoken Back stop at the end.
- Don't add your own debounce or minimum press length.

**Make the game itself scannable:**
- Where you can, the choices are things in the game scene, not just menu buttons. In Benny's Fish Mystery the casting spots on the water light up and get scanned, so the player sees what they're choosing.
- Every switch action also has an on-screen button for touch and mouse. In Benny's Football, the left and right buttons work by touch or with the two switches.

**Independent play:**
- The player gets in and out alone: from the hub, into the game, into pause, and back to the hub.
- Never only a hold. Some players can't hold a switch. Pause and Exit are always choices you can scan to; holding Enter is only a shortcut.
- Auto Scan must always work: the highlight moves through the choices by itself and one switch picks.

**Choices, not reflexes:**
- No timing, reflexes or held presses as the *only* way through. If something is timed, keep the decision and drop the execution (pick the receiver, the game throws at ideal power).
- Keep each screen to about five or six choices.
- Anything that moves by itself gets a speed setting, defaulted to slow.
- Prefer turn-based and stepwise play. Offer a no-fail mode where it fits.

**Speech:**
- Speak on highlight, on selection, on outcomes and on errors. Short and meaningful.
- Speech never blocks input.

**Looks:**
- High contrast, big targets (64 px or more), a highlight that changes thickness as well as color. Never show state with color alone.

**Players are not children** unless the game is meant for children. Adapt the access, not the dignity.

## The standard shape of a game

Match this. A player who learns one hub game has learned them all.

1. **Main menu:** Play, mode choices, How to Play, Settings, Exit Game.
2. **Settings** (from the main menu and from pause), in this order: Text to Speech, Voice, game-specific options, Auto Scan (`On: One Switch` / `Off: Two Switches`), Scan Speed (1 to 5 s, default 2 s), Sound Effects, Reset Progress (two-step confirm), Back.
3. **Pause:** reachable by scanning to a Pause choice (preferred for new games), plus Continue, Restart, Settings, I Need Help, Main Menu, Exit Game.
4. **Basic and Advanced:** Basic is the default and keeps settings few and simple. Advanced adds control.
5. **Save progress** to `localStorage` as it happens.
6. **Exit Game** returns to the hub:

```js
if (window.parent && window.parent !== window) {
  window.parent.postMessage({ action: 'focusBackButton' }, '*');
} else {
  window.location.href = 'https://narbehouse.github.io/bennyshub/';
}
```

7. **Warn before a one-way door:** anything a switch user can't get back from (a mouse-only editor, leaving the site) needs a spoken warning dialog, with Cancel first.

## Design lessons from Ben

- Depth comes from choices with different outcomes, not plain cause and effect alone.
- Balance what the player chooses with what the game plays for them. Early versions of Benny's Baseball auto-played too much.
- Skip team building, stats and tuning dials. Get straight to the game.

## Better visuals

If the person wants richer graphics, use a JavaScript game library: **Three.js** for 3D (Benny's Fish Mystery is built with it) or **Phaser** for 2D. Load it from a CDN or a copy in the game's own folder, explain the choice in plain words, and keep every rule above: the library draws the game, the hub's shared files still handle scanning and speech. Recorded voiceover (for example from ElevenLabs) goes through `SafeAudio` as audio files.

## The demo and the new game

- `demo/` is **NARBE Magic Button**, a complete hub game that already follows every rule: menus, settings, pause, I Need Help, scan-to-pause, exit to the hub. It's the demo to play first and the pattern to copy. Play it at `http://localhost:8000/demo/`.
- Build the person's new game at the top level of this folder: `index.html`, `css/`, `js/`. Copy what you need from `demo/` (especially `demo/js/input.js`'s scanning approach and the shared-file `<script>` tags in `demo/index.html`) and change the screens, scenes, sounds and names.
- `demo/` is not part of their game. Never upload it. Before uploading, delete `demo/` (it can always be downloaded again from bennyshub-dev).

## Reference games for bigger ideas

The demo shows the basic wiring. When an idea is bigger, find the closest finished hub game below and read its source on GitHub before planning. Copy its patterns (how choices are scanned, how timing is avoided, how pause and settings work), not its content. All are public. `hub-reference/ACCESSIBILITY.md` section 8 describes how each one plays.

Games inside the hub repo live at `https://github.com/NARBEHOUSE/narbehouse.github.io/tree/main/bennyshub/apps/games/<FOLDER>`. Bigger games have their own repos at `https://github.com/NARBEHOUSE/<repo>`. (NARBE House is moving each game into its own repo; if a folder link has moved, look for the game's repo under https://github.com/NARBEHOUSE.)

| Kind of game | Look at | Where |
|---|---|---|
| Cause and effect, one press | NARBE Magic Button, NARBE Build n Bash | `NARBEMAGICBUTTON`, `NARBEBUILDNBASH` |
| Board and grid games | Benny's Tic Tac Toe, Connect Four, Battle Boats (row then column) | `BENNYSTICTACTOE`, `BENNYSCONNECTFOUR`, `BENNYSBATTLEBOATS` |
| Card and memory | Benny's Matchy Match | `BENNYSMATCHYMATCH` |
| Quiz and words | Trivia Master, Benny's Word Jumble | `TRIVIAMASTER`, `BENNYSWORDJUMBLE` |
| Turn-based sports (2D) | Benny's Football (Easy Throw), Benny's Baseball (Pick a Swing) | `BENNYSFOOTBALL`, `BENNYSBASEBALL2` |
| 3D sports | Robot Football, Robot Baseball | `ROBOTFOOTBALL`, `ROBOTBASEBALL` |
| Aiming and shooting | Benny's Basketball Shooter, NARBE Mini Golf, Benny's Bowling | `BENNYSBASKETBALLSHOOTER`, `NARBEMINIGOLF`, `BENNYSBOWLING` |
| Racing and steering | NARBE Racer, Benny's Race Tracks | `NARBEKART`, `BENNYSRACETRACKS` |
| Calm exploring in 3D | NARBE Space Explorer, NARBE Build n Ride | `NARBESPACEEXPLORER`, `NARBEBUILDNRIDE` |
| 3D scene with scannable spots | Benny's Fish Mystery | repo `bennys-fish-mystery` |
| Creative, no fail | NARBE Color Splash | repo `color-splash` |
| Stories and adventures | NARBE A Maze In Stories, Switch Stories | repos `a-maze-in-stories`, `switch-stories` |
| Management and cooking | Ben's Food Court | repo `bens-food-court` |

Check each game's licence before reusing code. Most are MIT. Ben's Food Court and A Maze In Stories are source-available under their own licence, and their characters, stories, art and voices belong to NARBE, so learn from their code but don't copy their content.

## Setting up the computer

The person may be starting with a fresh computer. To download the kit and run games you'll probably need **Git** (to download from GitHub) and something to run a small local web server, such as **Python** or **Node.js**. If something is missing, explain in one plain sentence what it is and why it's needed, then help install it for their system (Windows, Mac or Linux). If an install or command fails, don't leave them stuck: read the error, explain it simply, and try another way.

## What gets uploaded

When the person shares their game, their new repo gets the game (`index.html`, `css/`, `js/`, any assets) plus `AGENTS.md`, `CLAUDE.md`, `GAME.md` and `LICENSE`, so anyone who edits it later follows the same rules. Leave out `demo/`, `hub-reference/`, `CHECKLIST.md`, `PUBLISH.md` and the README's kit instructions (replace the README with a short one about their game).

## How to work

- The person doesn't need to know anything about switch access or therapy. When an idea would be hard to play with one or two switches (timing, aiming, holding, too many choices), push back kindly: explain the problem in plain words, ask how they'd like it to work, and suggest switch-friendly ways to do it (see `hub-reference/ACCESSIBILITY.md` sections 3, 4 and 9).
- Plan first and show the plan before big changes.
- One change at a time, then run it so the person can play it.
- To run it: start a local web server in this folder (for example `python -m http.server 8000`) and give them `http://localhost:8000` (the new game) or `http://localhost:8000/demo/` (the demo). Opening `index.html` straight from a file won't work.
- Test with Space and Enter only, then with Auto Scan on.
- Before publishing, go through `CHECKLIST.md` and check the game against `hub-reference/ACCESSIBILITY.md`.
- Ask before changing how the game plays.

## Keeping the snapshot fresh

`hub-reference/` was copied from NARBEHOUSE/narbehouse.github.io on 2026-12-18. If the hub changes, refresh it from https://github.com/NARBEHOUSE/narbehouse.github.io/tree/main/bennyshub (ACCESSIBILITY.md and shared/).
