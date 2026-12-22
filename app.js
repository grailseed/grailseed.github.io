'use strict';

// ── Devlog status from hourglazs ─────────────────────────────────────────────
const HOURGLAZS_URL =
  'https://raw.githubusercontent.com/rfldn0/hourglazs/main/data/projects/goblet-of-fire-track-a.json';

const STATUS_LABEL = { done: 'Done', doing: 'In progress', upcoming: 'Upcoming' };

async function refreshDevlog() {
  const rows = [...document.querySelectorAll('[data-task]')];
  try {
    const res = await fetch(HOURGLAZS_URL, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const { tasks } = await res.json();
    if (!Array.isArray(tasks)) throw new Error('No task list in response');
    const statusById = new Map(tasks.map(t => [t.id, t.status]));

    rows.forEach(row => {
      const raw = statusById.get(row.dataset.task);
      const status = raw === 'done' || raw === 'doing' ? raw : 'upcoming';
      row.dataset.status = status;
      row.querySelector('.status-text').textContent = STATUS_LABEL[status];
    });
    const done = rows.filter(r => r.dataset.status === 'done').length;
    document.getElementById('devlog-count').textContent = `${done} of ${rows.length} episodes done.`;
  } catch (err) {
    console.warn('Live status unavailable, keeping the statuses in the page:', err);
  }
}

// ── Hero simulation ──────────────────────────────────────────────────────────
function startWorld() {
  const { World, Renderer, TICKS_PER_SECOND } = window.GrailseedWorld;
  const FAST = 8;
  const STILL_TICKS = 1800;

  const canvas = document.getElementById('world');
  const playBtn = document.getElementById('world-play');
  const speedBtn = document.getElementById('world-speed');
  const newBtn = document.getElementById('world-new');
  const generationEl = document.getElementById('world-generation');
  const aliveEl = document.getElementById('world-alive');
  const statusEl = document.getElementById('world-status');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let world, renderer;
  let playing = !reducedMotion.matches;
  let fast = false;
  let onScreen = true;
  let last = 0, owed = 0, frameId = 0;
  let builtWidth = 0;

  function draw() {
    renderer.draw();
    generationEl.textContent = world.generation;
    aliveEl.textContent = world.creatures.length;
  }

  function build(seed) {
    builtWidth = canvas.clientWidth;
    const scale = Math.min(8, Math.max(3, Math.round(builtWidth / 340)));
    const dpr = window.devicePixelRatio || 1;
    const size = css => Math.max(40, Math.round((css * dpr) / Math.max(1, Math.round(scale * dpr))));
    world = new World(size(builtWidth), size(canvas.clientHeight), seed);
    renderer = new Renderer(canvas, world);
    // With motion off, show a world that has already adapted.
    if (!playing) for (let i = 0; i < STILL_TICKS; i++) world.step();
    draw();
  }

  function describe() {
    const { hot, cold } = world.averages();
    const coat = v => (v === null ? 'empty' : v < 0.35 ? 'mostly pale coats' : v > 0.65 ? 'mostly dark coats' : 'mostly orange coats');
    return `Generation ${world.generation}, ${world.creatures.length} creatures alive. ` +
      `Desert side: ${coat(hot)}. Snow side: ${coat(cold)}.`;
  }

  function loop(now) {
    frameId = requestAnimationFrame(loop);
    owed += Math.min(0.25, (now - last) / 1000) * TICKS_PER_SECOND * (fast ? FAST : 1);
    last = now;
    if (owed < 1) return;
    while (owed >= 1) { world.step(); owed--; }
    draw();
  }

  function sync() {
    cancelAnimationFrame(frameId);
    playBtn.textContent = playing ? 'Pause' : 'Play';
    if (playing && onScreen && !document.hidden) {
      last = performance.now();
      frameId = requestAnimationFrame(loop);
    }
  }

  playBtn.addEventListener('click', () => {
    playing = !playing;
    sync();
    statusEl.textContent = `${playing ? 'Playing' : 'Paused'}. ${describe()}`;
  });
  speedBtn.addEventListener('click', () => {
    fast = !fast;
    speedBtn.setAttribute('aria-pressed', String(fast));
    if (fast && !playing) { playing = true; sync(); }
  });
  newBtn.addEventListener('click', () => {
    build(Math.floor(Math.random() * 1e6));
    statusEl.textContent = `New world. ${describe()}`;
  });

  reducedMotion.addEventListener('change', e => { if (e.matches) { playing = false; sync(); } });
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; sync(); }).observe(canvas);

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { if (canvas.clientWidth !== builtWidth) build(world.seed); }, 200);
  });

  build(3644);
  sync();
}

startWorld();
refreshDevlog();
