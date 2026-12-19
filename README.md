# Snowman Builder

Build a snowman one press at a time, from the big bottom snowball up to the hat and mittens, then watch a little animal wander by to admire it.

A switch-accessible game for all ages, played with one or two switches. Made by NARBE House with the [Benny's Hub game starter kit](https://github.com/NARBEHOUSE/bennyshub-dev).

## How to play

- **Two switches:** Space moves the highlight, Enter chooses.
- **One switch:** turn on Auto Scan in Settings. The highlight moves by itself, and Enter chooses.
- Mouse and touch work on every button too.
- Every choice is read aloud. There is no score, no timer and no way to lose.

## What's in it

- **Just Build:** press Build to add each piece, from the scene and the bottom snowball up to the mittens. Every snowman is a surprise.
- **Custom Build:** pick the scene, the face, the nose, the hat, the arms and the mittens. Each choice shows on your snowman before you pick it.
- **The ending:** a celebration across the whole scene, and a deer, rabbit, dog or cat comes to say hello.
- **My Snowmen:** every snowman you finish is saved. Look through them, and choose Edit to change any piece.
- **Scenes:** Starry Night, Forest, Home, Frozen Pond and Snowy Mountains, in an original cut-paper style, with soft original winter music.

## Run it on your computer

Start a small web server in this folder, then open http://localhost:8000:

```
python -m http.server 8000
```

Opening `index.html` straight from a file won't work. The game loads Benny's Hub's shared scanning and voice scripts from the web, so it needs an internet connection.

## Files

| File | What it is |
|---|---|
| `index.html` | The page that loads the game. |
| `css/style.css` | The look: paper cards, buttons and the highlight. |
| `js/art.js` | The scenes, the snowman, the animals and the celebration, drawn in code. |
| `js/main.js` | How the game plays: building, My Snowmen and editing. |
| `js/ui.js` | The menus, settings and pause screens. |
| `js/input.js` | Switch scanning, using Benny's Hub's shared scanner. |
| `js/sound.js` | Sound effects and music, made in code. |
| `js/settings.js` | The game's own settings and saved snowmen. |
| `GAME.md` | The game's design: every screen, choice and spoken line. |
| `AGENTS.md`, `CLAUDE.md` | The rules an AI assistant follows when changing the game. |

## License

MIT. See [LICENSE](LICENSE).
