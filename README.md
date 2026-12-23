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

The music and sounds are loaded from the `audio` folder next to the page. If they cannot be fetched, the game plays its own synthesised versions.

The tests need Playwright (`npm install --no-save playwright`), then run `npm test`.

## Changing the music and sounds

The original recordings are not in this repository. `audio/takes.json` lists the ElevenLabs flow they are in and the ones the game uses. Put them in `audio/music` and `audio/raw` under the names in that file, then run `python3 tools/audio.py` (needs ffmpeg, NumPy and SciPy). It sets the loudness, cuts the tunes on the beat and rewrites `src/09_audio_data.js`. Then build as above.

## Credits

Built with three.js (MIT) and the fonts Titan One and Fredoka (SIL Open Font License). Music and sound effects made with ElevenLabs. Full notices are in `site/licenses.txt`.
