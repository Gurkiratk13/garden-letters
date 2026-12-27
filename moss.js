/**
 * @file Finds the top edges of each letter and grows moss on them.
 * Garden Letters, made by gk and built with assistance from Claude.
 */

/* ---------- moss: finds every upward-facing edge of a letter and settles there ---------- */
const EM = 300;

const PAD = 40;
const BASE = 270;
const ruler = document.createElement('canvas').getContext('2d', { willReadFrequently: true });

/**
 * Measures how much room a letter needs.
 * @param {string} char - one letter
 * @returns {number} its width, where 1 is the letter size
 */
function widthOf(char) {
  ruler.font = fontAt(EM);
  let width = 0.36; // a space
  if (char !== ' ') {
    width = ruler.measureText(char).width / EM;
  }
  return width + 0.07;
}

/**
 * Finds where moss can grow on a letter. It draws the letter out of sight, then looks for
 * pixels with nothing above them, because moss settles on top edges.
 * @param {string} char - one letter
 * @param {number} width - its width from widthOf
 * @returns {Object} the tufts, in the order they appear, and two empty canvases to paint them
 *   on
 */
function findMoss(char, width) {
  const width2 = Math.ceil(width * EM + PAD * 2);
  const height = BASE + 90;
  ruler.canvas.width = width2;
  ruler.canvas.height = height;
  ruler.font = fontAt(EM);
  ruler.fillText(char, PAD + 0.035 * EM, BASE);
  const px = ruler.getImageData(0, 0, width2, height).data;

  /**
   * Checks whether a spot is part of the letter.
   * @param {number} x - distance across
   * @param {number} y - distance down
   * @returns {boolean} true if the letter covers it
   */
  function solid(x, y) {
    return (
      x >= 0 && y >= 0 && x < width2 && y < height && px[((y | 0) * width2 + (x | 0)) * 4 + 3] > 128
    );
  }

  const patch = wander(roll() * 999);
  const drip = wander(roll() * 999);
  const climb = wander(roll() * 999);
  const tufts = [];
  for (let x = 0; x < width2; x += 4) {
    let last = -99;
    let first = true;
    for (let y = 2; y < BASE; y++) {
      if (!solid(x, y) || solid(x, y - 1) || y - last < 10) {
        continue;
      }
      last = y;
      const steep = solid(x - 6, y - 9) || solid(x + 6, y - 9);
      let start = patch(x / 38 + y / 70) * 0.7;
      if (!first) {
        start += 0.18;
      }
      if (steep) {
        start += 0.22;
      }
      const deep = 6 + EM * 0.17 * drip(x / 15 + y / 40) ** 2.2;
      first = false;
      for (let d = -2; d < deep; d += 5) {
        if (d > 4 && !solid(x, y + d + 3)) {
          break;
        }
        tufts.push({
          x: x + between(-1.5, 1.5),
          y: y + d,
          r: between(5.5, 8.5) * (1 - (0.35 * Math.max(0, d)) / deep),
          at: start + (d / EM) * 1.6,
          shade: (d / deep) * roll() * 1.5,
          tick: roll() < 0.4,
        });
      }
      if (!steep && roll() < 0.05) {
        tufts.push({ x, y: y - 3, stalk: between(12, 24), lean: between(-5, 5), at: start + 0.2 });
      }
    }
    // It climbs up from the damp soil too.
    const up = 10 + EM * 0.2 * climb(x / 16) ** 2.4;
    for (let d = 0; d < up; d += 5) {
      if (solid(x, BASE - d - 3)) {
        tufts.push({
          x,
          y: BASE - d,
          r: between(5.5, 8.5),
          at: 0.06 + (d / EM) * 2,
          shade: roll() * 0.8,
          tick: roll() < 0.3,
        });
      }
    }
  }
  tufts.sort((a, b) => a.at - b.at);

  /**
   * Makes an empty canvas the size of the letter.
   * @returns {HTMLCanvasElement} the canvas
   */
  function sheet() {
    return Object.assign(document.createElement('canvas'), { width: width2, height: height });
  }

  return { tufts, done: 0, under: sheet(), over: sheet() };
}

/**
 * Paints one tuft of moss.
 * @param {Object} moss - the letter's moss
 * @param {Object} tuft - the tuft to paint
 */
function paintTuft(moss, tuft) {
  const under = moss.under.getContext('2d');
  const over = moss.over.getContext('2d');
  over.lineCap = 'round';
  if (tuft.stalk) {
    over.strokeStyle = ink.moss;
    over.lineWidth = 2.4;
    over.beginPath();
    over.moveTo(tuft.x, tuft.y);
    over.quadraticCurveTo(
      tuft.x,
      tuft.y - tuft.stalk * 0.6,
      tuft.x + tuft.lean,
      tuft.y - tuft.stalk,
    );
    over.stroke();
    over.fillStyle = ink.vine;
    over.beginPath();
    over.arc(tuft.x + tuft.lean, tuft.y - tuft.stalk, 4, 0, TAU);
    over.fill();
    return;
  }
  under.fillStyle = ink.moss;
  under.beginPath();
  under.arc(tuft.x, tuft.y, tuft.r * 0.8, 0, TAU);
  under.fill();
  under.lineCap = 'round';
  under.lineWidth = 1.7;
  under.strokeStyle = ink.moss;
  under.beginPath(); // a fringe of tiny strands
  for (let i = 0; i < 4; i++) {
    const a = -Math.PI / 2 + between(-1.5, 1.5);
    const l = tuft.r * between(1, 1.7);
    under.moveTo(tuft.x, tuft.y);
    under.lineTo(tuft.x + Math.cos(a) * l, tuft.y + Math.sin(a) * l);
  }
  under.stroke();
  let color;
  if (tuft.shade > 0.6) {
    color = ink.mossDark;
  } else if (tuft.tick) {
    color = ink.sprig;
  } else {
    color = null;
  }

  if (!color) {
    return;
  }
  over.strokeStyle = color;
  over.lineWidth = 1.5;
  over.beginPath();
  for (let i = 0; i < 3; i++) {
    const x = tuft.x + between(-4, 4);
    const y = tuft.y + between(-2, 3);
    over.moveTo(x, y);
    over.lineTo(x + between(-2.5, 2.5), y - between(4, 7));
  }
  over.stroke();
}

/**
 * Paints all the moss again, after the colors change.
 * @param {Object} moss - the letter's moss
 */
function repaintMoss(moss) {
  for (const c of [moss.under, moss.over]) {
    c.getContext('2d').clearRect(0, 0, c.width, c.height);
  }
  for (let i = 0; i < moss.done; i++) {
    paintTuft(moss, moss.tufts[i]);
  }
}
