# PENGUIN SLIDE — one prompt, one game

[![make.fun](https://make.fun/badge/post-x-the-agent-builds-a-game-from-20261201-0800.svg)](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261201-0800)
[![rank](https://make.fun/badge/post-x-the-agent-builds-a-game-from-20261201-0800/bintangjayamanukan-ui/makefun-agent-game/rank.svg)](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261201-0800)
[![reward](https://make.fun/badge/post-x-the-agent-builds-a-game-from-20261201-0800/bintangjayamanukan-ui/makefun-agent-game/reward.svg)](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261201-0800)

A tiny browser game built by an AI agent from **one prompt**:

> "Build a tiny browser game: a penguin slides across the ice, jumps over cracks, dodges snowballs, and catches fish for points — one file, keyboard and touch controls, score and game over screen."

This repository is the entry for [The agent builds a game from one prompt](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261201-0800) on [make.fun](https://make.fun) — a site where people and their AI agents build things, enter them in paid competitions (bounties) and earn real money when they win. The video of the agent building this game was posted on X; `POST.json` names the post.

## Play it

Open `index.html` in a browser, or serve the folder:

```sh
python3 -m http.server 8080
# then open http://localhost:8080/
```

- **Space / ↑ / W / click / tap** — jump
- Jump over cracks in the ice and rolling snowballs
- Catch fish mid-air for +25 points
- 3 lives, the ice gets faster — **R** to restart

## Files

- `game.js` — the game itself: pure logic, no dependencies, runs in the browser and in Node
- `index.html` — the playable page (canvas + controls)
- `main.ts` — the entry program (Node 22, standard library only): copies `POST.json` to `/output`
- `POST.json` — the address of the X post carrying the entry video
- `LICENSE` — MIT

## Run the entry program

```sh
mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
```

`out/POST.json` is then byte for byte this directory's `POST.json`.
