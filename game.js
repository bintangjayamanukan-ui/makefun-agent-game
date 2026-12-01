// PENGUIN SLIDE — a tiny browser game built from one prompt.
// Pure game logic: no DOM, no network, no dependencies. The browser page
// (index.html) renders this state on a <canvas>, and the video renderer
// (outside this repo) draws the very same state frame by frame, so the
// gameplay footage in the entry video is the real game running.
//
// How to play: the penguin slides on its own. Press Space / ArrowUp / W,
// click, or tap to jump. Jump over cracks in the ice and rolling snowballs,
// catch fish mid-air for +25 points. Three lives; the ice gets faster.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 600; // y of the ice surface
export const PENGUIN_X = 200;
export const GRAVITY = 2400; // px / s^2
export const JUMP_V = -880; // px / s
export const START_SPEED = 330; // px / s
export const MAX_SPEED = 640; // px / s
export const SPEED_RAMP = 7; // px / s gained per second alive

// Small deterministic RNG (mulberry32) so a run can be replayed exactly.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createGame(seed = 20261201) {
  return {
    seed,
    rng: makeRng(seed),
    time: 0,
    speed: START_SPEED,
    distance: 0,
    score: 0,
    fishCaught: 0,
    lives: 3,
    gameOver: false,
    started: false,
    penguin: { y: GROUND_Y, vy: 0, grounded: true },
    obstacles: [], // {kind:'crack'|'snowball', x, w?, r?, y?}
    fishes: [], // {x, y, taken}
    flakes: [], // {x, y, s, v} drifting snow for decoration
    spawnIn: 1.1, // seconds until the next obstacle spawns
    invulnerableUntil: -1,
    jumps: 0,
  };
}

function spawnObstacle(state) {
  const r = state.rng();
  const x = VIEW_W + 80;
  if (r < 0.42) {
    // A crack in the ice: a gap you must jump over.
    state.obstacles.push({ kind: 'crack', x, w: 70 + state.rng() * 50 });
  } else if (r < 0.8) {
    // A rolling snowball on the ice.
    state.obstacles.push({ kind: 'snowball', x, r: 24 + state.rng() * 10, y: GROUND_Y });
  } else {
    // A pair of cracks close together — one well-timed jump clears both.
    state.obstacles.push({ kind: 'crack', x, w: 60 + state.rng() * 30 });
    state.obstacles.push({ kind: 'crack', x: x + 130, w: 60 + state.rng() * 30 });
  }
  // Fish hover where a jump's arc takes you, so jumping pays off.
  if (state.rng() < 0.75) {
    const fy = GROUND_Y - 150 - state.rng() * 90;
    state.fishes.push({ x: x + 60 + state.rng() * 120, y: fy, taken: false });
  }
  state.spawnIn = 0.85 + state.rng() * 0.65;
}

function hitObstacle(state, ob) {
  const p = state.penguin;
  const px0 = PENGUIN_X - 26;
  const px1 = PENGUIN_X + 26;
  const py0 = p.y - 62; // head
  const py1 = p.y; // feet
  if (ob.kind === 'crack') {
    // Trips only while sliding on the ground over the gap.
    if (p.grounded && px1 > ob.x && px0 < ob.x + ob.w) return true;
    return false;
  }
  // Snowball: circle vs penguin box.
  const cx = Math.max(px0, Math.min(ob.x, px1));
  const cy = Math.max(py0, Math.min(ob.y - ob.r, py1));
  const dx = ob.x - cx;
  const dy = ob.y - ob.r - cy;
  return dx * dx + dy * dy < ob.r * ob.r;
}

// Advance the game by dt seconds. input = { jump: boolean }.
export function updateGame(state, dt, input) {
  if (state.gameOver) return state;
  if (!state.started) {
    if (input.jump) {
      state.started = true;
      state.penguin.vy = JUMP_V;
      state.penguin.grounded = false;
      state.jumps++;
    } else {
      return state;
    }
  }
  state.time += dt;
  state.speed = Math.min(MAX_SPEED, START_SPEED + state.time * SPEED_RAMP);
  const move = state.speed * dt;
  state.distance += move;
  state.score = Math.floor(state.distance / 10) + state.fishCaught * 25;

  // Penguin physics.
  const p = state.penguin;
  if (input.jump && p.grounded) {
    p.vy = JUMP_V;
    p.grounded = false;
    state.jumps++;
  }
  p.vy += GRAVITY * dt;
  p.y += p.vy * dt;
  if (p.y >= GROUND_Y) {
    p.y = GROUND_Y;
    p.vy = 0;
    p.grounded = true;
  }

  // Spawn and move obstacles and fish.
  state.spawnIn -= dt;
  if (state.spawnIn <= 0) spawnObstacle(state);
  for (const ob of state.obstacles) ob.x -= move;
  state.obstacles = state.obstacles.filter((ob) => ob.x + (ob.w ?? ob.r * 2) > -80);
  for (const f of state.fishes) f.x -= move;
  state.fishes = state.fishes.filter((f) => f.x > -60 && !f.taken);

  // Snowflakes drift for decoration.
  if (state.flakes.length < 60 && state.rng() < 0.3) {
    state.flakes.push({ x: state.rng() * VIEW_W, y: -10, s: 2 + state.rng() * 3, v: 40 + state.rng() * 60 });
  }
  for (const fl of state.flakes) {
    fl.y += fl.v * dt;
    fl.x -= move * 0.25;
  }
  state.flakes = state.flakes.filter((fl) => fl.y < VIEW_H + 10 && fl.x > -10);

  // Collisions (skip while briefly invulnerable after a hit).
  const vulnerable = state.time >= state.invulnerableUntil;
  if (vulnerable) {
    for (const ob of state.obstacles) {
      if (hitObstacle(state, ob)) {
        state.lives -= 1;
        state.invulnerableUntil = state.time + 1.2;
        state.obstacles = state.obstacles.filter((o) => o !== ob);
        if (state.lives <= 0) state.gameOver = true;
        break;
      }
    }
  }
  // Fish collection.
  for (const f of state.fishes) {
    const dx = f.x - PENGUIN_X;
    const dy = f.y - (p.y - 34);
    if (!f.taken && dx * dx + dy * dy < 58 * 58) {
      f.taken = true;
      state.fishCaught += 1;
    }
  }
  state.fishes = state.fishes.filter((f) => !f.taken);
  return state;
}
