# Tumblegeddon

One lost sock against ten minutes of angry laundry. A fast, silly 3D survivor roguelike for phones and PCs, played by touch, keyboard or controller. It installs as an app and plays without a connection.

## What is here

- `site/`: the finished web app. Render serves this folder as it is.
- `site/audio/`: the finished music and sound effects, each as Opus and MP3.
- `src/`: the game code, joined in the order listed in `src/order.json`.
- `art/` and `tools/`: the icon, link preview and install pictures, and the scripts that make them.
- `test/`: automated checks, including a bot that plays full runs for balance.

## Making a change

You need Node, and Python with Pillow.

```
npm install
node build.mjs https://tumblegeddon.onrender.com/
```

That rebuilds `site/`, plus `build/game.html`, the same game as a single page with its recordings in `build/audio/`. `build/claude/` is the copy for the private Claude page, with MP3 only. Commit `site/` and push to `main`, and Render updates the live page. Installed copies pick up the new version the next time they are opened.

The music and sounds are loaded from the `audio` folder next to the page. If they cannot be fetched, the game plays its own synthesised versions. On an iPhone the game asks to play the way a music app does, so the ringer switch does not mute it; Options has a switch for that. `node test/ringer.mjs` checks the request, not the switch itself.

The tests need Playwright (`npm install --no-save playwright`), then run `npm test`.

## Adding socks, weapons and items

- Socks: the table `HEROES` in `src/65_run.js`, with their looks in `src/28a_heroes.js` and `src/28e_socks.js`.
- Weapons: the table `WEAPONS` in `src/60_weapons.js`. How each one behaves is in the same file and in `src/61_arsenal.js`.
- Items: the table `ITEMS` in `src/62_items.js`. Their pictures are small models in `src/72_icons.js` and `src/73_icons2.js`.

To try everything without earning it first, open Options, go to "Move your save", type `LAUNDRYDAY` anywhere in the box and press "Load this code". It unlocks everything on that device. `node test/items.mjs` checks that every item does what its card says, `node test/arms.mjs` compares the weapons, and `node test/bal.mjs` shows how long the bot lasts with each sock.

## Changing the music and sounds

The original recordings are not in this repository. `audio/takes.json` lists the ElevenLabs flow they are in and the ones the game uses. Put them in `audio/music` and `audio/raw` under the names in that file, then run `python3 tools/audio.py` (needs ffmpeg, NumPy and SciPy). It sets the loudness, cuts the tunes on the beat and rewrites `src/09_audio_data.js`. Then build as above.

## Credits

Built with three.js (MIT) and the fonts Titan One and Fredoka (SIL Open Font License). Music and sound effects made with ElevenLabs. Full notices are in `site/licenses.txt`.
