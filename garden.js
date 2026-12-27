/**
 * @file Page one: the garden. Decides where letters go, then moves and draws everything.
 * Garden Letters, made by gk and built with assistance from Claude.
 */

/* ---------- the garden ---------- */
var gardenLetters = []; // one per character, in order, plus deleted ones on their way out

var perches = new Map(); // where the open flowers are, for visitors to land on
const beds = Array.from({ length: 5 }, (_, i) => ({
  on: false,
  k: 0,
  y: 0,
  x0: 0,
  x1: 0,
  deep: 0,
  wave: wander(i * 7 + 2),
  tuft: wander(i * 5 + 31),
})); // beds[0] is the ground at the bottom
const stones = Array.from({ length: 46 }, () => ({
  x: Math.random(),
  y: Math.random(),
  s: between(3, 11),
  t: between(-0.5, 0.5),
}));
let page = 'garden'; // or 'letter', 'sealed', 'reading' (see letter.js)
let view = { x: 0, y: 0, w: 0, h: 0 }; // the garden's own space
let windowSize = { w: 0, h: 0, dpr: 1 }; // dpr: how many real pixels fit in one
let fold = 0; // 0 is a full page, 1 is a sheet of paper on a desk
let size = 100; // how big the letters are, in pixels
let drops = []; // falling water
let rain = 0; // seconds of rain left
let untouched = true; // true until something is typed
const SMALLEST = 0.3;
const BIGGEST = 1.7;
let zoom = 1; // the size asked for
let fitted = 1; // the size there was room for
let clock = 0; // the time in seconds

/**
 * Finds how high the ground is. Soil is uneven, and clouds bob up and down.
 * @param {number} bedNumber - 0 for the soil, 1 or more for a cloud
 * @param {number} x - distance across
 * @returns {number} how far to move up or down, in pixels
 */
function ground(bedNumber, x) {
  if (bedNumber) {
    if (calm) {
      return 0;
    }

    return Math.sin(clock * 0.7 + bedNumber * 1.9) * 0.018 * size;
  }

  return (beds[0].wave(x / 170 + 9) - 0.5) * 22;
}

/**
 * Makes the letters one step smaller or bigger.
 * @param {number} step - -1 for smaller, 1 for bigger
 */
function resizeLetters(step) {
  if (step < 0) {
    zoom = Math.min(zoom, fitted) * 0.85;
  } else {
    zoom = zoom / 0.85;
  }
  zoom = clamp(zoom, SMALLEST, BIGGEST);
  keep('zoom', zoom);
  arrange();
}

/**
 * Chooses the plants around one letter. Each plant has its own dice, so changing the flowers
 * leaves the grass and ferns alone.
 * @param {number} position - the letter's place in the text
 * @param {boolean} blank - true for a space
 * @returns {Object[]} the plants
 */
function plantsFor(position, blank) {
  /**
   * Makes one plant with repeatable dice.
   * @param {number} j - which plant this is
   * @param {boolean} front - true if it grows in front
   * @param {number[]} wait - the shortest and longest wait, in seconds
   * @param {Function} dx - chooses where it stands
   * @returns {Object} the plant
   */
  function make(j, front, wait, dx) {
    return withDice([seed, position, j], () => {
      const seconds = between(wait[0], wait[1]);
      if (dx) {
        return sprout(front, seconds, dx());
      }
      return sprout(front, seconds);
    });
  }

  if (blank) {
    return [make(0, false, [0.3, 0.3], () => 0), make(1, true, [0.5, 0.5])];
  }

  /**
   * Picks a spot next to a letter, not behind the middle of it.
   * @returns {number} how far from the middle
   */
  function beside() {
    return pick([-1, 1]) * between(0.3, 0.5);
  }

  const list = [make(0, false, [0.4, 1], beside), make(1, true, [0.4, 1.4])];
  if (position <= 16) {
    list.push(make(2, false, [0.6, 1.6]), make(3, true, [0.8, 2]));
  }
  return list;
}

/**
 * Finds the moss for a letter, the same way every time.
 * @param {Object} letter - the letter
 * @returns {Object} its moss
 */
function mossFor(letter) {
  return withDice([seed, letter.at, 99], () => findMoss(letter.char, letter.wide));
}

/**
 * Makes a letter with its moss and plants.
 * @param {string} char - what was typed
 * @param {number} at - its place in the text
 * @returns {Object} the letter
 */
function newLetter(char, at) {
  const blank = char === ' ';
  const letter = {
    char,
    at,
    wide: widthOf(char),
    blank,
    x: null,
    fade: 0,
    gone: false,
    creep: 0,
    wet: 0.56,
    plants: plantsFor(at, blank),
  };

  if (blank) {
    letter.moss = null;
  } else {
    letter.moss = mossFor(letter);
  }

  return letter;
}

/**
 * Paints all the moss a letter should already have.
 * @param {Object} letter - the letter
 */
function catchUp(letter) {
  while (
    letter.moss &&
    letter.moss.done < letter.moss.tufts.length &&
    letter.moss.tufts[letter.moss.done].at < letter.creep
  ) {
    paintTuft(letter.moss, letter.moss.tufts[letter.moss.done++]);
  }
}
// Change the font: same letters, same plants, moss regrown to fit the new shapes.
let wantedLettering = 0;

/**
 * Changes the font. The plants stay, and the moss is worked out again for the new shapes.
 * @param {number} number - which lettering (its place in LETTERINGS)
 * @returns {Promise} finishes when the font is ready
 */
async function setLettering(number) {
  wantedLettering = number;
  try {
    await document.fonts.load(fontAt(20, number));
  } catch {}
  if (wantedLettering !== number) {
    return;
  }
  lettering = number;
  byId('face').textContent = LETTERINGS[number][0];
  for (const letter of gardenLetters) {
    letter.wide = widthOf(letter.char);
    if (!letter.blank) {
      letter.moss = mossFor(letter);
      catchUp(letter);
    }
  }
  arrange();
}

/**
 * Updates the garden to match the text. Letters that did not change are kept, so their plants
 * keep growing.
 * @param {string} text - everything that has been typed
 */
function setWords(text) {
  const newChars = Array.from(text);
  const oldLetters = gardenLetters.filter((letter) => !letter.gone);
  let start = 0;
  while (
    start < newChars.length &&
    start < oldLetters.length &&
    newChars[start] === oldLetters[start].char
  ) {
    start++;
  }
  let end = 0;
  while (
    end < newChars.length - start &&
    end < oldLetters.length - start &&
    newChars[newChars.length - 1 - end] === oldLetters[oldLetters.length - 1 - end].char
  ) {
    end++;
  }
  for (const letter of oldLetters.slice(start, oldLetters.length - end)) {
    letter.gone = true;
  }
  const fresh = newChars
    .slice(start, newChars.length - end)
    .map((char, i) => newLetter(char, start + i));
  gardenLetters = [
    ...oldLetters.slice(0, start),
    ...fresh,
    ...oldLetters.slice(oldLetters.length - end),
    ...gardenLetters.filter((letter) => letter.gone),
  ];
  byId('over').hidden = !newChars.length || (page !== 'garden' && page !== 'letter');
  arrange();
}

/**
 * Decides where every letter goes. It tries big letters first, then smaller ones until
 * everything fits.
 */
function arrange() {
  // not measured yet
  if (!view.w) {
    return;
  }
  const { w: width, h: height } = view;
  const live = gardenLetters.filter((s) => !s.gone);
  const wide = width * 0.88;
  const typing = document.body.classList.contains('keys');
  const mine = page === 'garden';
  let bar;
  if (typing || !mine) {
    bar = 0;
  } else {
    bar = height - byId('tools').getBoundingClientRect().top;
  }

  let rows;
  const base = Math.min(300, width * 0.36, height * 0.5);
  let wanted = base;
  if (mine) {
    wanted = base * zoom;
  }
  let fontSize = wanted;

  /**
   * Works out how much height to leave for the soil.
   * @returns {number} height in pixels
   */
  function soil() {
    let gap = 14;
    let share = 0.18;
    if (mine) {
      gap = 26;
    }
    if (mine && !typing) {
      share = 0.27;
    }
    return Math.max(bar + gap + 0.24 * fontSize, height * share);
  }

  while (fontSize > 22) {
    rows = [[]];
    let x = 0;
    let fits = true;
    let word = [];
    const chunks = [];
    for (const letter of live) {
      word.push(letter);
      if (letter.blank) {
        chunks.push(word);
        word = [];
      }
    }
    chunks.push(word);
    for (const chunk of chunks) {
      // a chunk is one word and the space after it
      let chunkWidth = 0;
      let wordWidth = 0;
      for (const letter of chunk) {
        chunkWidth += letter.wide * fontSize;
        if (!letter.blank) {
          wordWidth += letter.wide * fontSize;
        }
      }
      if (wordWidth > wide) {
        fits = false;
        break;
      }
      if (x && x + wordWidth > wide) {
        rows.push([]);
        x = 0;
      }
      rows[rows.length - 1].push(...chunk);
      x += chunkWidth;
    }
    if (
      fits &&
      rows.length <= beds.length &&
      1.32 * fontSize + (rows.length - 1) * 1.55 * fontSize + soil() <= height
    ) {
      break;
    }
    fontSize *= 0.96;
  }
  size = fontSize;
  view.bar = bar;
  if (mine) {
    fitted = fontSize / base;
    // fade a button when there is no more room
    byId('bigger').disabled = zoom >= BIGGEST || fontSize < wanted * 0.97;

    byId('smaller').disabled = Math.min(zoom, fitted) <= SMALLEST;
  }
  const floor = height - soil();
  rows.forEach((row, i) => {
    const bedNumber = rows.length - 1 - i;
    let tailWidth;
    if (row.length && row[row.length - 1].blank) {
      tailWidth = row[row.length - 1].wide * fontSize;
    } else {
      tailWidth = 0;
    }

    const total = row.reduce((t, letter) => t + letter.wide * fontSize, 0) - tailWidth;
    let x = (width - total) / 2;
    const y = floor - bedNumber * 1.55 * fontSize;
    const bed = beds[bedNumber];
    let goal;
    if (bedNumber) {
      goal = { x0: x - 0.34 * fontSize, x1: x + total + 0.34 * fontSize, deep: 0.44 * fontSize };
    } else {
      goal = { x0: -30, x1: width + 30, deep: height - y + 40 };
    }

    if (!bed.on && bed.k < 0.05) {
      Object.assign(bed, goal, { y });
    }
    bed.goal = { ...goal, y };
    bed.on = true;
    for (const letter of row) {
      const goalPlace = { x: x + (letter.wide * fontSize) / 2, y, s: fontSize };
      if (letter.x === null) {
        Object.assign(letter, goalPlace);
      }
      letter.goal = goalPlace;
      letter.bed = bedNumber;
      letter.edge = letter.blank && letter === row[row.length - 1];
      x += letter.wide * fontSize;
    }
  });
  for (let i = rows.length; i < beds.length; i++) {
    beds[i].on = false;
  }
}

/**
 * Fits everything to the window, after it opens or changes size.
 */
function fit() {
  const v = window.visualViewport;
  const width = innerWidth;
  let height;
  if (v) {
    height = Math.round(v.height * v.scale);
  } else {
    height = innerHeight;
  }

  if (!width || !height) {
    return;
  }
  document.body.classList.toggle(
    'keys',
    innerHeight - height > 140 || (height < 330 && matchMedia('(pointer: coarse)').matches),
  );
  windowSize = { w: width, h: innerHeight, dpr: Math.min(devicePixelRatio || 1, 2.5) };
  canvas.width = width * windowSize.dpr;
  canvas.height = innerHeight * windowSize.dpr;
  const root = document.documentElement.style;
  root.setProperty('--tools', byId('tools').offsetHeight + 'px');
  root.setProperty('--high', height + 'px');
  measure(height);
  arrange();
  snap();
}

/**
 * Finds the space the garden grows in: the whole window, or the sheet of paper.
 * @param {number} [height] - the height that can be seen
 */
function measure(
  height = parseFloat(document.documentElement.style.getPropertyValue('--high')) || innerHeight,
) {
  const box = byId('paper').getBoundingClientRect();
  const sheet = page !== 'garden' && box.width > 0;

  if (sheet) {
    view = { x: box.x, y: box.y, w: box.width, h: box.height };
  } else {
    view = {
      x: 0,
      y: 0,
      w: windowSize.w,
      h: windowSize.h,
    };
  }
  if (!sheet && document.body.classList.contains('keys')) {
    view.h = height; // a phone keyboard covers the rest
  }
}

/**
 * Moves everything straight to its place, without gliding.
 */
function snap() {
  for (const bed of beds) {
    if (bed.goal && bed.on) {
      Object.assign(bed, bed.goal);
    }
  }
  for (const letter of gardenLetters) {
    if (letter.goal) {
      Object.assign(letter, letter.goal);
    }
  }
}

/* ---------- soil ---------- */

/**
 * Draws the ground at the bottom, with two layers and some pebbles.
 */
function drawSoil() {
  // the ground at the bottom
  const bed = beds[0];

  const step = 10;

  /**
   * Fills everything below a line with soil.
   * @param {Function} top - gives the depth of the line at any x
   */
  function shape(top) {
    ctx.beginPath();
    for (let x = bed.x0; x <= bed.x1; x += step) {
      ctx.lineTo(x, bed.y + ground(0, x) + top(x));
    }
    ctx.lineTo(bed.x1, bed.y + bed.deep);
    ctx.lineTo(bed.x0, bed.y + bed.deep);
    ctx.closePath();
    ctx.fill();
  }

  /**
   * Finds where the darker soil starts.
   * @param {number} x - distance across
   * @returns {number} depth in pixels
   */
  function edge(x) {
    return 50 + bed.tuft(x / 90) * 34;
  }

  ctx.fillStyle = ink.soil;
  shape(() => 0);
  ctx.fillStyle = ink.deep;
  shape(edge);
  for (const q of stones) {
    // flat pebbles
    const X = bed.x0 + (0.02 + q.x * 0.96) * (bed.x1 - bed.x0);

    const Y = bed.y + 30 + q.y * (bed.deep - 60);

    if (Y > bed.y + edge(X) + 6) {
      ctx.fillStyle = ink.soil;
    } else {
      ctx.fillStyle = ink.deep;
    }

    ctx.beginPath();
    ctx.ellipse(X, Y, q.s, q.s * 0.66, q.t, 0, TAU);
    ctx.fill();
  }
}

/**
 * Draws the cloud under a line of text. The back goes behind the letters, and the front covers
 * their feet.
 * @param {number} i - which line, counting up from the bottom
 * @param {string} part - 'back' or 'front'
 */
function drawCloud(i, part) {
  const bed = beds[i];
  const grown = smooth(bed.k);
  if (grown < 0.02) {
    return;
  }
  const mid = (bed.x0 + bed.x1) / 2;
  const half = ((bed.x1 - bed.x0) / 2) * grown;
  const y = bed.y + ground(i, 0);
  const puffSize = size * grown;
  const puff = bed.tuft;

  /**
   * Draws a row of round puffs.
   * @param {number} gap - space between puffs
   * @param {number} inset - how far in from the ends
   * @param {Function} at - gives the size and height of each puff
   */
  function row(gap, inset, at) {
    ctx.beginPath();
    const n = Math.max(2, Math.round((2 * half) / (gap * puffSize)));
    for (let j = 0; j <= n; j++) {
      const t = (j / n) * 2 - 1;
      const [r, dy] = at(j, t, Math.sqrt(Math.max(0, 1 - t * t)));
      const x = mid + t * (half - inset * puffSize);
      const Y = y + dy * puffSize;
      ctx.moveTo(x + r * puffSize, Y);
      ctx.arc(x, Y, r * puffSize, 0, TAU);
    }
    ctx.fill();
  }

  if (part === 'back') {
    ctx.fillStyle = ink.haze;
    row(0.3, 0.36, (j, t, round) => [
      (0.13 + 0.16 * puff(j * 1.7 + 3)) * (0.5 + 0.5 * round),
      0.1 - 0.13 * round * puff(j * 2.3 + 9),
    ]);
    ctx.fillStyle = ink.cloud;
    row(0.2, 0.12, (j, t, round) => [
      (0.12 + 0.07 * puff(j * 1.3 + 20)) * (0.55 + 0.45 * round),
      0.17,
    ]); // body
    row(0.27, 0.3, (j, t, round) => [
      (0.1 + 0.09 * puff(j * 2.1 + 40)) * (0.35 + 0.65 * round),
      0.2 + 0.09 * round,
    ]); // billows underneath
  } else {
    ctx.fillStyle = ink.cloud;
    row(0.13, 0.26, (j, t, round) => [
      (0.05 + 0.045 * puff(j * 1.9 + 11)) * (0.6 + 0.4 * round),
      0.05,
    ]);
  }
}

/**
 * Draws the moss lying along the top of the soil.
 * @param {number} i - which line, counting up from the bottom
 */
function drawCarpet(i) {
  // moss lying along the top of the soil, in front of the letters' feet
  const bed = beds[i];

  const grown = ease(bed.k);
  if (grown < 0.02) {
    return;
  }
  const x0 = bed.x0;
  const x1 = bed.x1;
  const big = clamp(size / 200, 0.45, 1);
  const fuzz = { moss: [], mossDark: [], sprig: [] };

  /**
   * Gives a small irregularity that stays the same in every frame.
   * @param {number} x - distance across
   * @param {number} n - which irregularity
   * @returns {number} a number from 0 to 1
   */
  function wob(x, n) {
    const q = Math.sin(x * 12.9898 + n * 78.233) * 43758.5453;
    return q - Math.floor(q);
  }
  ctx.fillStyle = ink.moss;
  ctx.beginPath();
  for (let x = Math.ceil(x0 / 7) * 7 + 7; x < x1 - 4; x += 7) {
    const t = bed.tuft(x / 64);
    // a bare patch
    if (t < 0.2) {
      continue;
    }
    const r = (2.5 + t * 9 + wob(x, 1) * 3) * big;
    const y = bed.y + ground(i, x) + 1;
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, TAU);
    for (let n = 0; n < 4; n++) {
      const X = x + (wob(x, n + 2) - 0.5) * 9;
      const up = n < 2;
      let Y;
      if (up) {
        Y = y - r * 0.7;
      } else {
        Y = y + (wob(x, n + 9) - 0.4) * r;
      }

      let tone = 'mossDark';
      let long = 5;
      if (up) {
        tone = 'moss';
        long = 3 + wob(x, n + 6) * 7;
      } else if (wob(x, n + 5) > 0.55) {
        tone = 'sprig';
      }
      fuzz[tone].push([X, Y, X + (wob(x, n + 7) - 0.5) * 5 * big, Y - long * big]);
    }
  }
  ctx.fill();
  ctx.lineWidth = 1.5 * big;
  ctx.lineCap = 'round';
  for (const tone in fuzz) {
    lines(ink[tone], () => {
      for (const f of fuzz[tone]) {
        line(...f);
      }
    });
  }
}

/**
 * Draws the roots under a letter's plants.
 * @param {Object} letter - the letter
 */
function drawRoots(letter) {
  ctx.lineCap = 'round';
  ctx.lineWidth = clamp(size * 0.011, 1, 2.4);
  if (!letter.edge) {
    lines(ink.root, () => {
      for (const plant of letter.plants) {
        const grown = ease(clamp(plant.age / plant.life)) * (1 - letter.fade);
        if (grown < 0.02) {
          continue;
        }
        const x = letter.x + plant.dx * letter.wide * letter.s;
        const y = letter.y + ground(letter.bed, x) + 4;
        for (const r of plant.roots) {
          const rootLength = r.long * letter.s * grown;
          ctx.moveTo(x, y);
          for (let i = 1; i <= 6; i++) {
            const q = i / 6;
            ctx.lineTo(
              x + Math.sin(r.a) * rootLength * q + Math.sin(q * 6 + r.w) * 0.016 * letter.s * q,
              y + Math.cos(r.a) * rootLength * q,
            );
          }
        }
      }
    });
  }
}

/* ---------- visitors ---------- */

/**
 * Draws the snail that crosses the garden.
 * @param {number} time - the time in seconds
 */
function drawSnail(time) {
  const x = ((time * 6 + view.w * 0.16) % (view.w + 160)) - 80;
  const big = clamp(size / 230, 0.55, 1.1);
  const push = Math.sin(time * 2.4) * 1.5;
  ctx.save();
  ctx.translate(x, beds[0].y + ground(0, x) + 3);
  ctx.scale(big, big);
  ctx.lineCap = 'round';
  ctx.fillStyle = ink.vine;
  ctx.beginPath();
  ctx.moveTo(-28 - push, 0);
  ctx.quadraticCurveTo(-8, -10, 11, -8);
  ctx.quadraticCurveTo(14, -25, 22, -23);
  ctx.quadraticCurveTo(31, -19, 25, -4);
  ctx.quadraticCurveTo(23, 1, 15 + push, 1);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 2.4;
  lines(ink.vine, () => {
    line(21, -20, 20 + push * 0.4, -33);
    line(26, -19, 31 + push * 0.4, -31);
  });
  ctx.fillStyle = ink.flower;
  dot(-3, -19, 16);
  dot(20 + push * 0.4, -34, 2.8);
  dot(31 + push * 0.4, -32, 2.8);
  ctx.lineWidth = 2.4;
  lines(ink.detail, () => {
    for (let i = 0; i < 32; i++) {
      const a = i * 0.4;
      const q = 11.5 * (1 - i / 35);
      ctx.lineTo(-3 + Math.cos(a) * q, -19 + Math.sin(a) * q);
    }
  });
  ctx.restore();
}

/**
 * Draws the worm in the soil.
 * @param {number} time - the time in seconds
 */
function drawWorm(time) {
  const x = view.w * 0.07 + Math.sin(time * 0.15) * 20;
  const y = beds[0].y + Math.min(0.34 * size + 20, view.h - view.bar - 18 - beds[0].y);

  /**
   * Finds the height of one part of the worm.
   * @param {number} i - which part, counting from the tail
   * @returns {number} distance down
   */
  function at(i) {
    return y + Math.sin(i * 0.55 - time * 1.6) * 5;
  }

  /**
   * Adds the worm's body to the current shape.
   */
  function body() {
    for (let i = 0; i <= 16; i++) {
      ctx.lineTo(x + i * 4, at(i));
    }
  }

  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.lineWidth = 11;
  lines(ink.flower, body);
  ctx.lineWidth = 2;
  lines(ink.detail, () => {
    for (const i of [4, 6, 8]) {
      line(x + i * 4, at(i) - 3, x + i * 4, at(i) + 3);
    }
  });
  ctx.fillStyle = ink.detail;
  dot(x + 64, at(16) - 1, 1.8);
}

/* ---------- water ---------- */
const can = { x: 0, y: 0, on: false };

/**
 * Waters the nearest letter. Wet letters grow more moss, and sometimes a new plant.
 * @param {number} x - where the drop landed
 * @param {number} bed - which line it landed on
 */
function soak(x, bed) {
  // a letter stays as it was written
  if (page !== 'garden') {
    return;
  }
  let near = null;
  let gap = size * 0.9;
  for (const letter of gardenLetters) {
    if (!letter.gone && letter.bed === bed && Math.abs(letter.x - x) < gap) {
      gap = Math.abs(letter.x - x);
      near = letter;
    }
  }
  if (!near) {
    return;
  }
  near.wet = Math.min(0.78, near.wet + 0.004);
  const total = gardenLetters.reduce((t, letter) => t + letter.plants.length, 0);
  if (Math.random() > 0.05 || near.plants.length > 7 || total > 150) {
    return;
  }
  const front = near.plants.filter((plant) => plant.front).length < 3 && Math.random() < 0.4;
  // Tall ones come up beside a letter, never across the middle of it, so words stay readable.
  let place;
  if (front) {
    place = clamp((x - near.x) / (near.wide * near.s), -0.5, 0.5);
  } else if (x < near.x) {
    place = -between(0.36, 0.56);
  } else {
    place = between(0.36, 0.56);
  }
  const plant = sprout(front, 0, place);
  plant.watered = true;
  near.plants.push(plant);
}

/**
 * Adds one drop of water.
 * @param {number} x - distance across
 * @param {number} y - distance down
 */
function drip(x, y) {
  let landsOn = 0;
  beds.forEach((bed, i) => {
    if (bed.on && y < bed.y - 4 && x > bed.x0 && x < bed.x1) {
      landsOn = i;
    }
  });
  drops.push({
    x: x,
    y: y,
    v: between(140, 280),
    bed: landsOn,
    end: beds[landsOn].y + ground(landsOn, x),
  });
}

/**
 * Draws the watering can, while the mouse or finger is down.
 * @param {number} time - the time in seconds
 */
function drawCan(time) {
  if (!can.on) {
    return;
  }
  ctx.save();
  ctx.translate(can.x + 48, can.y - 24);
  ctx.rotate(-0.42 + Math.sin(time * 6) * 0.03);
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.lineWidth = 6;
  ctx.strokeStyle = ink.vine;
  ctx.beginPath();
  ctx.arc(23, 2, 18, -1.5, 1.4);
  ctx.stroke();
  ctx.lineWidth = 8;
  lines(ink.vine, () => line(-18, 13, -44, -9));
  ctx.fillStyle = ink.flower;
  ctx.beginPath();
  ctx.moveTo(-20, -18);
  ctx.lineTo(20, -18);
  ctx.lineTo(25, 24);
  ctx.lineTo(-25, 24);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 2.6;
  lines(ink.detail, () => {
    line(-12, -10, -15, 15);
    line(-4, -10, -5, 4);
  });
  ctx.translate(-46, -11);
  ctx.rotate(0.7);
  ctx.fillStyle = ink.vine;
  ctx.beginPath();
  ctx.ellipse(0, 0, 5, 12, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/* ---------- one moment ---------- */

/**
 * Moves everything forward a little: growing, gliding, raining.
 * @param {number} seconds - how much time has passed
 */
function advance(seconds) {
  const glide = 1 - Math.exp(-seconds * 11);
  for (const bed of beds) {
    if (bed.on) {
      bed.k = clamp(bed.k + seconds * 1.8);
    } else {
      bed.k = clamp(bed.k - seconds * 3);
    }
    if (bed.goal) {
      for (const key in bed.goal) {
        bed[key] += (bed.goal[key] - bed[key]) * glide;
      }
    }
  }
  for (const letter of gardenLetters) {
    for (const key in letter.goal) {
      letter[key] += (letter.goal[key] - letter[key]) * glide;
    }
    if (letter.gone) {
      letter.fade += seconds * 1.7;
      continue;
    }
    // being written: not there yet
    if (letter.wait > 0) {
      letter.wait -= seconds;
      continue;
    }
    for (const plant of letter.plants) {
      plant.age += seconds;
    }
    if (letter.moss) {
      letter.creep += (letter.wet - letter.creep) * seconds * 0.3;
      const m = letter.moss;
      let n = 0;
      while (m.done < m.tufts.length && m.tufts[m.done].at < letter.creep && n++ < 60) {
        paintTuft(m, m.tufts[m.done++]);
      }
    }
  }
  gardenLetters = gardenLetters.filter((letter) => letter.fade < 1);
  if (can.on) {
    for (let i = 0; i < 3; i++) {
      drip(can.x - 2 + between(-9, 9), can.y - 12);
    }
  }
  const steady = page !== 'garden' && weather === 'rain'; // gentle rain on a rainy letter
  // clouds rain too
  if (rain > 0 || (steady && Math.random() < seconds * 22)) {
    rain -= seconds;
    let count = Math.ceil(view.w / 200);
    let cloudChance = 0.7;
    if (steady) {
      count = 1;
      cloudChance = 0.35;
    }
    for (let i = 0; i < count; i++) {
      drip(between(0, view.w), between(-60, 0));
    }
    beds.forEach((bed, i) => {
      if (i && bed.on && Math.random() < cloudChance) {
        drip(between(bed.x0 + 0.2 * size, bed.x1 - 0.2 * size), bed.y + 0.3 * size);
      }
    });
  }
  let flat;
  if (page === 'garden') {
    flat = 0;
  } else {
    flat = 1;
  }

  if (calm) {
    fold = flat;
  } else {
    fold = fold + (flat - fold) * (1 - Math.exp(-seconds * 8));
  }

  if (Math.abs(flat - fold) < 0.002) {
    fold = flat;
  }
  moveVisitors(seconds);
  drops = drops.filter((d) => {
    d.v += 900 * seconds;
    d.y += d.v * seconds;
    if (d.y < d.end) {
      return true;
    }
    soak(d.x, d.bed);
    return false;
  });
}

/**
 * Draws the plants in front of a letter, or the ones behind it.
 * @param {Object} letter - the letter
 * @param {boolean} front - true for the ones in front
 * @param {number} time - the time in seconds
 */
function drawPlants(letter, front, time) {
  // a space at the end of a line grows nothing
  if (letter.edge) {
    return;
  }
  for (const plant of letter.plants) {
    if (plant.front !== front || plant.age <= 0) {
      continue;
    }
    const grown = clamp(plant.age / plant.life) * (1 - letter.fade);
    if (grown <= 0) {
      continue;
    }
    const x = letter.x + plant.dx * letter.wide * letter.s;
    let sway;
    if (calm) {
      sway = 0;
    } else {
      sway =
        (0.4 + 0.6 * Math.sin(time * 0.35 - x * 0.003) ** 2) *
        (Math.sin(time * 0.9 - x * 0.006 + plant.phase * 0.35) * 0.026 +
          Math.sin(time * 1.9 + plant.phase) * 0.005);
      if (front) {
        sway *= 0.4;
      }
    }

    let y = letter.y + ground(letter.bed, x);
    if (front) {
      y += 3;
    }
    if (!front && grown > 0.93 && FLOWERS.includes(plant.kind)) {
      let [tx, ty] = stalkAt(plant, sway, 1);
      if (plant.kind === 'mushroom') {
        tx = plant.lean * plant.size;
        ty = -plant.size * (plant.tall * 1.25 + 0.85);
      }
      const top = { tulip: 1.35, poppy: 1.05, daisy: 0.25, mushroom: 0 }[plant.kind] * plant.size;
      perches.set(letter.at + ':' + letter.plants.indexOf(plant), {
        x: x + (tx + Math.sin(plant.lean) * top) * letter.s,
        y: y + (ty - top) * letter.s,
      });
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(letter.s, letter.s);
    drawPlant(plant, grown, sway);
    ctx.restore();
  }
}

/**
 * Draws one letter with its moss on top.
 * @param {Object} letter - the letter
 */
function drawLetter(letter) {
  // letters are simply there or not: only the garden grows
  if (letter.blank || letter.gone || letter.wait > 0) {
    return;
  }
  const y = letter.y + ground(letter.bed, letter.x) + letter.s * 0.02;
  const scale = letter.s / EM;
  const left = letter.x - (letter.wide / 2) * letter.s;
  ctx.font = fontAt(letter.s);
  ctx.fillStyle = ink.letters;
  ctx.fillText(letter.char, left + 0.035 * letter.s, y);
  for (const c of [letter.moss.under, letter.moss.over]) {
    ctx.drawImage(c, left - PAD * scale, y - BASE * scale, c.width * scale, c.height * scale);
  }
}

/**
 * Draws the blinking typing cursor.
 * @param {number} time - the time in seconds
 */
function drawCaret(time) {
  if (document.activeElement !== words || untouched || (!calm && time % 1.1 > 0.6)) {
    return;
  }
  const cursorAt = Array.from(words.value.slice(0, words.selectionEnd)).length;
  const live = gardenLetters.filter((s) => !s.gone);
  const previous = live[cursorAt - 1];
  const following = live[cursorAt];
  let x;
  if (previous) {
    x = previous.x + (previous.wide * previous.s) / 2;
  } else if (following) {
    x = following.x - (following.wide * following.s) / 2;
  } else {
    x = view.w / 2;
  }

  const y = (previous || following || beds[0]).y;
  const caretWidth = clamp(size * 0.03, 2, 6);
  ctx.fillStyle = ink.hint;
  ctx.fillRect(x - caretWidth / 2, y - size * 0.78, caretWidth, size * 0.76);
}

/**
 * Draws the whole picture, from back to front.
 * @param {number} time - the time in seconds
 * @param {boolean} [bare] - true to leave out the cursor and the watering can
 * @param {Object} [frame] - which part of the page to draw, for saved pictures
 */
function draw(time, bare = false, frame = { x: 0, y: 0, dpr: windowSize.dpr }) {
  clock = time;
  perches.clear();
  ctx.setTransform(frame.dpr, 0, 0, frame.dpr, -frame.x * frame.dpr, -frame.y * frame.dpr);
  ctx.save();
  drawPaper(); // and keep the garden inside it
  ctx.translate(view.x, view.y);
  if (!gardenLetters.length && !bare && (page === 'garden' || page === 'letter')) {
    const tapFirst = matchMedia('(pointer: coarse)').matches && document.activeElement !== words;
    ctx.fillStyle = ink.hint;
    ctx.font = fontAt(20, 0);
    ctx.textAlign = 'center';
    let hint = 'Type something';
    let above = 0.95;
    if (page === 'letter') {
      hint = 'Type a little note';
      above = 0.8;
      if (tapFirst) {
        hint = 'Tap to write a little note';
      }
      if (nudged) {
        hint = 'Write something first!';
      }
    } else if (tapFirst) {
      hint = 'Tap and type something';
    }
    ctx.fillText(hint, view.w / 2, beds[0].y - size * above);
    ctx.textAlign = 'left';
  }
  for (let i = beds.length - 1; i >= 0; i--) {
    const row = gardenLetters.filter((letter) => letter.bed === i);
    if (!row.length && beds[i].k < 0.02) {
      continue;
    }
    if (i) {
      drawCloud(i, 'back');
    } else {
      drawSoil();
    }
    if (!i) {
      for (const letter of row) {
        drawRoots(letter);
      }
    }
    for (const letter of row) {
      drawPlants(letter, false, time);
    }
    for (const letter of row) {
      drawLetter(letter);
    }
    if (!i && view.h - view.bar - beds[0].y > 56) {
      drawWorm(time);
    }
    if (i) {
      drawCloud(i, 'front');
    } else {
      drawCarpet(0);
    }
    for (const letter of row) {
      drawPlants(letter, true, time);
    }
    if (!i && page === 'garden') {
      drawSnail(time);
    }
  }
  ctx.lineCap = 'round';
  ctx.lineWidth = 3;
  lines(ink.desk, () => {
    for (const d of drops) {
      line(d.x, d.y, d.x, d.y - 10);
    }
  });
  if (!bare) {
    drawCan(time);
    drawCaret(time);
  }
  ctx.restore();
  drawVisitors(time);
}

/* ---------- the about signature ---------- */
const SIGN_FLOWERS = {
  Garden: 'poppy',
  Sorbet: 'tulip',
  Lemon: 'daisy',
  Plum: 'mushroom',
  Mint: 'tulip',
  Night: 'mushroom',
  'Poppy field': 'poppy',
  Peach: 'tulip',
  Ocean: 'poppy',
  Cherry: 'daisy',
  Cocoa: 'mushroom',
  Lavender: 'tulip',
};
const signature = byId('sign').appendChild(document.createElement('canvas'));
signature.width = 228;
signature.height = 174;

/**
 * Draws the "about" button with its little flower.
 */
function drawSign() {
  const shown = ctx;
  ctx = signature.getContext('2d');
  ctx.setTransform(3, 0, 0, 3, 0, 0);
  ctx.clearRect(0, 0, 76, 58);
  ctx.fillStyle = ink.letters;
  ctx.font = '23px "Caveat Brush", Georgia, serif';
  ctx.fillText('about', 4, 45);
  const x = 4 + ctx.measureText('abou').width + ctx.measureText('t').width * 0.5;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.lineWidth = 1.7;
  ctx.strokeStyle = ink.vine;
  ctx.beginPath();
  ctx.moveTo(x, 31);
  ctx.bezierCurveTo(x + 8, 26, x - 7, 20, x + 4, 13);
  ctx.stroke();
  ctx.translate(x + 4, 13);
  ctx.rotate(0.12);
  ctx.scale(8.5, 8.5);
  DRAW[SIGN_FLOWERS[themeName]]({ seed: 3, face: 0.75, lean: 0, tall: 0.9 }, 1);
  ctx = shown;
}

/* ---------- saving a picture ---------- */

/**
 * Saves the garden or letter as a picture.
 * @returns {Promise} finishes when it has been saved
 */
async function savePicture() {
  // A letter is saved with a little of its desk around it, and its stamp.
  const edge = 28;

  let area;
  if (page === 'garden') {
    area = { x: 0, y: 0, w: view.w, h: view.h };
  } else {
    area = { x: view.x - edge, y: view.y - edge, w: view.w + edge * 2, h: view.h + edge * 2 };
  }

  const shown = ctx;
  const dpr = clamp(2400 / Math.max(area.w, area.h), 2, 4);
  const picture = document.createElement('canvas');
  picture.width = area.w * dpr;
  picture.height = area.h * dpr;
  try {
    ctx = picture.getContext('2d');
    draw(performance.now() / 1000, true, { ...area, dpr });
    if (page !== 'garden') {
      const b = byId('stamp').getBoundingClientRect();
      const w = byId('stamp').offsetWidth;
      const h = byId('stamp').offsetHeight;
      ctx.translate(b.x + b.width / 2, b.y + b.height / 2);
      ctx.rotate(0.05);
      ctx.drawImage(paintStamp(6), -w / 2, -h / 2, w, h);
    }
  } finally {
    ctx = shown;
  }
  const blob = await new Promise((done) => picture.toBlob(done, 'image/png'));
  if (!blob) {
    return;
  }
  const file = new File([blob], 'garden-letters.png', { type: 'image/png' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      if (e.name === 'AbortError') {
        return;
      }
    }
  }
  const a = Object.assign(document.createElement('a'), {
    href: URL.createObjectURL(blob),
    download: file.name,
  });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

/* ---------- buttons, typing and watering ---------- */
const fine = matchMedia('(pointer: fine)').matches;

/**
 * Remembers a choice for next time, if the browser allows it.
 * @param {string} key - its name
 * @param {*} value - what to remember
 */
function keep(key, value) {
  try {
    localStorage.setItem('garden-letters-' + key, value);
  } catch {}
}

/**
 * Gets back a choice that was remembered.
 * @param {string} key - its name
 * @returns {string|null} what was remembered, or null
 */
function recall(key) {
  try {
    return localStorage.getItem('garden-letters-' + key);
  } catch {
    return null;
  }
}

/**
 * Puts the typing cursor back, after pressing a button.
 */
function back() {
  if (fine && (page === 'garden' || page === 'letter')) {
    words.focus({ preventScroll: true });
  }
}

/**
 * Shows or hides the list of colors.
 * @param {boolean} show - true to show it
 */
function showPanel(show) {
  panel.hidden = !show;
  byId('colors').setAttribute('aria-expanded', show);
}

for (const [name, colors] of Object.entries(THEMES)) {
  const c = colors.split(' ');
  const b = document.createElement('button');
  b.type = 'button';
  b.dataset.name = name;
  b.innerHTML = `<span class="chip" style="background:${c[1]}"><i style="background:${c[5]}"></i><i style="background:${c[2]}"></i><i style="background:${c[3]}"></i></span><span>${name}</span>`;
  b.onclick = () => {
    setTheme(name);
    keep('theme', name);
  };
  panel.append(b);
}

/**
 * Switches to the next choice of plants. Only the plants that need to change grow again.
 */
function nextPlants() {
  choice = CHOICES[(CHOICES.findIndex((c) => c[0] === choice) + 1) % CHOICES.length][0];
  for (const letter of gardenLetters) {
    const fresh = plantsFor(letter.at, letter.blank);
    letter.plants = letter.plants.map((plant, j) => {
      if (plant.watered) {
        if (plant.blooms) {
          dress(plant, bloomKind());
          plant.blooms = true;
          plant.age = between(-0.5, 0.2);
        }
        return plant;
      }

      if (fresh[j].kind === plant.kind) {
        return plant;
      }

      return Object.assign(fresh[j], { age: between(-0.5, 0.2) });
    });
  }
  dressPage();
}
byId('colors').onclick = () => showPanel(panel.hidden);
byId('plants').onclick = () => {
  nextPlants();
  back();
};
byId('lettering').onclick = () => {
  const n = (lettering + 1) % LETTERINGS.length;
  keep('lettering', n);
  setLettering(n);
  back();
};
byId('smaller').onclick = () => {
  resizeLetters(-1);
  back();
};
byId('bigger').onclick = () => {
  resizeLetters(1);
  back();
};
byId('rain').onclick = () => {
  rain = 3;
  back();
};
byId('save').onclick = savePicture;
byId('over').onclick = () => {
  words.value = '';
  untouched = false;
  seed = newSeed();
  setWords('');
  keep('words', '');
  words.focus();
};
byId('sign').onclick = () => {
  words.blur();
  about.showModal();
};
byId('enough').onclick = () => about.close();
about.onclick = (e) => {
  if (e.target === about) {
    about.close();
  }
};
about.onclose = back;

words.addEventListener('input', () => {
  untouched = false;
  nudged = false;
  setWords(words.value);
  keep('words', words.value);
});
words.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    words.blur();
  }
  if (e.key === 'Escape') {
    showPanel(false);
  }
  if (e.key.startsWith('Arrow')) {
    untouched = false;
  }
});
addEventListener('keydown', (e) => {
  // typing anywhere reaches the garden
  if (
    e.target === words ||
    (page !== 'garden' && page !== 'letter') ||
    document.querySelector('dialog[open]') ||
    e.metaKey ||
    e.ctrlKey ||
    e.altKey ||
    (e.key.length !== 1 && e.key !== 'Backspace') ||
    (e.key === ' ' && e.target.tagName === 'BUTTON')
  ) {
    return;
  }
  words.focus();
  if (untouched) {
    words.select();
  }
});

/**
 * Moves the watering can to the mouse or finger.
 * @param {PointerEvent} e - the movement
 */
function follow(e) {
  can.x = e.clientX;
  can.y = e.clientY;
}
words.addEventListener('pointerdown', (e) => {
  follow(e);
  showPanel(false);
  can.on = page === 'garden';
  words.setPointerCapture(e.pointerId);
  if (fine) {
    e.preventDefault();
    words.focus({ preventScroll: true });
    if (untouched) {
      words.select();
    }
  }
});
words.addEventListener('mousedown', (e) => {
  if (fine) {
    e.preventDefault();
  }
});
words.addEventListener('pointermove', follow);
for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  words.addEventListener(name, () => {
    can.on = false;
  });
}
