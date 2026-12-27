/**
 * @file Page two: the letter. The same garden grows on a sheet of paper, gets sealed in an
 * envelope and is sent as a link. Loads last, and starts the page.
 * Garden Letters, made by gk and built with assistance from Claude.
 */

const WEATHER = [
  ['clear', 'Clear'],
  ['rain', 'Rainy'],
];
const VISITORS = [
  ['butterfly', 'Butterfly'],
  ['bee', 'Bee'],
  ['snail', 'Snail'],
];
var weather = 'clear';
var caller = 'butterfly';
var nudged = false; // true after pressing Send with nothing written

/* ---------- the paper ---------- */

/**
 * Draws the page behind the garden. On page two it is a folded sheet of paper on a desk.
 */
function drawPaper() {
  const W = windowSize.w;
  const H = windowSize.h;
  if (fold < 0.002) {
    ctx.fillStyle = ink.paper;
    ctx.fillRect(0, 0, W, H);
    return;
  }
  ctx.fillStyle = ink.desk;
  ctx.fillRect(-60, -60, W + 120, H + 120);

  // The paper shrinks from the whole screen down to a sheet on the desk.
  const x = mix(0, view.x, fold);

  const y = mix(0, view.y, fold);
  const w = mix(W, view.w, fold);
  const h = mix(H, view.h, fold);
  const nip = 7 * fold;

  /**
   * Outlines the paper, which pinches in a little at its folds.
   * @param {number} dx - how far to move it across
   * @param {number} dy - how far to move it down
   */
  function sheet(dx, dy) {
    ctx.beginPath();
    for (const [a, b] of [
      [0, 0],
      [w, 0],
      [w - nip, h / 3],
      [w, (h * 2) / 3],
      [w - nip, h],
      [nip, h],
      [0, (h * 2) / 3],
      [nip, h / 3],
    ]) {
      ctx.lineTo(x + a + dx, y + b + dy);
    }
    ctx.closePath();
  }

  ctx.fillStyle = ink.shadow;
  sheet(6 * fold, 8 * fold);
  ctx.fill();
  ctx.fillStyle = ink.paper;
  sheet(0, 0);
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = ink.crease;
  ctx.fillRect(x, y + h / 3, w, h / 3);
}

/* ---------- the stamp ---------- */

/**
 * Paints the postage stamp: a tiny garden with the plants you chose.
 * @param {number} scale - how much detail, where 1 is normal
 * @returns {HTMLCanvasElement} the stamp
 */
function paintStamp(scale) {
  const c = document.createElement('canvas');
  const shown = ctx;
  c.width = 92 * scale;
  c.height = 112 * scale;
  ctx = c.getContext('2d');
  try {
    ctx.scale(scale, scale);
    ctx.fillStyle = ink.desk;
    ctx.fillRect(2, 2, 88, 108);
    ctx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i <= 11; i++) {
      for (const y of [2, 110]) {
        dot(2 + i * 8, y, 2.6);
      }
    }
    for (let i = 0; i <= 13; i++) {
      for (const x of [2, 90]) {
        dot(x, 2 + i * (108 / 13), 2.6);
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = ink.paper;
    ctx.fillRect(10, 10, 72, 72);
    ctx.save();
    ctx.beginPath();
    ctx.rect(10, 10, 72, 72);
    ctx.clip();
    // A tiny plot of the garden: soil, moss, and whatever is growing.
    ctx.fillStyle = ink.soil;
    ctx.fillRect(10, 70, 72, 12);

    /**
     * Draws one plant on the stamp.
     * @param {string} kind - what kind it is
     * @param {number} x - distance across
     * @param {number} high - its height
     * @param {number} size - the size of its flower
     * @param {number} lean - how far it leans
     */
    function grow(kind, x, high, size, lean) {
      ctx.save();
      ctx.translate(x, 71);
      ctx.scale(60, 60);
      withDice([7, x, kind.length], () =>
        drawPlant(
          Object.assign(dress({ front: false, seed: x, phase: 0 }, kind), {
            high,
            size,
            lean,
            bend: 0.02,
            bend2: 0,
            tall: 1.1,
            turn: 0,
            face: 0.75,
          }),
          1,
          0,
        ),
      );
      ctx.restore();
    }
    if (choice === 'wild') {
      grow('fern', 46, 0.5, 0.1, 0);
      grow('tulip', 26, 0.62, 0.13, -0.05);
      grow('daisy', 48, 0.76, 0.17, 0.03);
      grow('mushroom', 68, 0.3, 0.16, 0);
    } else if (choice === 'fern') {
      grow('fern', 46, 0.95, 0.1, 0);
    } else if (choice === 'mushroom') {
      grow('mushroom', 38, 0.4, 0.3, 0);
      grow('mushroom', 66, 0.3, 0.17, 0.05);
    } else {
      grow(choice, 32, 0.5, 0.17, -0.08);
      grow(choice, 56, 0.7, 0.22, 0.05);
    }
    ctx.fillStyle = ink.moss;
    for (let x = 8; x < 86; x += 4) {
      dot(x, 71, 3 + ((x * 7) % 5) * 0.4);
    }
    ctx.restore();
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--on-desk');
    ctx.textAlign = 'center';
    ctx.font = '16px "Patrick Hand", Georgia, sans-serif';
    ctx.fillText(CHOICES.find(([k]) => k === choice)[1].toLowerCase(), 46, 99);
  } finally {
    ctx = shown;
  }
  return c;
}

/* ---------- visitors ---------- */
let visitors = [];
const MOST = 5;

/**
 * Finds the nearest flower that nobody is sitting on.
 * @param {number} x - distance across
 * @param {number} y - distance down
 * @returns {string} the flower's name, or '' if there is none
 */
function freePerch(x, y) {
  const taken = new Set(visitors.map((g) => g.perch));
  let best = '';
  let far = Infinity;
  for (const [name, spot] of perches) {
    const d = Math.hypot(spot.x - x, spot.y - y);
    if (!taken.has(name) && d < far) {
      far = d;
      best = name;
    }
  }
  return best;
}

/**
 * Calls a visitor over.
 * @param {number} x - distance across
 * @param {number} y - distance down
 */
function invite(x, y) {
  // call someone over to (x, y)
  const here = visitors.filter((g) => g.state !== 'leave');
  if (here.length >= MOST) {
    sendOff(here[0]);
  }
  const visitor = {
    kind: caller,
    state: 'fly',
    x,
    y,
    vx: 0,
    vy: 0,
    pop: 1,
    age: 0,
    way: 1,
    turn: 1,
    tilt: 0,
    seed: Math.random() * 9,
  };
  if (caller === 'snail') {
    Object.assign(visitor, {
      state: 'stroll',
      pop: 0,
      x: clamp(x, 50, view.w - 60),
      way: pick([-1, 1]),
    });
    visitor.turn = visitor.way;
  } else {
    visitor.perch = freePerch(x, y);
    visitor.at = { x, y };

    if (x < view.w / 2) {
      visitor.x = -40 - view.x;
    } else {
      visitor.x = view.w + 40;
    }

    visitor.y = y - 80 - Math.random() * 80;
  }
  if (calm) {
    visitor.pop = 1;
    if (visitor.kind !== 'snail') {
      Object.assign(visitor, { state: 'sit', x, y });
    }
  }
  visitors.push(visitor);
}

/**
 * Sends a visitor away.
 * @param {Object} visitor - the visitor
 */
function sendOff(visitor) {
  if (calm) {
    visitors = visitors.filter((o) => o !== visitor);
    return;
  }
  visitor.state = 'leave';
  visitor.perch = '';
  visitor.at = { x: view.w + view.x + 120, y: visitor.y - 200 };
  if (visitor.x < view.w / 2) {
    visitor.at.x = -120 - view.x; // the left edge is closer
  }
}

/**
 * Moves every visitor: flying, sitting or creeping.
 * @param {number} seconds - how much time has passed
 */
function moveVisitors(seconds) {
  for (const visitor of visitors) {
    visitor.age += seconds;
    if (visitor.kind === 'snail') {
      // it creeps: a stretch, then a rest, and turns around at the edge
      let popGoal = 1;
      if (visitor.state === 'leave') {
        popGoal = 0;
      }
      visitor.pop += (popGoal - visitor.pop) * Math.min(1, seconds * 5);
      visitor.x += visitor.way * (9 + 7 * Math.sin(visitor.age * 3)) * seconds;
      if (visitor.x > view.w - 45) {
        visitor.way = -1;
      }
      if (visitor.x < 45) {
        visitor.way = 1;
      }
      visitor.turn += (visitor.way - visitor.turn) * Math.min(1, seconds * 5);
      continue;
    }
    // its flower closed: try another
    if (visitor.perch && !perches.has(visitor.perch)) {
      visitor.perch = freePerch(visitor.x, visitor.y);
      visitor.state = 'fly';
      if (!visitor.perch) {
        visitor.at = { x: visitor.x, y: visitor.y - 40 };
      }
      visitor.age = 0;
    }
    let goal;
    if (visitor.perch) {
      goal = perches.get(visitor.perch);
    } else {
      goal = visitor.at;
    }

    if (visitor.state === 'sit') {
      visitor.x += (goal.x - visitor.x) * Math.min(1, seconds * 14);
      visitor.y += (goal.y - visitor.y) * Math.min(1, seconds * 14);
      visitor.tilt *= 1 - Math.min(1, seconds * 6);
      continue;
    }
    // nowhere to land: hover, looking, then go
    if (visitor.state === 'fly' && !visitor.perch) {
      visitor.perch = freePerch(visitor.at.x, visitor.at.y);
      if (!visitor.perch && visitor.age > 6) {
        sendOff(visitor);
        continue;
      }
    }
    const dx = goal.x - visitor.x;
    const dy = goal.y - visitor.y;
    const distance = Math.hypot(dx, dy) || 1;
    let speed;
    if (visitor.state === 'leave') {
      speed = 330;
    } else {
      speed = Math.min(300, distance * 2.4 + 12);
    }

    let wobble;
    if (visitor.perch) {
      wobble = Math.min(1, distance / 90);
    } else {
      wobble = 1;
    }

    let beat;
    if (visitor.kind === 'bee') {
      beat = 1.7;
    } else {
      beat = 1;
    }

    visitor.vx +=
      ((dx / distance) * speed +
        Math.cos(visitor.age * 3.1 * beat + visitor.seed) * 60 * wobble -
        visitor.vx) *
      Math.min(1, seconds * 6);
    visitor.vy +=
      ((dy / distance) * speed +
        Math.sin(visitor.age * 5.3 * beat + visitor.seed) * 95 * wobble -
        visitor.vy) *
      Math.min(1, seconds * 6);
    visitor.x += visitor.vx * seconds;
    visitor.y += visitor.vy * seconds;
    if (Math.abs(visitor.vx) > 25) {
      visitor.way = Math.sign(visitor.vx);
    }
    visitor.turn += (visitor.way - visitor.turn) * Math.min(1, seconds * 9);
    visitor.tilt += (clamp(visitor.vx / 500, -0.5, 0.5) - visitor.tilt) * Math.min(1, seconds * 6);
    if (visitor.state === 'fly' && visitor.perch && distance < 4) {
      visitor.state = 'sit';
      visitor.age = 0;
    }
  }

  /**
   * Checks whether a visitor can still be seen.
   * @param {Object} visitor - the visitor
   * @returns {boolean} false once it has left
   */
  function isStillHere(visitor) {
    if (visitor.state !== 'leave') {
      return true;
    }
    if (visitor.kind === 'snail') {
      return visitor.pop > 0.03;
    }
    return visitor.x > -110 - view.x && visitor.x < view.w + view.x + 110;
  }

  visitors = visitors.filter(isStillHere);
}

/**
 * Draws every visitor.
 * @param {number} time - the time in seconds
 */
function drawVisitors(time) {
  if (page === 'garden') {
    return;
  }
  if (calm) {
    time = 0; // hold still
  }
  const big = clamp(size * 0.22, 12, 32);
  for (const visitor of visitors) {
    let scale = big;
    let y = visitor.y;
    if (visitor.kind === 'snail') {
      scale = big * visitor.pop;
      y = beds[0].y + ground(0, visitor.x) + 3;
    }

    ctx.save();
    ctx.translate(view.x + visitor.x, view.y + y);
    ctx.scale(scale, scale);
    ctx.lineCap = ctx.lineJoin = 'round';
    VISIT[visitor.kind](visitor, time);
    ctx.restore();
  }
}

/**
 * Draws a filled oval.
 * @param {number} x - center, across
 * @param {number} y - center, down
 * @param {number} w - half its width
 * @param {number} h - half its height
 * @param {number} [turn] - how far it is turned
 */
function oval(x, y, w, h, turn = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, w, h, turn, 0, TAU);
  ctx.fill();
}
const VISIT = {
  /**
   * Draws a butterfly. It flaps in the air and opens and closes slowly when it sits.
   * @param {Object} visitor - the visitor
   * @param {number} time - the time in seconds
   */
  butterfly(visitor, time) {
    // Quick beats in the air; slow opening and closing at rest.
    let wing;
    if (visitor.state === 'sit') {
      wing = 0.72 + 0.26 * Math.sin(time * 1.8 + visitor.seed);
    } else {
      wing = 0.25 + 0.75 * Math.abs(Math.cos(visitor.age * 13));
    }

    ctx.rotate(visitor.tilt);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side * wing, 1);
      ctx.fillStyle = ink.desk; // never the letters' color, so it can't be read as one
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(0.2, -0.9, 0.9, -1.25, 1.2, -0.95);
      ctx.bezierCurveTo(1.35, -0.5, 0.9, -0.05, 0, 0.05);
      ctx.bezierCurveTo(0.8, 0, 1, 0.45, 0.8, 0.72);
      ctx.bezierCurveTo(0.5, 0.95, 0.1, 0.5, 0, 0);
      ctx.fill();
      ctx.fillStyle = ink.flower;
      oval(0.82, -0.68, 0.2, 0.17);
      oval(0.56, 0.42, 0.13, 0.12);
      ctx.restore();
    }
    ctx.fillStyle = ink.vine;
    oval(0, 0.02, 0.11, 0.55);
    ctx.strokeStyle = ink.vine;
    ctx.lineWidth = 0.07;
    ctx.beginPath();
    line(-0.03, -0.45, -0.08, -0.8, -0.28, -0.95);
    line(0.03, -0.45, 0.08, -0.8, 0.28, -0.95);
    ctx.stroke();
  },

  /**
   * Draws a bee.
   * @param {Object} visitor - the visitor
   * @param {number} time - the time in seconds
   */
  bee(visitor, time) {
    let beat;
    if (visitor.state === 'sit') {
      beat = 0.9 + 0.08 * Math.sin(time * 5);
    } else {
      beat = 0.55 + 0.45 * Math.abs(Math.sin(visitor.age * 30));
    }

    let facing = Math.max(0.2, visitor.turn);
    if (visitor.turn < 0) {
      facing = Math.min(-0.2, visitor.turn);
    }
    ctx.scale(facing, 1);
    ctx.rotate(Math.abs(visitor.tilt) * 0.5);
    ctx.fillStyle = ink.detail;
    oval(-0.28, -0.72 * beat, 0.27, 0.52 * beat, -0.45);
    oval(0.14, -0.74 * beat, 0.27, 0.52 * beat, 0.25);
    ctx.fillStyle = '#FFC21A';
    oval(0, 0, 0.88, 0.56);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, 0.88, 0.56, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = '#2A1A3A';
    ctx.lineWidth = 0.21;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    line(-0.5, -0.6, -0.4, 0, -0.5, 0.6);
    line(-0.05, -0.6, 0.05, 0, -0.05, 0.6);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#2A1A3A';
    dot(0.56, -0.08, 0.09);
    ctx.strokeStyle = ink.letters;
    ctx.lineWidth = 0.08;
    ctx.beginPath();
    line(0.6, -0.4, 0.66, -0.7, 0.9, -0.76);
    ctx.stroke();
  },

  /**
   * Draws a snail.
   * @param {Object} visitor - the visitor
   * @param {number} time - the time in seconds
   */
  snail(visitor, time) {
    let creep = 1;
    if (!calm) {
      creep = 1 + 0.07 * Math.sin(visitor.age * 3);
    }
    let facing = Math.max(0.15, visitor.turn);
    if (visitor.turn < 0) {
      facing = Math.min(-0.15, visitor.turn);
    }
    ctx.scale(facing, 1);
    ctx.fillStyle = ink.vine;
    ctx.beginPath();
    ctx.moveTo(-1.5 * creep, 0);
    ctx.quadraticCurveTo(-0.7, -0.4, 0.5, -0.35);
    ctx.quadraticCurveTo(0.85, -0.45, 0.88, -1);
    ctx.quadraticCurveTo(1.15, -1.35, 1.42 * creep, -1);
    ctx.quadraticCurveTo(1.6 * creep, -0.1, 1.2 * creep, 0);
    ctx.fill();
    ctx.strokeStyle = ink.vine;
    ctx.lineWidth = 0.1;
    ctx.beginPath();
    line(1.02, -1.05, 0.98, -1.5);
    line(1.3 * creep, -1.05, 1.42 * creep, -1.48);
    ctx.stroke();
    ctx.fillStyle = ink.letters;
    dot(0.98, -1.55, 0.12);
    dot(1.42 * creep, -1.53, 0.12);
    ctx.fillStyle = ink.flower;
    dot(-0.25, -0.92, 0.82);
    ctx.strokeStyle = ink.detail;
    ctx.lineWidth = 0.12;
    ctx.beginPath();
    for (let i = 0; i <= 50; i++) {
      const a = (i / 50) * 12;
      const r = 0.05 + (i / 50) * 0.52;
      ctx.lineTo(-0.25 + Math.cos(a) * r, -0.92 + Math.sin(a) * r);
    }
    ctx.stroke();
  },
};

/* ---------- choices ---------- */

/**
 * Makes every button and label match the choices.
 */
function dressPage() {
  /**
   * Finds the words to show for a choice.
   * @param {Array[]} list - the list of choices
   * @param {string} now - the one that is chosen
   * @returns {string} its label
   */
  function name(list, now) {
    return list.find(([k]) => k === now)[1];
  }

  byId('kind').textContent = name(CHOICES, choice);
  byId('stamp').setAttribute(
    'aria-label',
    `Plants: ${name(CHOICES, choice)}. Press to change them`,
  );
  byId('stamp').replaceChildren(paintStamp(3));
  byId('tag-face').lastElementChild.textContent = LETTERINGS[lettering][0];
  byId('tag-weather').lastElementChild.textContent = name(WEATHER, weather);
  byId('tag-visitor').lastElementChild.textContent = name(VISITORS, caller);
  for (const b of byId('envelopes').children) {
    b.setAttribute('aria-pressed', b.dataset.name === themeName);
  }
  drawSign();
}

/**
 * Finds the next choice in a list, going back to the start at the end.
 * @param {Array[]} list - the list of choices
 * @param {string} now - the one that is chosen now
 * @returns {string} the next one
 */
function after(list, now) {
  return list[(list.findIndex(([k]) => k === now) + 1) % list.length][0];
}

/* ---------- turning pages ---------- */

/**
 * Turns to another page. The garden stays where it was on the screen, then glides to its new
 * place.
 * @param {string} name - 'garden', 'letter', 'sealed' or 'reading'
 */
function turnTo(name) {
  const was = view;
  page = name;
  document.body.dataset.page = name;
  nudged = false;
  can.on = false;
  visitors = [];
  drops = [];
  rain = 0;
  byId('stamp').disabled = name !== 'letter';
  showPanel(false);
  byId('over').hidden = !words.value || (name !== 'garden' && name !== 'letter');
  dressPage();
  measure();

  // Same garden, new place: keep everything where it was on the screen, and let it glide over.
  const dx = was.x - view.x;

  const dy = was.y - view.y;
  for (const letter of gardenLetters) {
    if (letter.x !== null) {
      letter.x += dx;
      letter.y += dy;
    }
  }
  for (const bed of beds) {
    bed.y += dy;
    bed.x0 += dx;
    bed.x1 += dx;
  }
  arrange();
  if (calm) {
    snap();
  }
}

/**
 * Puts back exactly what the seed says, so the person who opens the letter gets this same
 * garden.
 */
function tidy() {
  gardenLetters = gardenLetters.filter((letter) => !letter.gone);
  gardenLetters.forEach((letter, i) => {
    if (letter.at !== i) {
      letter.at = i;
      letter.plants = plantsFor(i, letter.blank);
      for (const plant of letter.plants) {
        plant.age += 1.2;
      }

      if (letter.blank) {
        letter.moss = null;
      } else {
        letter.moss = mossFor(letter);
      }

      letter.creep = Math.min(letter.creep, 0.56);
      catchUp(letter);
    } else {
      letter.plants = letter.plants.filter((plant) => !plant.watered);
    }
    letter.wet = 0.56;
  });
}

/**
 * Gets ready for typing. Phones wait for a tap, because the keyboard would hide the page.
 */
function readyToType() {
  if (fine) {
    words.focus({ preventScroll: true });
  } else {
    words.blur();
  }
}

/**
 * Goes to page two.
 */
function writeLetter() {
  untouched = false;
  tidy();
  turnTo('letter');
  readyToType();
}

/**
 * Goes back to page one.
 */
function toGarden() {
  turnTo('garden');
  readyToType();
}

/* ---------- the link ---------- */
const THEME_NAMES = Object.keys(THEMES);

const LONGEST = 48;
const ABC = 'abcdefghijklmnopqrstuvwxyz234567';

// Links point at wherever this page is hosted.
const HOME = location.href.split('#')[0];

/**
 * Removes invisible characters that could hide or scramble text.
 * @param {string} text - the text
 * @returns {string} the text without them
 */
function clean(text) {
  return text.replace(/[\p{Cc}\p{Zl}\p{Zp}\u202a-\u202e\u2066-\u2069]/gu, '');
}

/**
 * Waits before going on.
 * @param {number} ms - how long, in milliseconds
 * @returns {Promise} finishes when the time is up
 */
function wait(ms) {
  return new Promise((done) => setTimeout(done, ms));
}

/**
 * Collects everything about the letter being written.
 * @returns {Object} the letter
 */
function letterNow() {
  /**
   * Finds a choice's place in its list.
   * @param {Array[]} list - the list of choices
   * @param {string} now - the one that is chosen
   * @returns {number} its place
   */
  function at(list, now) {
    return list.findIndex(([k]) => k === now);
  }

  return {
    text: clean(words.value),
    plants: at(CHOICES, choice),
    colors: THEME_NAMES.indexOf(themeName),
    lettering,
    weather: at(WEATHER, weather),
    visitor: at(VISITORS, caller),
    seed,
  };
}

/**
 * Packs a letter into a link: ten numbers, then the note, written with only letters and digits.
 * @param {Object} note - the letter
 * @returns {string} the link
 */
function toLink(note) {
  // a few numbers, then the note, written with only letters and digits
  const bytes = [
    1,
    note.plants,
    note.colors,
    note.lettering,
    note.weather,
    note.visitor,
    note.seed >>> 24,
    (note.seed >>> 16) & 255,
    (note.seed >>> 8) & 255,
    note.seed & 255,
    ...new TextEncoder().encode(note.text),
  ];
  let out = '';
  let hold = 0;
  let bits = 0;
  for (const byte of bytes) {
    hold = (hold << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      out += ABC[(hold >>> bits) & 31];
    }
    hold &= 255;
  }
  if (bits) {
    out += ABC[(hold << (5 - bits)) & 31];
  }
  return HOME + '#letter-' + out;
}

/**
 * Unpacks a letter from a link. Anyone can write a link, so every part is checked, and if
 * anything is wrong the whole link is ignored.
 * @param {string} hash - the part of the link after the #
 * @returns {Object|null} the letter, or null if it is not a real one
 */
function fromLink(hash) {
  const match = /^#letter-([a-z2-7]{18,400})$/.exec(hash);
  if (!match) {
    return null;
  }
  const bytes = [];
  let hold = 0;
  let bits = 0;
  for (const c of match[1]) {
    hold = (hold << 5) | ABC.indexOf(c);
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((hold >>> bits) & 255);
    }
    hold &= 255;
  }
  const [kind, plants, colors, letters, sky, visitor, seed1, seed2, seed3, seed4] = bytes;
  let text;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bytes.slice(10)));
  } catch {
    return null;
  }
  if (
    kind !== 1 ||
    !CHOICES[plants] ||
    !THEME_NAMES[colors] ||
    !LETTERINGS[letters] ||
    !WEATHER[sky] ||
    !VISITORS[visitor]
  ) {
    return null;
  }
  if (!text.trim() || text.length > LONGEST || clean(text) !== text) {
    return null;
  }
  return {
    text,
    plants,
    colors,
    lettering: letters,
    weather: sky,
    visitor,
    seed: ((seed1 << 24) | (seed2 << 16) | (seed3 << 8) | seed4) >>> 0,
  };
}

/**
 * Uses the choices from a letter.
 * @param {Object} note - the letter
 * @returns {Promise} finishes when the font is ready
 */
async function choose(note) {
  choice = CHOICES[note.plants][0];
  weather = WEATHER[note.weather][0];
  caller = VISITORS[note.visitor][0];
  seed = note.seed;
  setTheme(THEME_NAMES[note.colors]);
  await setLettering(note.lettering);
  dressPage();
}

/**
 * Clears the page straight away, without anything fading.
 */
function clearWords() {
  words.value = '';
  setWords('');
  gardenLetters = [];
  for (const bed of beds) {
    bed.k = 0;
  }
}

/* ---------- opening a letter ---------- */
let arrived = null; // the letter being opened
let draft = null; // my own note, kept while I look at a preview
let opening = 0; // changes whenever an opening should stop
let faceReady = Promise.resolve();
const arrival = byId('arrival');
const sent = byId('sent');

/**
 * Shows a sealed envelope.
 * @param {Object} note - the letter inside
 * @param {boolean} preview - true when looking at your own letter
 */
function receive(note, preview) {
  opening++;
  if (preview) {
    draft = letterNow();
  }
  arrived = note;
  untouched = false;
  document.body.classList.toggle('preview', !!preview);
  byId('after').classList.remove('ready');
  byId('note').textContent = '';
  arrival.className = '';
  words.blur();
  clearWords();
  faceReady = choose(note);
  turnTo('sealed');
  byId('open').focus({ preventScroll: true });
}

/**
 * Opens the envelope, writes out the note and lets the garden grow.
 * @returns {Promise} finishes when everything has bloomed
 */
async function unseal() {
  const mine = ++opening;

  /**
   * Checks whether this opening was interrupted, for example by going back.
   * @returns {boolean} true if it should stop
   */
  function stopped() {
    return mine !== opening;
  }

  if (!calm) {
    arrival.className = 'opening';
    await wait(1500);
    if (stopped()) {
      return;
    }
    arrival.className = 'opening leaving';
  }
  turnTo('reading');
  snap();
  fold = 1;
  await Promise.race([faceReady, wait(2500)]);
  if (stopped()) {
    return;
  }
  byId('note').textContent = arrived.text; // for screen readers
  if (calm) {
    arrival.className = '';
    setWords(arrived.text);
    for (let i = 0; i < 200; i++) {
      advance(0.05);
    }
  } else {
    // The whole note is laid out first, so nothing jumps around, then written letter by letter.
    setWords(arrived.text);
    snap();
    const all = gardenLetters;
    let gap = 0.45;
    for (const letter of all) {
      letter.wait = gap;

      if (letter.blank) {
        gap += 0.16;
      } else {
        gap += 0.11;
      }
    }
    await wait(450);
    arrival.className = '';
    await wait(gap * 1000 + 3600);
    if (stopped()) {
      return;
    }
  }
  byId('after').classList.add('ready');
  byId('reply').focus({ preventScroll: true });
  invite(view.w / 2, view.h * 0.4);
}

/**
 * Closes a letter and goes to another page. After a preview, your own note comes back.
 * @param {Function} next - turns to the next page
 * @returns {Promise} finishes when the page is ready
 */
async function leaveLetter(next) {
  opening++;
  arrival.className = '';
  byId('note').textContent = '';
  if (location.hash) {
    try {
      history.replaceState(null, '', location.pathname + location.search);
    } catch {
      location.hash = '';
    }
  }
  clearWords();
  const mineAgain = draft;
  draft = null;
  document.body.classList.remove('preview');
  // only a preview: put my own note back
  if (mineAgain) {
    await choose(mineAgain);
    words.value = mineAgain.text;
  } else {
    seed = newSeed();
  }
  setWords(words.value);
  next();
  snap();
}

/**
 * Checks whether the page was opened from a letter's link, and shows the envelope if it was.
 * @returns {boolean} true if there is a letter
 */
function openLink() {
  if (!location.hash) {
    return false;
  }
  const note = fromLink(location.hash);
  if (!note) {
    return false;
  }
  draft = null;
  for (const d of document.querySelectorAll('dialog[open]')) {
    d.close();
  }
  page = 'sealed';
  document.body.dataset.page = page;
  fit();
  receive(note, false);
  return true;
}

/* ---------- buttons ---------- */
byId('mail').onclick = writeLetter;
byId('back').onclick = () => {
  if (draft) {
    leaveLetter(writeLetter);
  } else {
    toGarden();
  }
};
byId('reply').onclick = () => leaveLetter(writeLetter);
byId('grow').onclick = () => leaveLetter(toGarden);
byId('open').onclick = unseal;
byId('stamp').onclick = () => {
  nextPlants();
  back();
};
byId('tag-face').onclick = async () => {
  await setLettering((lettering + 1) % LETTERINGS.length);
  keep('lettering', lettering);
  dressPage();
  back();
};
byId('tag-weather').onclick = () => {
  weather = after(WEATHER, weather);
  dressPage();
  back();
};
byId('tag-visitor').onclick = () => {
  caller = after(VISITORS, caller);
  dressPage();
  for (const g of [...visitors]) {
    if (g.kind !== caller) {
      sendOff(g);
    }
  }
  invite(view.w / 2, view.h * 0.4);
  back();
};
byId('paper').onclick = (e) => {
  if (e.target.closest('#stamp')) {
    return;
  }
  if (page === 'letter') {
    words.focus({ preventScroll: true });
  }
  const box = byId('paper').getBoundingClientRect();
  invite(e.clientX - box.x, e.clientY - box.y);
};
byId('letter').addEventListener('mousedown', (e) => e.preventDefault());
for (const [name, colors] of Object.entries(THEMES)) {
  const b = document.createElement('button');
  const i = document.createElement('i');
  const [desk, sheet, flower] = colors.split(' ');
  b.type = 'button';
  b.dataset.name = name;
  b.title = name;
  b.setAttribute('aria-label', name);
  i.style.cssText = `--a:${sheet};--b:${desk};--c:${flower}`;
  b.append(i);
  b.onclick = () => {
    setTheme(name);
    keep('theme', name);
    back();
  };
  byId('envelopes').append(b);
}
byId('send').onclick = () => {
  const n = letterNow();
  if (!n.text.trim()) {
    nudged = true;
    words.focus({ preventScroll: true });
    return;
  }
  tidy();
  arrange();
  byId('link').value = toLink(n);
  const online =
    location.protocol.startsWith('http') && !/^(localhost|127\.|\[::1\])/.test(location.hostname);
  byId('local').hidden = online;
  byId('copy').textContent = 'Copy link';
  words.blur();
  sent.showModal();
};
byId('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(byId('link').value);
    byId('copy').textContent = 'Copied!';
  } catch {
    byId('link').select();

    if (document.execCommand('copy')) {
      byId('copy').textContent = 'Copied!';
    } else {
      byId('copy').textContent = 'Copy it from the box';
    }
  }
};
byId('peek').onclick = () => {
  sent.close();
  receive(letterNow(), true);
};
byId('keep').onclick = savePicture;
byId('close').onclick = () => sent.close();
sent.onclick = (e) => {
  if (e.target === sent) {
    sent.close();
  }
};
sent.onclose = () => {
  if (page === 'letter') {
    readyToType();
  }
};

/* ---------- begin ---------- */
let before = 0;

/**
 * Runs about 60 times a second to move and draw everything.
 * @param {number} now - the time in milliseconds
 */
function tick(now) {
  const seconds = clamp((now - before) / 1000, 0, 0.05);
  before = now;
  if (view.w) {
    advance(seconds);
    draw(now / 1000);
  }
  requestAnimationFrame(tick);
}

/**
 * Starts the page.
 * @returns {Promise} finishes when the garden is on the screen
 */
async function begin() {
  const theme = recall('theme');
  if (THEMES[theme]) {
    setTheme(theme);
  } else {
    setTheme('Night');
  }
  zoom = clamp(Number(recall('zoom')) || 1, SMALLEST, BIGGEST);
  const n = Number(recall('lettering')) || 0;
  if (LETTERINGS[n]) {
    await setLettering(n);
  }
  words.value = recall('words') || 'hello'; // the sample word is replaced by the first key you press
  if (!openLink()) {
    fit();
    setWords(words.value);
  }
  if (calm) {
    for (let i = 0; i < 200; i++) {
      advance(0.05);
    }
  }
  addEventListener('resize', fit);
  window.visualViewport?.addEventListener('resize', fit);
  requestAnimationFrame(tick);
  addEventListener('hashchange', openLink);
  if (fine && page === 'garden') {
    words.focus({ preventScroll: true });
    words.select();
  }
  document.fonts
    ?.load('23px "Caveat Brush"')
    .then(() => document.fonts.load('16px "Patrick Hand"'))
    .then(dressPage, () => {});
}

begin();
