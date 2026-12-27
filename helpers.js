/**
 * @file Colors, random numbers and small math helpers that every other file uses.
 * Loads first.
 * Garden Letters, made by gk and built with assistance from Claude.
 */

/* ---------- colors ---------- */
// The same twelve themes as Flower Letters: desk, paper, flower, vine, detail, letters.
// The last four are new: soil, deep soil, moss, light moss.
const PARTS = [
  'desk',
  'paper',
  'flower',
  'vine',
  'detail',
  'letters',
  'soil',
  'deep',
  'moss',
  'sprig',
];
const THEMES = {
  Garden: '#1F4D3A #FFF3E0 #FF4F8B #F07A12 #FFE1EC #1F4D3A #CF9468 #BD8056 #8FB23C #D5E48A',
  Sorbet: '#F7B6C6 #FFF8F2 #2346E8 #E8261C #C9D4FF #1B1B3A #C98F78 #B57A64 #86B65E #D3EAA2',
  Lemon: '#FFC93C #FFFDF5 #FF5A36 #3257FF #FFE0D4 #23204A #D49A62 #C0844D #93B53D #DCE888',
  Plum: '#B79CFF #2E1437 #FFD94A #FF6FA8 #8A4B00 #FFFFFF #6F3D49 #58303B #8DB84A #D2E68A',
  Mint: '#8ED8BE #FFF9EC #E63C2F #7A3FF2 #FFD8CC #2B1B47 #C48E6C #AF7857 #7FB85A #CFEA9A',
  Night: '#3A4FD0 #0D1B4C #FF6A5E #9FB4FF #FFE0DA #FFF6E8 #6E4140 #553034 #86B84E #CBE486',
  'Poppy field': '#FFC4E0 #0F3B2E #FF4FA0 #FF8A1F #FFD9EA #FFF6E0 #6E3F2C #572F21 #93C44A #D8EC92',
  Peach: '#FF9E7A #FFF1E6 #D81E5B #E8710A #FFE3C2 #5A1230 #D29070 #BE7A5B #9BB34C #DFE794',
  Ocean: '#0E7C86 #E9F7F5 #FF5A4E #0A6FB8 #FFF3D6 #0B2F3F #BE967C #A88067 #7FB56C #CDEAAA',
  Cherry: '#FFB3C1 #7A0F2B #FFC7D3 #FF8A3D #B3123C #FFF3EA #4C1C1D #3A1214 #A3BF4C #E0EB94',
  Cocoa: '#F2B8A0 #3B1F1A #FF7F6B #E8B04A #FFE9D2 #FFF4E6 #704333 #5A3226 #9BB24C #D9E08E',
  Lavender: '#7C5CD6 #F3EEFF #F2542D #C2379B #FFE08A #2C1A5C #BF918C #A97974 #8CB860 #D6E99E',
};
const CHOICES = [
  ['wild', 'Wild mix'],
  ['poppy', 'Poppies'],
  ['daisy', 'Daisies'],
  ['tulip', 'Tulips'],
  ['mushroom', 'Mushrooms'],
  ['fern', 'Ferns'],
];

/* ---------- small helpers ---------- */

/**
 * Shortcut for finding an element on the page.
 * @param {string} id - the element's id
 * @returns {HTMLElement} the element
 */
function byId(id) {
  return document.getElementById(id);
}

const canvas = byId('garden');
const words = byId('words');
const panel = byId('themes');
const about = byId('about');
let ctx = canvas.getContext('2d'); // swapped briefly for the signature and for saving
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TAU = Math.PI * 2;
const SERIF = 'Georgia, "Times New Roman", "Noto Serif", serif';
// The same lettering as Flower Letters, plus its garden serif.
const LETTERINGS = [
  ['Classic', ''],
  ['Chunky', 'Bagel Fat One'],
  ['Handwritten', 'Caveat Brush'],
  ['Storybook', 'Young Serif'],
];
let lettering = 0;

/**
 * Builds the font setting the canvas needs.
 * @param {number} size - letter size in pixels
 * @param {number} [n] - which lettering to use (its place in LETTERINGS)
 * @returns {string} a CSS font, such as "bold 40px Georgia"
 */
function fontAt(size, n = lettering) {
  if (n) {
    return `400 ${size}px "${LETTERINGS[n][1]}", ${SERIF}`;
  }

  return `bold ${size}px ${SERIF}`;
}

/**
 * Keeps a number inside a range.
 * @param {number} x - the number to check
 * @param {number} [a] - the lowest it may be
 * @param {number} [b] - the highest it may be
 * @returns {number} the number, moved into the range if it was outside
 */
function clamp(x, a = 0, b = 1) {
  return Math.max(a, Math.min(b, x));
}

// Chance, but repeatable: the same numbers grow the same garden for whoever opens a letter.
let roll = Math.random;

/**
 * Runs a function with repeatable random numbers. The same starting numbers always give the
 * same results, so a letter grows the same garden for whoever opens it.
 * @param {number[]} numbers - the starting numbers
 * @param {Function} make - the function to run
 * @returns {*} whatever the function returns
 */
function withDice(numbers, make) {
  let a = numbers.reduce(
    (t, n) => Math.imul(t ^ (n + 0x9e3779b9), 0x85ebca6b) ^ (t >>> 13),
    1234567,
  );

  /**
   * Gives the next repeatable random number. This is a common small generator called
   * mulberry32.
   * @returns {number} a number from 0 up to 1
   */
  function nextNumber() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  roll = nextNumber;
  try {
    return make();
  } finally {
    roll = Math.random;
  }
}

/**
 * Picks a new starting number for a whole garden.
 * @returns {number} a whole random number
 */
function newSeed() {
  return Math.floor(Math.random() * 4294967296);
}

let seed = newSeed();

/**
 * Picks a random number in a range.
 * @param {number} low - the lowest it may be
 * @param {number} high - the highest it may be
 * @returns {number} a number between them
 */
function between(low, high) {
  return low + roll() * (high - low);
}

/**
 * Picks one random thing from a list.
 * @param {Array} list - the list to pick from
 * @returns {*} one item from the list
 */
function pick(list) {
  return list[Math.floor(roll() * list.length)];
}

/**
 * Starts fast and slows down gently. Used for growing.
 * @param {number} t - progress from 0 to 1
 * @returns {number} the eased progress from 0 to 1
 */
function ease(t) {
  return 1 - (1 - t) ** 3;
}

/**
 * Turns a color like "#FF8800" into three numbers.
 * @param {string} hex - the color
 * @returns {number[]} red, green and blue from 0 to 255
 */
function parse(hex) {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

/**
 * Turns three numbers back into a color the canvas understands.
 * @param {number[]} rgb - red, green and blue
 * @returns {string} a CSS color
 */
function paint(rgb) {
  return `rgb(${rgb.map(Math.round).join(',')})`;
}

/**
 * Mixes two colors.
 * @param {number[]} colorA - the first color
 * @param {number[]} colorB - the second color
 * @param {number} amount - how much of the second color, from 0 to 1
 * @returns {number[]} the mixed color
 */
function blend(colorA, colorB, amount) {
  return colorA.map((n, i) => n + (colorB[i] - n) * amount);
}

/**
 * Measures how bright a color looks (the WCAG formula).
 * @param {number[]} rgb - red, green and blue
 * @returns {number} brightness from 0 (black) to 1 (white)
 */
function light(rgb) {
  const [r, g, b] = rgb.map((c) => {
    c /= 255;

    if (c <= 0.03928) {
      return c / 12.92;
    }

    return ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Compares two colors, to check that text is easy to read.
 * @param {number[]} colorA - the first color
 * @param {number[]} colorB - the second color
 * @returns {number} from 1 (the same) to 21 (black on white)
 */
function contrast(colorA, colorB) {
  const lightA = light(colorA);
  const lightB = light(colorB);
  return (Math.max(lightA, lightB) + 0.05) / (Math.min(lightA, lightB) + 0.05);
}

/**
 * Makes a smooth random line. It shapes the uneven ground, the clouds and the patches of moss.
 * @param {number} seed - the same seed always gives the same line
 * @returns {Function} give it a position and it returns a height from 0 to 1
 */
function wander(seed) {
  const heights = Array.from({ length: 64 }, (_, index) => {
    const s = Math.sin(seed * 91.7 + index * 127.1) * 43758.5;
    return s - Math.floor(s);
  });
  return (x) => {
    const index = Math.floor(x);
    const fraction = x - index;
    const eased = fraction * fraction * (3 - 2 * fraction);
    return heights[index & 63] * (1 - eased) + heights[(index + 1) & 63] * eased;
  };
}

let ink = {};
let themeName = '';

/**
 * Changes every color on the page and in the garden.
 * @param {string} name - a name from THEMES
 */
function setTheme(name) {
  themeName = name;
  const colors = THEMES[name].split(' ').map(parse);
  const [desk, paper, flower, , detail, letters] = colors;

  /**
   * Picks the text color that is easiest to read on a button.
   * @param {number[]} back - the button's color
   * @returns {string} a CSS color
   */
  function on(back) {
    if (contrast(back, letters) > contrast(back, paper)) {
      return paint(letters);
    }
    return paint(paper);
  }

  PARTS.forEach((part, i) => {
    ink[part] = paint(colors[i]);
    document.documentElement.style.setProperty('--' + part, ink[part]);
  });
  document.documentElement.style.setProperty('--on-desk', on(desk));
  document.documentElement.style.setProperty('--on-flower', on(flower));
  ink.back = paint(blend(flower, paper, 0.25));
  ink.hint = paint(blend(letters, paper, 0.35));
  ink.fern = paint(blend(colors[8], paper, 0.35)); // ferns and tall grass sit a little further back
  ink.fernDark = paint(blend(colors[8], paper, 0.5));
  let leafShadow = paper;
  let mossShadow = paper;
  if (light(paper) > 0.4) {
    // on light paper, shadows have to be darker than the paper
    leafShadow = [20, 10, 40];
    mossShadow = letters;
  }
  ink.vineDark = paint(blend(colors[3], leafShadow, 0.28)); // the shaded half of a leaf
  ink.mossDark = paint(blend(colors[8], mossShadow, 0.3));

  // Clouds: as much of the button color as still leaves the letters easy to read.
  let sky; // its pink would turn gray on green

  if (name === 'Poppy field') {
    sky = [150, 225, 190];
  } else {
    sky = desk;
  }

  const mist =
    [0.62, 0.5, 0.4, 0.3, 0.22, 0.15].find((a) => contrast(blend(paper, sky, a), letters) >= 4.5) ||
    0.12;
  ink.cloud = paint(blend(paper, sky, mist));
  ink.haze = paint(blend(paper, sky, mist * 0.55));
  ink.shadow = paint(blend(desk, [0, 0, 0], 0.16));
  ink.crease = paint(blend(paper, letters, 0.045)); // under the letter, and its middle fold
  ink.root = paint(blend(colors[6], letters, 0.3));
  const pale = contrast(detail, paper) > 3;

  if (pale) {
    ink.daisy = ink.detail;
  } else {
    ink.daisy = ink.flower;
  }

  if (pale) {
    ink.daisyLine = ink.flower;
  } else {
    ink.daisyLine = ink.detail;
  }

  for (const letter of gardenLetters) {
    if (letter.moss) {
      repaintMoss(letter.moss);
    }
  }
  for (const b of panel.children) {
    b.setAttribute('aria-pressed', b.dataset.name === name);
  }
  dressPage();
}
