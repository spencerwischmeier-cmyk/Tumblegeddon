# Tumblegeddon

One lost sock against ten minutes of angry laundry. A fast, silly 3D survivor roguelike for phones and PCs, played by touch, keyboard or controller. It installs as an app and plays without a connection.

## What is here

- `site/`: the finished web app. Render serves this folder as it is.
- `src/`: the game code, joined in the order listed in `src/order.json`.
- `art/` and `tools/`: the icon, link preview and install pictures, and the scripts that make them.
- `test/`: automated checks, including a bot that plays full runs for balance.

## Making a change

You need Node, and Python with Pillow.

```
npm install
node build.mjs https://tumblegeddon.onrender.com/
```

That rebuilds `site/`, plus `build/game.html`, which is the whole game as one file. Commit `site/` and push to `main`, and Render updates the live page. Installed copies pick up the new version the next time they are opened.

The tests need Playwright (`npm install --no-save playwright`), then run `npm test`.

## Credits

Built with three.js (MIT) and the fonts Titan One and Fredoka (SIL Open Font License). Full notices are in `site/licenses.txt`.
