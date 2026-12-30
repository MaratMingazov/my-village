# My Village

*A quiet island that you lay out yourself, tile by tile.*

### [▶ Play in your browser](https://maratmingazov.github.io/my-village/)

[![My Village: a floating island with snowy mountains, a river that runs into a lake, forests, small huts with orange roofs and a tent](public/preview.jpg)](https://maratmingazov.github.io/my-village/)

The island begins with seven meadows and a tent. Take the next tile from the stack, turn it and find a
place for it:

- 🌿 a meadow lies next to a meadow, a forest next to a forest, a mountain next to a mountain
- 🌊 a river must go on or run into a lake; at the end of the island it falls down as a waterfall
- 🛖 where the forest begins, you can build a lumberjack's hut
- 🌳 around a hut you can cut the trees and plant new ones

Meanwhile the grass grows, flowers come and go, day turns into night and summer into autumn, winter and
spring. There is no score, no timer and no way to lose.

The game is still young: for now there is an island, but nobody lives there yet.

## How to play

| | Mouse and keyboard | Touch |
|---|---|---|
| Place the tile | click a light place | tap a light place, then ✓ |
| Turn the tile | Space, Shift+Space the other way | tap the same place again, or ↻ |
| Cut, plant, build | click a tile of the island | tap a tile of the island |
| Look around | drag, scroll to zoom, arrow keys or WASD to move | drag, pinch to zoom |
| Put a tile away | Skip | Skip |
| Hide the stack | Hide tiles, or T | Hide tiles |

A bright place takes the tile as it is, a pale one only after a turn.

## Islands to look at

Five finished islands, you can also go on building them:
[a valley](https://maratmingazov.github.io/my-village/#valley) ·
[a forest lake](https://maratmingazov.github.io/my-village/#lake) ·
[a meeting of rivers](https://maratmingazov.github.io/my-village/#rivers) ·
[a crescent](https://maratmingazov.github.io/my-village/#crescent) ·
[a great mountain](https://maratmingazov.github.io/my-village/#peak)

---

The project is free and non-commercial, with no ads and nothing to buy. If you enjoy it, you can support
me with a ⭐ on this repository or [buy me a coffee ☕](https://ko-fi.com/maratmingazov). It would make me
really happy!

You may also like [Life: Village](https://github.com/MaratMingazov/conway-village), an island that lives
by itself.

## How it's made

TypeScript, [Three.js](https://threejs.org/) and [Vite](https://vite.dev/). There are no picture or model
files: everything on the island is built and painted by the code.

The rules in `src/game` know nothing about the picture, and the picture in `src/view` only reads the game.

To run it yourself:

```sh
npm install
npm run dev    # then open http://localhost:5173
npm test       # checks the rules
```

`/gallery.html` shows all kinds of tiles, huts and tents side by side. Every push to `main` is tested,
built and published by GitHub Actions.

The code is under the [MIT License](LICENSE).
