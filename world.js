/* A small evolution simulation, drawn as pixel art.
   Climate runs from hot (left) to cold (right). Each creature carries two genes:
   coat (0 thin and pale, 1 thick and dark) and speed. A coat that doesn't suit the
   local climate burns extra energy, so inheritance, mutation and hunger sort the coats. */
(function (root) {
  'use strict';

  const TICKS_PER_SECOND = 12;
  const DEEP = 0, SHALLOW = 1, SAND = 2, MEADOW = 3, FOREST = 4, SNOW = 5;

  const GROUND = [
    [31, 78, 121], [63, 127, 168], [236, 217, 160],
    [150, 193, 112], [92, 146, 98], [232, 240, 244],
  ];
  const INK = [18, 34, 51];
  const COATS = [[255, 236, 150], [243, 155, 58], [226, 85, 43], [140, 45, 80], [66, 32, 88]];

  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  const BODY = [
    '.....k.k',
    '.kkkkckk',
    'kcccccck',
    'kccccwkk',
    'kccccck.',
  ];
  const LEGS = ['.kk.kk..', '..kkk...'];
  const TREE = ['..g..', '.ggg.', '.ggg.', 'ggggg', 'ggggg', '..t..'];
  const CACTUS = ['..g..', 'g.g.g', 'ggggg', '..g..', '..g..'];

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeNoise(seed) {
    const hash = (x, y) => {
      let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    };
    const smooth = t => t * t * (3 - 2 * t);
    const value = (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y);
      const u = smooth(x - xi), v = smooth(y - yi);
      const top = hash(xi, yi) * (1 - u) + hash(xi + 1, yi) * u;
      const bottom = hash(xi, yi + 1) * (1 - u) + hash(xi + 1, yi + 1) * u;
      return top * (1 - v) + bottom * v;
    };
    return (x, y) => (value(x, y) * 4 + value(x * 2, y * 2) * 2 + value(x * 4, y * 4)) / 7;
  }

  const clamp01 = v => Math.min(1, Math.max(0, v));

  function coatColor(coat) {
    const f = clamp01(coat) * (COATS.length - 1);
    const i = Math.min(COATS.length - 2, Math.floor(f));
    return COATS[i].map((c, k) => Math.round(c + (COATS[i + 1][k] - c) * (f - i)));
  }

  class World {
    constructor(width, height, seed) {
      this.w = width;
      this.h = height;
      this.seed = seed;
      this.rand = mulberry32(seed);
      this.tick = 0;
      this.births = 0;
      this.buildTerrain();
      this.plants = [];
      this.creatures = [];
      this.maxPlants = Math.round(this.land.length / 300);
      for (let i = 0; i < this.maxPlants; i++) this.growPlant();
      const founders = Math.max(14, Math.round(this.land.length / 1000));
      for (let i = 0; i < founders; i++) {
        const [x, y] = this.randomLand();
        this.creatures.push(this.makeCreature(x, y, 0.5, 0.5, 1));
      }
    }

    buildTerrain() {
      const { w, h } = this;
      const height = makeNoise(this.seed);
      const wobble = makeNoise(this.seed + 7919);
      this.biome = new Uint8Array(w * h);
      this.cold = new Float32Array(w * h);
      this.land = [];
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          const dither = (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5);
          const e = height(x / 34, y / 34) + dither * 0.02;
          const c = clamp01(x / w + (wobble(x / 46, y / 46) - 0.5) * 0.45);
          this.cold[i] = c;
          const t = c + dither * 0.07;
          this.biome[i] = e < 0.33 ? DEEP : e < 0.385 ? SHALLOW
            : t < 0.3 ? SAND : t < 0.56 ? MEADOW : t < 0.77 ? FOREST : SNOW;
          if (e >= 0.4) this.land.push(i);
        }
      }
      this.scenery = [];
      for (let n = 0; n < this.land.length / 170; n++) {
        const [x, y] = this.randomLand();
        const b = this.biome[y * w + x];
        const chance = b === FOREST ? 1 : b === SNOW ? 0.35 : b === SAND ? 0.2 : 0.12;
        if (this.rand() < chance) this.scenery.push({ x, y, b });
      }
      this.scenery.sort((a, b) => a.y - b.y);
    }

    randomLand() {
      const i = this.land[Math.floor(this.rand() * this.land.length)];
      return [i % this.w, Math.floor(i / this.w)];
    }

    isLand(x, y) {
      const xi = Math.round(x), yi = Math.round(y);
      if (xi < 4 || yi < 5 || xi >= this.w - 4 || yi >= this.h - 2) return false;
      return this.biome[yi * this.w + xi] >= SAND;
    }

    growPlant() {
      const [x, y] = this.randomLand();
      if (this.isLand(x, y)) this.plants.push({ x, y });
    }

    makeCreature(x, y, coat, speed, generation) {
      return {
        x, y, coat, speed, generation,
        energy: 70, age: 0, facing: this.rand() < 0.5 ? -1 : 1,
        heading: this.rand() * Math.PI * 2,
      };
    }

    step() {
      this.tick++;
      const { rand } = this;
      for (let i = 0; i < 3; i++) {
        if (this.plants.length < this.maxPlants && rand() < this.maxPlants / 170) this.growPlant();
      }

      this.spreadOut();
      const newborn = [];
      for (const c of this.creatures) {
        c.age++;
        let target = null, best = 26 * 26, targetIndex = -1;
        for (let i = 0; i < this.plants.length; i++) {
          const p = this.plants[i];
          const d = (p.x - c.x) ** 2 + (p.y - c.y) ** 2;
          if (d < best) { best = d; target = p; targetIndex = i; }
        }
        if (target) c.heading = Math.atan2(target.y - c.y, target.x - c.x);
        else c.heading += (rand() - 0.5) * 0.8;
        if (c.detour > 0) { c.detour--; c.heading = c.detourHeading; }

        const pace = 0.35 + c.speed * 0.9;
        const nx = c.x + Math.cos(c.heading) * pace;
        const ny = c.y + Math.sin(c.heading) * pace;
        if (this.isLand(nx, ny)) {
          if (Math.abs(nx - c.x) > 0.15) c.facing = nx > c.x ? 1 : -1;
          c.x = nx; c.y = ny;
        } else {
          c.detour = 8;
          c.detourHeading = c.heading + (rand() < 0.5 ? 1 : -1) * (1.2 + rand());
        }

        if (target && best < 6) {
          this.plants.splice(targetIndex, 1);
          c.energy = Math.min(160, c.energy + 38);
        }

        const cold = this.cold[Math.round(c.y) * this.w + Math.round(c.x)];
        const mismatch = c.coat - cold;
        c.energy -= 0.22 + 0.3 * c.speed * c.speed + 2.6 * mismatch * mismatch;

        if (c.energy > 105 && c.age > 40) {
          const mate = this.creatures.find(o => o !== c && o.energy > 60 && o.age > 40 &&
            (o.x - c.x) ** 2 + (o.y - c.y) ** 2 < 500);
          if (mate) {
            const mix = gene => {
              const inherited = rand() < 0.5 ? c[gene] : mate[gene];
              return clamp01(inherited + (rand() + rand() + rand() - 1.5) * 0.16);
            };
            newborn.push(this.makeCreature(c.x, c.y, mix('coat'), mix('speed'),
              Math.max(c.generation, mate.generation) + 1));
            c.energy -= 48; mate.energy -= 14; this.births++;
          }
        }
      }
      this.creatures = this.creatures.filter(c => c.energy > 0 && c.age < 700).concat(newborn);
    }

    /** Nudge overlapping creatures apart so each stays readable. */
    spreadOut() {
      const list = this.creatures;
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          const a = list[i], b = list[j];
          const dx = b.x - a.x, dy = b.y - a.y;
          if (Math.abs(dx) >= 9 || Math.abs(dy) >= 7) continue;
          const sx = (dx || this.rand() - 0.5) < 0 ? -0.5 : 0.5;
          const sy = (dy || this.rand() - 0.5) < 0 ? -0.5 : 0.5;
          if (this.isLand(a.x - sx, a.y - sy)) { a.x -= sx; a.y -= sy; }
          if (this.isLand(b.x + sx, b.y + sy)) { b.x += sx; b.y += sy; }
        }
      }
    }

    get generation() {
      return this.creatures.reduce((max, c) => Math.max(max, c.generation), 0);
    }

    /** Mean coat in the hot third and the cold third, for the text description. */
    averages() {
      const mean = list => (list.length ? list.reduce((a, c) => a + c.coat, 0) / list.length : null);
      return {
        hot: mean(this.creatures.filter(c => c.x < this.w / 3)),
        cold: mean(this.creatures.filter(c => c.x > (this.w * 2) / 3)),
      };
    }
  }

  class Renderer {
    constructor(canvas, world) {
      this.ctx = canvas.getContext('2d');
      this.world = world;
      canvas.width = world.w;
      canvas.height = world.h;
      this.frame = this.ctx.createImageData(world.w, world.h);
      this.base = new Uint8ClampedArray(world.w * world.h * 4);
      this.paintBase();
    }

    put(buf, x, y, [r, g, b]) {
      const { w, h } = this.world;
      if (x < 0 || y < 0 || x >= w || y >= h) return;
      const i = (y * w + x) * 4;
      buf[i] = r; buf[i + 1] = g; buf[i + 2] = b; buf[i + 3] = 255;
    }

    sprite(buf, rows, x, y, palette, flip) {
      rows.forEach((row, dy) => {
        for (let dx = 0; dx < row.length; dx++) {
          const color = palette[row[flip ? row.length - 1 - dx : dx]];
          if (color) this.put(buf, x + dx, y + dy, color);
        }
      });
    }

    paintBase() {
      const { w, h, biome, scenery } = this.world;
      const speck = mulberry32(this.world.seed + 1);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const b = biome[y * w + x];
          let color = GROUND[b];
          const shade = speck() < 0.025 ? -14 : 0;
          const below = y + 1 < h ? biome[(y + 1) * w + x] : b;
          if (b >= SAND && below < SAND) color = color.map(c => c * 0.72);
          else if (shade) color = color.map(c => c + shade);
          this.put(this.base, x, y, color);
        }
      }
      for (const s of scenery) {
        if (s.b === SAND) {
          this.sprite(this.base, CACTUS, s.x - 2, s.y - 4, { g: [96, 140, 84] });
        } else {
          const g = s.b === SNOW ? [122, 158, 160] : [44, 98, 74];
          this.sprite(this.base, TREE, s.x - 2, s.y - 5, { g, t: [92, 66, 50] });
        }
      }
    }

    draw() {
      const { world } = this;
      const buf = this.frame.data;
      buf.set(this.base);
      for (const p of world.plants) {
        this.put(buf, p.x, p.y, [40, 110, 62]);
        this.put(buf, p.x - 1, p.y - 1, [40, 110, 62]);
        this.put(buf, p.x + 1, p.y - 1, [40, 110, 62]);
        this.put(buf, p.x, p.y - 2, [205, 48, 92]);
      }
      const order = [...world.creatures].sort((a, b) => a.y - b.y);
      for (const c of order) {
        const x = Math.round(c.x) - 4, y = Math.round(c.y) - 5;
        const palette = { k: INK, c: coatColor(c.coat), w: [255, 255, 255] };
        const legs = LEGS[(c.age >> 2) & 1];
        this.sprite(buf, [...BODY, legs], x, y, palette, c.facing < 0);
      }
      this.ctx.putImageData(this.frame, 0, 0);
    }
  }

  const api = { World, Renderer, TICKS_PER_SECOND };
  if (typeof module !== 'undefined') module.exports = api;
  else root.GrailseedWorld = api;
})(typeof window === 'undefined' ? globalThis : window);
