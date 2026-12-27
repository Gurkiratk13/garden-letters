/**
 * @file Draws the flowers, ferns, grass and mushrooms. Everything starts at the soil and grows up.
 * Garden Letters, made by gk and built with assistance from Claude.
 */

/* ---------- plants: all start at the soil (0, 0) and grow up; 1 unit = 1 em ---------- */

/**
 * Adds a line to the current shape: straight with 4 numbers, curved with 6.
 * @param {...number} points - x and y of the start, the bend (if curved) and the end
 */
function line(...points) {
  ctx.moveTo(points[0], points[1]);
  if (points.length === 4) {
    ctx.lineTo(points[2], points[3]);
  } else {
    ctx.quadraticCurveTo(points[2], points[3], points[4], points[5]);
  }
}

/**
 * Draws a filled circle.
 * @param {number} x - center, across
 * @param {number} y - center, down
 * @param {number} size - radius
 */
function dot(x, y, size) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, size), 0, TAU);
  ctx.fill();
}

/**
 * Draws several lines in one color.
 * @param {string} color - the color
 * @param {Function} make - adds the lines
 */
function lines(color, make) {
  ctx.strokeStyle = color;
  ctx.beginPath();
  make();
  ctx.stroke();
}

/**
 * Gives a small irregularity that is always the same for the same plant, so plants look natural
 * but never flicker.
 * @param {Object} plant - the plant
 * @param {number} number - which irregularity
 * @returns {number} a number from -1 to 1
 */
function odd(plant, number) {
  const mixed = Math.sin(plant.seed * 7.13 + number * 12.9898) * 43758.5453;
  return (mixed - Math.floor(mixed)) * 2 - 1;
}

/**
 * Starts slowly, speeds up, then stops gently. Used for opening flowers.
 * @param {number} t - progress from 0 to 1
 * @returns {number} the smoothed progress from 0 to 1
 */
function smooth(t) {
  t = clamp(t);
  return t * t * (3 - 2 * t);
}

/**
 * Finds a value part of the way between two numbers.
 * @param {number} start - the value at 0
 * @param {number} end - the value at 1
 * @param {number} amount - how far along, from 0 to 1
 * @returns {number} the value in between
 */
function mix(start, end, amount) {
  return start + (end - start) * amount;
}

/**
 * Draws a cup of petals with a crinkled edge, seen from the side.
 * @param {Object} plant - the plant
 * @param {number} n - how many crinkles
 * @param {number} wide - half its width
 * @param {number} high - its height
 * @param {number} dip - how much the sides dip
 * @param {string} color - the color
 * @param {number} from - which irregularities to use
 */
function ruffle(plant, n, wide, high, dip, color, from) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0.08);
  ctx.bezierCurveTo(-wide * 0.55, 0.06, -wide * 1.12, -high * 0.35, -wide, -high * (0.8 + dip));
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const x = -wide + 2 * wide * t;
    let y = -high * (0.8 + dip + (0.2 - dip) * Math.sin(t * Math.PI));
    if (i < n) {
      y += odd(plant, from + i) * 0.05;
    }
    const mid = x - wide / n;
    ctx.quadraticCurveTo(
      mid + odd(plant, from + i + 20) * 0.05,
      y - 0.14 - 0.06 * odd(plant, from + i + 40),
      x,
      y,
    );
  }
  ctx.bezierCurveTo(wide * 1.12, -high * 0.35, wide * 0.55, 0.06, 0, 0.08);
  ctx.fill();
}

/**
 * Draws one pointed petal growing up from (0, 0).
 * @param {number} long - its length
 * @param {number} wide - half its width
 * @param {number} bend - how far the tip leans
 */
function petal(long, wide, bend) {
  // a pointed petal growing up from (0, 0)
  ctx.beginPath();
  ctx.moveTo(0, 0.06);
  ctx.bezierCurveTo(-wide * 1.1, -long * 0.15, -wide * 1.05, -long * 0.7, bend, -long);
  ctx.bezierCurveTo(wide * 0.95, -long * 0.72, wide * 1.15, -long * 0.18, 0, 0.06);
  ctx.fill();
}

// Each flower sits on its stem at (0, 0). `o` is how far it has opened, from bud (0) to full bloom (1).
const DRAW = {
  /**
   * Draws a poppy: back petals, stamens, then front petals.
   * @param {Object} plant - the plant
   * @param {number} open - from bud (0) to full bloom (1)
   */
  poppy(plant, open) {
    const wide = mix(0.3, 1.05, open);
    const high = mix(0.75, 1.05, open);
    ruffle(plant, 5, wide * 0.92, high * 1.12, 0, ink.back, 0);
    if (open > 0.35) {
      // stamens, showing once it opens
      const s = smooth((open - 0.35) * 2);
      ctx.lineWidth = 0.035;
      lines(ink.vine, () => {
        for (let i = 0; i < 9; i++) {
          line(0, -0.4, (i - 4) * 0.11 * s, -high * 0.88 - 0.06 * odd(plant, i + 60));
        }
      });
      ctx.fillStyle = ink.vine;
      for (let i = 0; i < 9; i++) {
        dot((i - 4) * 0.11 * s, -high * 0.88 - 0.06 * odd(plant, i + 60), 0.045);
      }
    }
    ctx.save();
    ctx.translate(-wide * 0.26, 0);
    ctx.rotate(-0.2 * open);
    ruffle(plant, 4, wide * 0.72, high * 0.86, 0.02, ink.flower, 100);
    ctx.restore();
    ctx.save();
    ctx.translate(wide * 0.3, 0.02);
    ctx.rotate(0.24 * open);
    ruffle(plant, 4, wide * 0.68, high * 0.78, 0.04, ink.flower, 140);
    ctx.lineWidth = 0.03;
    lines(ink.back, () => {
      ctx.moveTo(-0.1, 0);
      ctx.quadraticCurveTo(-wide * 0.72, -high * 0.25, -wide * 0.62, -high * 0.66);
    });
    ctx.restore();
    ctx.lineWidth = 0.032;
    lines(ink.detail, () => {
      for (const [x, l] of [
        [-0.62, 0.6],
        [-0.4, 0.68],
        [-0.16, 0.56],
        [0.24, 0.5],
        [0.46, 0.62],
        [0.68, 0.52],
      ]) {
        line(
          x * wide * 0.3,
          -0.14,
          x * wide * 0.62,
          -high * 0.35,
          x * wide,
          -high * (l + 0.04 * odd(plant, x * 90)),
        );
      }
    });
    ctx.fillStyle = ink.vine;
    dot(0, 0.05, 0.13);
  },

  /**
   * Draws a daisy seen at an angle, so the far petals look shorter.
   * @param {Object} plant - the plant
   * @param {number} open - from bud (0) to full bloom (1)
   */
  daisy(plant, open) {
    const n = 17; // seen at an angle, so the far petals look shorter
    const face = plant.face;

    /**
     * Works out where one petal goes.
     * @param {number} i - which petal
     * @returns {Object} its tip, its width and how far back it is
     */
    function ray(i) {
      const a =
        ((i / (n - 1)) * 2 - 1) * Math.PI * mix(0.09, 0.97, open) + odd(plant, i) * 0.07 * open;
      const long = mix(0.62, 1.02, open) * (1 + odd(plant, i + 30) * 0.1);
      const w = 0.115 * (1 + odd(plant, i + 50) * 0.2);
      const ex = Math.sin(a) * long;
      const ey = -Math.cos(a) * long * mix(1, face, open);
      const l = Math.hypot(ex, ey) || 1;
      const nx = (-ey / l) * w;
      const ny = (ex / l) * w;
      return { ex, ey, nx, ny, back: Math.cos(a) };
    }

    const rays = Array.from({ length: n }, (_, i) => ray(i)).sort((a, b) => b.back - a.back);
    ctx.fillStyle = ink.vine;
    ctx.beginPath();
    ctx.ellipse(0, 0.06, 0.24, 0.2, 0, 0, TAU);
    ctx.fill();
    for (const r of rays) {
      ctx.fillStyle = ink.daisy;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(
        r.ex * 0.35 + r.nx,
        r.ey * 0.35 + r.ny,
        r.ex * 0.9 + r.nx * 1.3,
        r.ey * 0.9 + r.ny * 1.3,
        r.ex,
        r.ey,
      );
      ctx.bezierCurveTo(
        r.ex * 0.9 - r.nx * 1.3,
        r.ey * 0.9 - r.ny * 1.3,
        r.ex * 0.35 - r.nx,
        r.ey * 0.35 - r.ny,
        0,
        0,
      );
      ctx.fill();
      ctx.lineWidth = 0.022;
      lines(ink.daisyLine, () => line(r.ex * 0.38, r.ey * 0.38, r.ex * 0.72, r.ey * 0.72));
    }
    const c = mix(0.08, 0.3, open);
    ctx.fillStyle = ink.vine;
    ctx.beginPath();
    ctx.ellipse(0, -0.06 * open, c, c * mix(1, face * 1.15, open), 0, 0, TAU);
    ctx.fill();
    if (open > 0.5) {
      ctx.fillStyle = ink.vineDark;
      for (let i = 0; i < 14; i++) {
        const a = i * 2.4;
        const d = c * 0.82 * Math.sqrt(i / 14);
        dot(Math.cos(a) * d, -0.06 + Math.sin(a) * d * face * 1.1, 0.022);
      }
    }
  },

  /**
   * Draws a tulip: two petals behind, then three in front.
   * @param {Object} plant - the plant
   * @param {number} open - from bud (0) to full bloom (1)
   */
  tulip(plant, open) {
    const spread = mix(0.1, 0.34, open);
    const long = mix(0.95, 1.42, open);
    const wide = mix(0.26, 0.5, open);
    ctx.fillStyle = ink.back;
    for (const s of [-0.55, 0.6]) {
      ctx.save();
      ctx.rotate(s * spread);
      petal(long * (1 + 0.04 * odd(plant, s * 9)), wide * 0.85, 0.03);
      ctx.restore();
    }
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.rotate(s * spread);
      ctx.translate(s * wide * 0.22, 0);
      ctx.fillStyle = ink.flower;
      petal(long * (0.93 + 0.05 * odd(plant, s + 5)), wide * 0.92, s * 0.1);
      ctx.lineWidth = 0.028;
      lines(ink.detail, () => {
        line(s * 0.08, -long * 0.22, s * 0.16, -long * 0.5, s * 0.11, -long * 0.76);
        line(s * 0.2, -long * 0.24, s * 0.3, -long * 0.42, s * 0.25, -long * 0.6);
      });
      ctx.restore();
    }
    ctx.fillStyle = ink.flower;
    petal(long * 0.86, wide * 0.8, 0.05 * odd(plant, 3));
    ctx.lineWidth = 0.024;
    lines(ink.back, () => {
      ctx.moveTo(-wide * 0.62, -long * 0.18);
      ctx.bezierCurveTo(-wide * 0.86, -long * 0.42, -wide * 0.42, -long * 0.72, 0, -long * 0.84);
      ctx.moveTo(wide * 0.66, -long * 0.18);
      ctx.bezierCurveTo(wide * 0.8, -long * 0.44, wide * 0.4, -long * 0.72, 0, -long * 0.84);
    });
    ctx.lineWidth = 0.028;
    lines(ink.detail, () => {
      line(0, -long * 0.16, 0.03, -long * 0.42, 0, -long * 0.66);
      line(-0.13, -long * 0.2, -0.19, -long * 0.36, -0.13, -long * 0.52);
      line(0.13, -long * 0.2, 0.19, -long * 0.36, 0.13, -long * 0.52);
    });
  },

  /**
   * Draws a mushroom. It comes up as a button, then the cap spreads and shows its gills.
   * @param {Object} plant - the plant
   * @param {number} open - from button (0) to full size (1)
   */
  mushroom(plant, open) {
    // pushes up as a button, then the cap spreads and shows its gills
    const up = mix(0.35, plant.tall * 1.25, smooth(open * 1.5));

    const cap = mix(0.36, 1, smooth(open * 1.35 - 0.35));
    const tilt = plant.lean * 1.6;
    const tx = tilt * up * 0.5;
    ctx.fillStyle = ink.detail;
    ctx.beginPath();
    ctx.moveTo(-0.2, 0.1);
    ctx.bezierCurveTo(-0.24, -up * 0.2, -0.1 + tx * 0.5, -up * 0.6, -0.12 + tx, -up);
    ctx.lineTo(0.12 + tx, -up);
    ctx.bezierCurveTo(0.1 + tx * 0.5, -up * 0.6, 0.26, -up * 0.2, 0.22, 0.1);
    ctx.fill();
    ctx.lineWidth = 0.026;
    lines(ink.vine, () => {
      line(-0.08, -0.05, -0.05 + tx * 0.4, -up * 0.45);
      line(0.06, 0, 0.05 + tx * 0.4, -up * 0.38);
    });
    ctx.save();
    ctx.translate(tx, -up);
    ctx.rotate(tilt);
    const under = 0.2 * smooth(open * 1.5 - 0.5);
    ctx.fillStyle = ink.back;
    ctx.beginPath();
    ctx.ellipse(0, 0, cap * 0.96, under + 0.03, 0, 0, TAU);
    ctx.fill();
    if (under > 0.05) {
      ctx.lineWidth = 0.02;
      lines(ink.detail, () => {
        for (let i = -5; i <= 5; i++) {
          line(i * 0.025, 0, i * 0.165 * cap, under * 0.95 * Math.sqrt(1 - (i / 6) ** 2));
        }
      });
    }
    ctx.fillStyle = ink.flower;
    ctx.beginPath();
    ctx.moveTo(-cap, 0.02);
    ctx.bezierCurveTo(
      -cap * 0.98,
      -0.5 - odd(plant, 1) * 0.06,
      -cap * 0.5,
      -0.86,
      odd(plant, 2) * 0.1,
      -0.88,
    );
    ctx.bezierCurveTo(cap * 0.55, -0.88, cap * 0.96, -0.46 + odd(plant, 3) * 0.06, cap, 0.02);
    ctx.quadraticCurveTo(cap * 0.5, -0.09, 0, -0.07);
    ctx.quadraticCurveTo(-cap * 0.5, -0.09, -cap, 0.02);
    ctx.fill();
    ctx.fillStyle = ink.detail;
    [
      [-0.55, -0.32, 0.1],
      [-0.2, -0.62, 0.12],
      [0.22, -0.4, 0.14],
      [0.6, -0.26, 0.08],
      [0.42, -0.66, 0.07],
      [-0.24, -0.2, 0.055],
    ].forEach(([x, y, r], i) => {
      ctx.beginPath();
      ctx.ellipse(
        x * cap + odd(plant, i + 8) * 0.04,
        y,
        r * (0.7 + 0.3 * cap) * (1 + 0.2 * odd(plant, i + 15)),
        r * 0.72,
        x * 0.8,
        0,
        TAU,
      );
      ctx.fill();
    });
    ctx.restore();
  },
};

const FLOWERS = ['poppy', 'daisy', 'tulip', 'mushroom'];

/**
 * Finds a point on a stem. The whole path is decided at the start, and growing just travels
 * further along it.
 * @param {Object} plant - the plant
 * @param {number} sway - how far the breeze pushes it
 * @param {number} t - from the soil (0) to the tip (1)
 * @returns {number[]} x and y
 */
function stalkAt(plant, sway, t) {
  return [
    plant.bend * Math.sin(t * Math.PI) +
      plant.bend2 * Math.sin(t * TAU) * t +
      plant.lean * t * t +
      sway * t * t,
    -plant.high * (t - 0.03 * t * t),
  ];
}

/**
 * Draws a stem that gets thinner toward the tip.
 * @param {Object} plant - the plant
 * @param {number} head - how much has grown, from 0 to 1
 * @param {number} sway - how far the breeze pushes it
 * @param {number} [thick] - thickness, where 1 is normal
 */
function drawStalk(plant, head, sway, thick = 1) {
  // tapers toward the tip
  const left = [];

  const right = [];
  const n = 16;
  for (let i = 0; i <= n; i++) {
    const t = (head * i) / n;
    const [x, y] = stalkAt(plant, sway, t);
    const [x2, y2] = stalkAt(plant, sway, t + 0.01);
    const l = Math.hypot(x2 - x, y2 - y) || 1;
    const w = mix(0.0125, 0.0065, t) * thick * (0.45 + 0.55 * Math.min(1, (head - t) * 5 + 0.35));
    const nx = (-(y2 - y) / l) * w;
    const ny = ((x2 - x) / l) * w;
    left.push([x + nx, y + ny]);
    right.unshift([x - nx, y - ny]);
  }
  ctx.fillStyle = ink.vine;
  ctx.beginPath();
  ctx.moveTo(0.013 * thick, 0.03);
  for (const q of [...left, ...right]) {
    ctx.lineTo(...q);
  }
  ctx.lineTo(-0.013 * thick, 0.03);
  ctx.fill();
}

/**
 * Draws a leaf unfolding away from its stem. One half sits in the shade.
 * @param {number} x - where it joins the stem, across
 * @param {number} y - where it joins the stem, down
 * @param {Object} leafShape - the leaf's size and side
 * @param {number} open - how far it has unfolded, from 0 to 1
 * @param {number} turn - the direction it points
 */
function drawLeaf(x, y, leafShape, open, turn) {
  // unfolds away from the stem; one half sits in shade
  if (open < 0.03) {
    return;
  }
  const long = leafShape.long * open;
  const wide = long * leafShape.wide * (0.45 + 0.55 * open);
  const b = leafShape.side * long * 0.16;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);

  /**
   * Draws half of the leaf.
   * @param {number} s - -1 for the light half, 1 for the shaded half
   */
  function half(s) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(long * 0.08, 0, long * 0.14, 0);
    ctx.bezierCurveTo(long * 0.3, s * wide * 1.25, long * 0.68, s * wide * 0.95 + b * 0.5, long, b);
    ctx.quadraticCurveTo(long * 0.55, b * 0.1, 0, 0);
    ctx.fill();
  }
  ctx.fillStyle = ink.vine;
  half(-1);
  ctx.fillStyle = ink.vineDark;
  half(1);
  ctx.lineWidth = 0.007;
  lines(ink.vine, () => {
    line(0, 0, long * 0.55, b * 0.1, long * 0.9, b * 0.82);
  });
  ctx.lineWidth = 0.004;
  lines(ink.detail, () => {
    for (const at of [0.3, 0.46, 0.62]) {
      const m = b * at * at;
      line(long * at, m, long * (at + 0.1), m - wide * 0.45);
    }
  });
  ctx.restore();
}

/**
 * Adds one thin blade to the current shape. Grass and ferns are made of these.
 * @param {number} x - base, across
 * @param {number} y - base, down
 * @param {number} long - its length
 * @param {number} wide - its width
 * @param {number} a - the direction it points
 * @param {number} [droop] - how far the tip hangs over
 */
function blade(x, y, long, wide, a, droop = 0) {
  // a narrow leaf, added to the current shape
  const c = Math.cos(a);

  const s = Math.sin(a);
  const ex = x + c * long + droop;
  const ey = y + s * long + Math.abs(droop) * 0.45;
  const mx = x + c * long * 0.55;
  const my = y + s * long * 0.55;
  ctx.moveTo(x - s * wide * 0.5, y + c * wide * 0.5);
  ctx.quadraticCurveTo(mx - s * wide, my + c * wide, ex, ey);
  ctx.quadraticCurveTo(mx + s * wide, my - c * wide, x + s * wide * 0.5, y - c * wide * 0.5);
}

/**
 * Draws one plant. Every plant starts at the soil (0, 0) and grows up, and 1 is the size of a
 * letter.
 * @param {Object} plant - the plant
 * @param {number} grown - how much has grown, from 0 to 1
 * @param {number} sway - how far the breeze pushes it
 */
function drawPlant(plant, grown, sway) {
  ctx.lineCap = ctx.lineJoin = 'round';
  if (plant.kind === 'mushroom') {
    ctx.scale(plant.size, plant.size);
    ctx.rotate(sway * 0.15);
    const s = smooth(grown * 4);
    ctx.scale(s, s);
    DRAW.mushroom(plant, clamp(grown * 1.1));
    return;
  }
  if (FLOWERS.includes(plant.kind)) {
    const head = ease(clamp(grown / 0.62));
    const open = smooth((grown - 0.45) / 0.55);
    const bud = smooth((grown - 0.08) / 0.4);
    for (const leafShape of plant.leaves) {
      if (leafShape.low) {
        const o = ease(clamp((grown - 0.04) / 0.6));

        if (leafShape.side > 0) {
          ctx.fillStyle = ink.vine;
        } else {
          ctx.fillStyle = ink.vineDark;
        }

        ctx.beginPath();
        blade(
          leafShape.side * 0.012,
          0.04,
          leafShape.long * o,
          0.05 * leafShape.wide,
          -Math.PI / 2 + leafShape.side * leafShape.open * (0.4 + 0.6 * o) + sway,
          leafShape.side * leafShape.long * 0.2 * o,
        );
        ctx.fill();
      }
    }
    let thick = 1;
    if (plant.front) {
      thick = 0.75;
    }
    drawStalk(plant, head, sway, thick);
    for (const leafShape of plant.leaves) {
      if (!leafShape.low && head > leafShape.at) {
        const [x, y] = stalkAt(plant, sway, leafShape.at);
        const o = ease(clamp((grown - leafShape.at * 0.5) / 0.55));
        drawLeaf(
          x,
          y,
          leafShape,
          o,
          -Math.PI / 2 +
            leafShape.side * leafShape.open * (0.25 + 0.75 * o) +
            sway * 1.5 +
            0.03 * Math.sin(sway * 60 + leafShape.at * 9),
        );
      }
    }
    const [x, y] = stalkAt(plant, sway, head);
    const [x2, y2] = stalkAt(plant, sway, head - 0.03);
    // A young bud hangs its head, and lifts it as it opens.
    let droop = 0.95;
    if (plant.kind === 'tulip') {
      droop = 0.15;
    }
    const nod = droop * (1 - smooth((grown - 0.3) / 0.5)) * plant.way;
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(x - x2, y2 - y) + nod + plant.turn * open + sway * 1.4);
    const s = plant.size * mix(0.16, 1, bud * mix(0.45, 1, open));
    ctx.scale(s, s);
    DRAW[plant.kind](plant, open);
    return;
  }
  if (plant.kind === 'curl') {
    // a young fern, unrolling a little as it rises
    const head = ease(grown);
    drawStalk(plant, head, sway, 1.15);
    const [x, y] = stalkAt(plant, sway, head);
    const s = plant.way;
    const R = plant.size * mix(0.5, 1, grown);
    const turns = mix(1.9, 1.3, grown) * TAU;
    ctx.beginPath();
    ctx.strokeStyle = ink.vine;
    for (let i = 0; i < 34; i++) {
      const a = Math.PI + (i / 33) * turns;
      const q = R * (1 - i / 40);
      const b = Math.PI + ((i + 1) / 33) * turns;
      const r = R * (1 - (i + 1) / 40);
      ctx.lineWidth = mix(0.015, 0.024, i / 33);
      ctx.beginPath();
      ctx.moveTo(x + s * (R + Math.cos(a) * q), y + Math.sin(a) * q);
      ctx.lineTo(x + s * (R + Math.cos(b) * r), y + Math.sin(b) * r);
      ctx.stroke();
    }
    return;
  }
  if (plant.kind === 'fern') {
    // each frond unrolls from the middle of the clump
    for (let f = 0; f < plant.fronds; f++) {
      const side = (f / (plant.fronds - 1)) * 2 - 1 + odd(plant, f) * 0.12;
      const L = plant.high * (1 - Math.abs(side) * 0.22 + 0.08 * odd(plant, f + 9));
      const head = ease(clamp(grown * 1.25 - f * 0.05));
      if (head < 0.03) {
        continue;
      }

      /**
       * Finds a point on a fern frond.
       * @param {number} t - from the base (0) to the tip (1)
       * @returns {number[]} x and y
       */
      function at(t) {
        return [
          side * L * 0.78 * t ** 1.5 + sway * t * t,
          -L * (1.28 * t - 0.56 * t * t * (0.35 + Math.abs(side))),
        ];
      }

      if (plant.front) {
        ctx.fillStyle = ink.moss;
      } else if (f % 2) {
        ctx.fillStyle = ink.fern;
      } else {
        ctx.fillStyle = ink.fernDark;
      }

      ctx.beginPath();
      let n;
      if (plant.front) {
        n = 11;
      } else {
        n = 15;
      }

      for (let i = 2; i < n; i++) {
        const t = i / n;
        if (t > head) {
          break;
        }
        const [x, y] = at(t);
        const [x2, y2] = at(t + 0.02);
        const a = Math.atan2(y2 - y, x2 - x);
        let unfolded = (head - t) * 5;
        if (head > 0.98) {
          unfolded += 1;
        }
        const long = L * 0.25 * Math.sin(Math.PI * (t * 0.86 + 0.12)) ** 0.8 * smooth(unfolded);
        blade(x, y, long, long * 0.13 + 0.002, a - 1.0, 0);
        blade(x, y, long, long * 0.13 + 0.002, a + 1.0, 0);
      }
      ctx.fill();
      ctx.lineWidth = 0.008;
      lines(ink.moss, () => {
        ctx.moveTo(0, 0.03);
        for (let i = 1; i <= 12; i++) {
          ctx.lineTo(...at((head * i) / 12));
        }
        if (head < 0.98) {
          const [x, y] = at(head);
          const R = L * 0.07 * (1.15 - head);
          let s;
          if (side < 0) {
            s = -1;
          } else {
            s = 1;
          }

          for (let i = 1; i < 18; i++) {
            const a = Math.PI + (i / 18) * TAU * 1.3;
            const q = R * (1 - i / 22);
            ctx.lineTo(x + s * (R + Math.cos(a) * q), y + Math.sin(a) * q);
          }
        }
      });
    }
    return;
  }

  if (plant.front) {
    ctx.fillStyle = ink.moss;
  } else {
    ctx.fillStyle = ink.fern;
  }

  ctx.beginPath(); // grass: thin blades, the long ones bow over
  let n;
  if (plant.front) {
    n = 9;
  } else {
    n = 11;
  }

  for (let i = 0; i < n; i++) {
    const g = ease(clamp(grown * 1.3 - 0.3 * Math.abs(odd(plant, i))));
    const long = plant.high * (0.7 + 0.3 * odd(plant, i + 3)) * g;
    blade(
      (i - n / 2) * 0.011,
      0.04,
      long,
      0.0085,
      -Math.PI / 2 + (i - n / 2 + 0.5) * 0.085 + sway * 1.5,
      odd(plant, i + 7) * long * 0.38 * g,
    );
  }
  ctx.fill();
}

let choice = 'wild';

/**
 * Decides which flower grows next, using the "Plants" button.
 * @returns {string} a kind of plant
 */
function bloomKind() {
  const any = pick(FLOWERS);

  if (choice === 'wild') {
    return any;
  }

  return choice;
}

/**
 * Makes a new plant.
 * @param {boolean} front - true if it grows in front of the letters
 * @param {number} [wait] - seconds before it starts growing
 * @param {number} [dx] - how far it is from the middle of its letter
 * @returns {Object} the plant
 */
function sprout(front, wait = 0, dx = between(-0.45, 0.45)) {
  let flowerChance = 0.68;
  let otherPlants = ['fern', 'fern', 'curl', 'grass'];
  let rootCount = 3;
  if (front) {
    flowerChance = 0.45;
    otherPlants = ['grass', 'grass', 'grass', 'fern'];
    rootCount = 1;
  }

  let kind;
  if (roll() < flowerChance) {
    kind = bloomKind();
  } else {
    kind = pick(otherPlants);
  }

  const plant = {
    front: front,
    dx: dx, // how far it stands from the middle of its letter
    age: -wait, // in seconds; it starts growing at 0
    life: between(3.6, 6), // how many seconds it takes to grow
    phase: between(0, TAU), // so plants don't all sway together
    seed: roll() * 99,
    roots: [],
  };
  for (let i = 0; i < rootCount; i++) {
    plant.roots.push({
      a: between(-0.75, 0.75), // direction
      long: between(0.1, 0.3),
      w: between(0, TAU), // where its wiggle starts
    });
  }
  return dress(plant, kind);
}

/**
 * Gives a plant its kind, size and shape.
 * Be careful with the order here: every between() and pick() uses the next random number,
 * so moving one changes what grows in letters that were already sent.
 * @param {Object} plant - the plant
 * @param {string} kind - what kind it is
 * @returns {Object} the same plant
 */
function dress(plant, kind) {
  const front = plant.front;
  const way = pick([-1, 1]);

  /**
   * Makes the two long leaves at the bottom of a tulip.
   * @returns {Object[]} the leaves
   */
  function lowLeaves() {
    const leaves = [];
    for (const side of [-1, 1]) {
      leaves.push({
        low: true,
        side: side,
        long: between(0.34, 0.52),
        wide: between(0.8, 1.1),
        open: between(0.12, 0.3),
      });
    }
    return leaves;
  }

  /**
   * Makes two or three leaves along a stem.
   * @returns {Object[]} the leaves
   */
  function stemLeaves() {
    const places = [0.16, 0.34, 0.5].slice(0, pick([2, 2, 3]));
    const leaves = [];
    for (let i = 0; i < places.length; i++) {
      let side = way;
      if (i % 2 === 1) {
        side = -way; // leaves take turns, left and right
      }
      leaves.push({
        at: places[i] + between(-0.03, 0.04),
        side: side,
        open: between(0.65, 1.05),
        long: between(0.15, 0.24) * (1 - i * 0.18),
        wide: between(0.24, 0.36),
      });
    }
    return leaves;
  }

  plant.kind = kind;
  plant.way = way;
  plant.blooms = FLOWERS.includes(kind) || (choice === 'fern' && kind === 'fern');

  // How tall it gets. Plants in front stay short, so the words can be read.
  let fernHeight;
  let grassHeight;
  if (front) {
    fernHeight = between(0.13, 0.19);
    grassHeight = between(0.1, 0.19);
  } else {
    fernHeight = between(0.48, 0.82);
    grassHeight = between(0.36, 0.62);
  }
  const curlHeight = between(0.5, 0.9);
  if (kind === 'fern') {
    plant.high = fernHeight;
  } else if (kind === 'grass') {
    plant.high = grassHeight;
  } else if (kind === 'curl') {
    plant.high = curlHeight;
  } else if (front) {
    plant.high = between(0.1, 0.17);
  } else {
    plant.high = between(0.8, 1.1);
  }

  // How big its flower, cap or curl is.
  if (kind === 'mushroom' && front) {
    plant.size = between(0.045, 0.07);
  } else if (kind === 'mushroom') {
    plant.size = between(0.085, 0.125);
  } else if (kind === 'curl') {
    plant.size = between(0.045, 0.07);
  } else if (front) {
    plant.size = between(0.045, 0.06);
  } else {
    plant.size = between(0.105, 0.15);
  }
  if (kind === 'tulip') {
    plant.size *= 0.88;
  }

  plant.tall = 1;
  if (kind === 'mushroom') {
    plant.tall = between(0.9, 1.7);
  }

  // How its stem bends. Short plants stand up straighter.
  plant.lean = between(-0.14, 0.14);
  plant.bend = between(-0.06, 0.06);
  plant.bend2 = between(-0.035, 0.035);
  if (front) {
    plant.lean *= 0.4;
    plant.bend *= 0.3;
    plant.bend2 *= 0.3;
  }
  plant.turn = between(-0.3, 0.3);
  plant.face = between(0.5, 0.82);

  plant.fronds = 3;
  if (!front) {
    plant.fronds = pick([4, 5, 5, 6]);
  }

  plant.leaves = [];
  if (!front && kind === 'tulip') {
    plant.leaves = lowLeaves();
  } else if (!front) {
    plant.leaves = stemLeaves();
  }
  return plant;
}
