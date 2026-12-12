// ── Mobile menu ──────────────────────────────────────────────────────────────
const menuBtn    = document.getElementById('menu-btn');
const mobileMenu = document.getElementById('mobile-menu');

menuBtn.addEventListener('click', () => {
  const open = mobileMenu.classList.toggle('open');
  menuBtn.setAttribute('aria-expanded', String(open));
});
mobileMenu.querySelectorAll('a').forEach(a =>
  a.addEventListener('click', () => {
    mobileMenu.classList.remove('open');
    menuBtn.setAttribute('aria-expanded', 'false');
  })
);

// ── Scroll-reveal ─────────────────────────────────────────────────────────────
function setupReveal() {
  const els = document.querySelectorAll('[data-reveal]:not(.revealed)');
  if (!('IntersectionObserver' in window) ||
       window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    els.forEach(el => el.classList.add('revealed'));
    return;
  }
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('revealed');
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -40px 0px', threshold: 0.05 });

  els.forEach(el => {
    if (el.getBoundingClientRect().top < window.innerHeight)
      el.classList.add('revealed');
    else
      io.observe(el);
  });
}

// ── Hourglazs config ──────────────────────────────────────────────────────────
const HOURGLAZS_URL =
  'https://raw.githubusercontent.com/rfldn0/hourglazs/main/data/projects/goblet-of-fire-track-a.json';

const TASK_TO_EP = {
  'GF-1':'E0',  'GF-2':'E1',  'GF-3':'E2',  'GF-4':'E3',
  'GF-5':'E4',  'GF-6':'E5',  'GF-7':'E6',  'GF-8':'E7',
  'GF-9':'E8',  'GF-10':'E9', 'GF-11':'E10','GF-12':'E11',
};

const EPISODES = [
  { code:'E0',  title:'Setup: Day 1, I know nothing',   concept:'Python, VS Code, Git' },
  { code:'E1',  title:'Creature stat roller',           concept:'Variables, random' },
  { code:'E2',  title:'Creature cards',                 concept:'Functions, lists, dictionaries' },
  { code:'E3',  title:'The Creature class',             concept:'Object-oriented programming' },
  { code:'E4',  title:'Breeding machine',               concept:'Inheritance of traits, mutation' },
  { code:'E5',  title:'Natural selection',              concept:'Fitness, genetic algorithms' },
  { code:'E6',  title:'ASCII world map',                concept:'2D grids, cellular automata' },
  { code:'E7',  title:'First Pygame window',            concept:'The game loop' },
  { code:'E8',  title:'Noise-based terrain',            concept:'Perlin/simplex noise, biomes' },
  { code:'E9',  title:'Infinite world with chunks',     concept:'Hash maps, streaming' },
  { code:'E10', title:'Creatures that find food',       concept:'Graphs, A* pathfinding' },
  { code:'E11', title:'Predator vs. prey ecosystem',    concept:'State machines' },
];

const PHASES = [
  { n:1, title:'Foundations',          dates:'Dec 2026 – Mar 2027', detail:'Python fundamentals, creatures, genetics and the first world map.',  ids:['GF-1','GF-2','GF-3','GF-4'] },
  { n:2, title:'Making it visual',     dates:'Mar – Jun 2027',       detail:'Pygame, terrain and ecosystems, ending with the v0.1 release.',      ids:['GF-5','GF-6','GF-7','GF-8','GF-9','GF-10','GF-11','GF-12','GF-13'] },
  { n:3, title:'Engineering maturity', dates:'Jul – Oct 2027',       detail:'Testing, databases and a cloud dashboard.',                          ids:['GF-14','GF-15','GF-16','GF-17','GF-18'] },
  { n:4, title:'The real game',        dates:'Dates to come',        detail:'3D world in Godot + C#, evolving creature brains.',                  ids:['GF-19','GF-20','GF-21','GF-22'] },
  { n:5, title:'Systems depth',        dates:'Dates to come',        detail:'C++ modules, multiplayer, open-source contributions.',               ids:['GF-23','GF-24','GF-25','GF-26'] },
];

// ── Helpers ───────────────────────────────────────────────────────────────────
function taskStatus(task) {
  const s = task?.status ?? 'backlog';
  if (s === 'done')  return 'Done';
  if (s === 'doing') return 'In progress';
  return 'Upcoming';
}

const PILL_STYLES = {
  'Done':        { bg:'#E4EEE2', fg:'#3F6A3C' },
  'In progress': { bg:'#FBE6DE', fg:'#B5401C' },
  'Upcoming':    { bg:'#EFECE7', fg:'#5F5952' },
};

/** Build a status pill span safely (no innerHTML for user data). */
function makePill(status, darkBg = false) {
  const { bg, fg } = PILL_STYLES[status] ?? PILL_STYLES['Upcoming'];
  const pill = document.createElement('span');
  pill.className = 'ep-pill';
  pill.style.background = darkBg ? '#34302C' : bg;
  pill.style.color = darkBg ? '#D6D0C8' : fg;

  const dot = document.createElement('span');
  dot.className = 'ep-pill-dot';
  dot.style.background = darkBg ? '#D6D0C8' : fg;
  dot.setAttribute('aria-hidden', 'true');

  const label = document.createElement('span');
  label.textContent = status;

  pill.append(dot, label);
  return pill;
}

// ── Render: episode card ──────────────────────────────────────────────────────
function makeEpCard(ep, status) {
  const article = document.createElement('article');
  article.className = 'ep-card';
  article.dataset.reveal = '';

  // top row
  const top = document.createElement('div');
  top.className = 'ep-card-top';
  const code = document.createElement('span');
  code.className = 'ep-code';
  code.textContent = ep.code;              // safe: from hardcoded EPISODES
  top.append(code, makePill(status));

  const h3 = document.createElement('h3');
  h3.textContent = ep.title;              // safe: from hardcoded EPISODES

  const p = document.createElement('p');
  p.textContent = ep.concept;             // safe: from hardcoded EPISODES

  const watch = document.createElement('span');
  watch.className = 'ep-watch';
  watch.style.color = 'var(--muted)';
  watch.style.cursor = 'default';
  watch.textContent = 'Coming soon';

  article.append(top, h3, p, watch);
  return article;
}

// ── Render: milestone card ────────────────────────────────────────────────────
function makeMilestoneCard(status) {
  const article = document.createElement('article');
  article.className = 'ep-milestone';
  article.dataset.reveal = '';

  // left side
  const left = document.createElement('div');
  left.className = 'milestone-left';

  const badges = document.createElement('div');
  badges.className = 'milestone-badges';
  const code = document.createElement('span');
  code.className = 'milestone-code';
  code.textContent = 'E12';
  const lbl = document.createElement('span');
  lbl.className = 'milestone-label';
  lbl.textContent = 'Milestone';
  badges.append(code, lbl, makePill(status, true));

  const title = document.createElement('h3');
  title.className = 'milestone-title';
  title.textContent = 'Goblet v0.1: evolution you can watch';

  left.append(badges, title);

  // right side
  const right = document.createElement('div');
  right.className = 'milestone-right';
  const sub = document.createElement('p');
  sub.textContent = 'First public release · Target: Jun 2027';
  const link = document.createElement('span');
  link.className = 'milestone-link';
  link.style.color = '#8A7B6E';
  link.style.cursor = 'default';
  link.textContent = 'Coming soon';
  right.append(sub, link);

  article.append(left, right);
  return article;
}

// ── Render: devlog grid ───────────────────────────────────────────────────────
function renderDevlog(taskMap) {
  const grid = document.getElementById('devlog-grid');
  const frag = document.createDocumentFragment();

  EPISODES.forEach(ep => {
    const taskId = Object.keys(TASK_TO_EP).find(k => TASK_TO_EP[k] === ep.code);
    frag.appendChild(makeEpCard(ep, taskStatus(taskMap[taskId])));
  });
  frag.appendChild(makeMilestoneCard(taskStatus(taskMap['GF-13'])));

  grid.textContent = ''; // clear loading state
  grid.appendChild(frag);
}

// ── Render: roadmap ───────────────────────────────────────────────────────────
function makePhaseItem(ph, currentPhase, variant) {
  const isCur = ph.n === currentPhase;
  const isPast = ph.n < currentPhase;
  const isLast = ph.n === 5;

  const dotBg     = isCur ? '#E2552B' : (isPast ? '#1C1A18' : '#FBFAF8');
  const dotBorder = isCur ? '#E2552B' : '#1C1A18';
  const lineColor = isLast ? 'transparent' : (isPast ? '#1C1A18' : (isCur ? '#E2552B' : '#D9D4CC'));
  const labelColor = isCur ? '#B5401C' : '#5F5952';

  const li = document.createElement('li');
  li.className = variant === 'desktop' ? 'roadmap-phase-desktop' : 'roadmap-phase-mobile';
  if (variant === 'desktop') li.dataset.reveal = '';

  const line = document.createElement('span');
  line.className = 'phase-line';
  line.setAttribute('aria-hidden', 'true');
  line.style.background = lineColor;
  if (variant === 'desktop') line.style.height = isCur ? '2px' : '1px';

  const dot = document.createElement('span');
  dot.className = 'phase-dot';
  dot.setAttribute('aria-hidden', 'true');
  dot.style.background = dotBg;
  dot.style.border = `1.5px solid ${dotBorder}`;

  const num = document.createElement('span');
  num.className = 'phase-num';
  num.style.color = labelColor;
  num.textContent = `Phase ${ph.n}${isCur ? ' · Now' : ''}`;  // safe: ph from hardcoded PHASES

  const title = document.createElement('h3');
  title.className = 'phase-title';
  title.textContent = ph.title;    // safe: hardcoded PHASES

  const dates = document.createElement('p');
  dates.className = 'phase-dates';
  dates.textContent = ph.dates;    // safe: hardcoded PHASES

  const detail = document.createElement('p');
  detail.className = 'phase-detail';
  detail.textContent = ph.detail;  // safe: hardcoded PHASES

  li.append(line, dot, num, title, dates, detail);
  return li;
}

function renderRoadmap(taskMap, currentPhase) {
  const desktop = document.getElementById('roadmap-desktop');
  const mobile  = document.getElementById('roadmap-mobile');
  PHASES.forEach(ph => {
    desktop.appendChild(makePhaseItem(ph, currentPhase, 'desktop'));
    mobile.appendChild(makePhaseItem(ph, currentPhase, 'mobile'));
  });
}

// ── Render: stats ─────────────────────────────────────────────────────────────
function renderStats(tasks) {
  const doneEps = Object.keys(TASK_TO_EP)
    .filter(id => tasks.find(t => t.id === id)?.status === 'done');
  const doneAll = tasks.filter(t => t.status === 'done');
  document.getElementById('stat-episodes').textContent = doneEps.length;
  document.getElementById('stat-tasks').textContent    = doneAll.length;
  document.getElementById('stat-repos').textContent    = doneEps.length;
}

// ── Determine current phase ────────────────────────────────────────────────────
function currentPhaseFrom(taskMap) {
  for (let i = PHASES.length - 1; i >= 0; i--) {
    const active = PHASES[i].ids.some(id => {
      const s = taskMap[id]?.status;
      return s === 'doing' || s === 'done';
    });
    if (active) return PHASES[i].n;
  }
  return 1;
}

// ── Main fetch ────────────────────────────────────────────────────────────────
async function loadHourglazs() {
  try {
    const res = await fetch(`${HOURGLAZS_URL}?t=${Date.now()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    const tasks   = Array.isArray(data.tasks) ? data.tasks : [];
    const taskMap = Object.fromEntries(tasks.map(t => [t.id, t]));

    renderDevlog(taskMap);
    renderRoadmap(taskMap, currentPhaseFrom(taskMap));
    renderStats(tasks);
  } catch (err) {
    console.warn('Could not load hourglazs data:', err);
    renderDevlog({});
    renderRoadmap({}, 1);
  }
  setupReveal();
}

// ── Boot ──────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  setupReveal();
  loadHourglazs();
});
