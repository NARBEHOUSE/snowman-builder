# GAME.md

Fill this in with your AI assistant during the brainstorm. Keep it short and plain. When the game changes, update this file first.

## Name
Snowman Builder

## One-sentence pitch
Build a snowman one press at a time, from the big bottom snowball up to the hat and mittens, then watch a little animal wander by to admire it.

## Who it's for
All ages. Friendly and warm, never talking down. Plays with one switch (Auto Scan on, Enter picks) or two switches (Space moves, Enter picks). Every choice and step is spoken, so no reading is needed. A snowman takes a few minutes, so it suits short or long sessions.

## The fun
Cause and effect first: every press adds something you can see and hear, and at the end you've built a whole snowman yourself. Custom Build adds real choices: pick the scene, the face, the hat and more, and see each one on your snowman before you choose it. Every finished snowman gets a celebration and a surprise animal visitor.

## Screens and choices
Every menu starts with nothing highlighted (the park step). Pause is always in the scan while building. My Snowmen and its editor have their own way out instead (Main Menu, Done).

| Screen | Choices (in order) | Spoken |
|---|---|---|
| Main menu | Just Build, Custom Build, My Snowmen, How to Play, Settings, Exit Game | "Just Build. Press to build a surprise snowman." / "Custom Build. Choose every piece." / "My Snowmen. 3 snowmen saved." / "How to Play" / "Settings" / "Exit Game" |
| Just Build | Build, Pause | On highlight: "Build". On each press, the piece's name: "Starry night." "Bottom snowball. Nice and big." "Middle snowball." "The head." "A happy face." "Carrot nose." "Top hat." "Waving arms." "Red mittens." |
| Custom: Scene | Starry Night, Forest, Home, Frozen Pond, Snowy Mountains, Pause | "Pick a scene." Then each name. Highlighting a scene shows it behind the snowman. |
| Custom: Snowballs and face | Add, Pause | "Add the bottom snowball." / "Add the middle snowball." / "Add the head." / "Add a face." |
| Custom: Expression | Happy, Surprised, Silly, Sleepy, Cool, Pause | "Pick a face." Then each name. Highlighting one shows it on the snowman. |
| Custom: Nose | Carrot, Button, Pinecone, Red Berry, Pause | "Pick a nose." Then each name, shown on the snowman. |
| Custom: Hat | Top Hat, Bobble Hat, Cowboy Hat, Crown, Bucket, Pause | "Pick a hat." Then each name, shown on the snowman. |
| Custom: Arms | Waving, Cheering, Relaxed, Pointing, Pause | "Pick the arms." Then each name, shown on the snowman. |
| Custom: Mittens | Red Mittens, Striped Mittens, Spotted Mittens, Knitted Gloves, Pause | "Pick the mittens." Then each name, shown on the snowman. |
| Finished | Build Another, Main Menu, Pause | "Your snowman is done! That's snowman number 4, saved in My Snowmen." then the animal: "Here comes a rabbit to say hello." |
| My Snowmen | Next, Previous, Edit, Main Menu (Next and Previous only with 2 or more saved) | Opens on the newest. "Snowman number 3. A snowy forest, a cool face, carrot nose, cowboy hat, waving arms, red mittens." With none saved: Build One, Main Menu. |
| Edit: what to change | Scene, Face, Nose, Hat, Arms, Mittens, Done | "What do you want to change?" Each button shows that piece as it is now: "Hat. Cowboy Hat." Done goes back to My Snowmen. |
| Edit: one piece | That piece's 4 or 5 styles, Back | "Pick a hat. Now it is Cowboy Hat." Highlighting one tries it on. Choosing saves it: "A crown. Saved." Back keeps it as it was. |
| How to Play | Back | "Press Build to add the next piece. Build the snowman from the bottom up. In Custom Build, pick each piece." |
| Settings | Text to Speech, Voice, Music, Auto Scan, Scan Speed, Sound Effects, Reset Progress, Back | Each setting and its value, for example "Music on." "Auto scan on. One switch." "Reset progress, 3 snowmen saved." |
| Pause | Continue, Restart, Settings, I Need Help, Main Menu, Exit Game | Each name. I Need Help speaks the hub's help message. |

## What the player chooses vs. what the game does
- **Just Build:** the player presses Build to add each piece, in order: scene, bottom snowball, middle snowball, head, face, nose, hat, arms, mittens (9 presses). The game picks a random style for every piece, including the face's expression, so each snowman is different.
- **Custom Build:** the player picks the scene, expression, nose, hat, arms and mittens from 4 or 5 choices each. Snowballs and the face are added with a single Add press. Highlighting a choice tries it on the snowman, and Enter keeps it.
- **The ending:** the game plays a celebration with swirling snow and picks a random animal (deer, rabbit, dog or cat) to wander through the scene.
- No timing, no holds, no way to fail.

## Basic and Advanced
Basic (the default): Just Build, highlighted first on the main menu. One choice, Build, plus Pause.
Advanced: Custom Build, where the player chooses each piece.

## Start, end and exit
- A round starts from the main menu with Just Build or Custom Build.
- It ends when the mittens go on. The celebration plays, an animal walks through, and the player picks Build Another (same mode) or Main Menu.
- Exit Game returns to Benny's Hub from the main menu and from Pause.
- Progress saved: every finished snowman is saved to My Snowmen straight away (the newest 100 are kept), with its number ("That's snowman number 4!"). Edits are saved as they're made. Reset Progress in Settings deletes them all after a two-step confirm.

## Look and sound
- **Art style:** our own cut-paper look. Flat construction-paper colors, slightly rough cut edges and paper layered like a collage. Text and highlights stay high contrast, and the highlight is thick and bright.
- **Scenes:** Starry Night, Forest, Home, Frozen Pond, Snowy Mountains.
- **Sounds:** a soft "pat" for each snowball, a pop for each piece and a cheerful chime for the celebration.
- **Music:** soothing, original winter music, quiet under the speech, with its own Music on/off setting.

## Not doing (for now)
- Melt it: press to make the finished snowman melt or tumble down, like Build n Bash's Destroy.
- Deleting one saved snowman at a time (Reset Progress deletes them all).
