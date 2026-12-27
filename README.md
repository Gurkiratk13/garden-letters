# Garden Letters

Type a few words and let a garden grow over them, then mail it to someone as a letter.

<p align="center">
  <img src="docs/garden.gif" width="100%" alt="The word hello being typed on a dark green page. Moss creeps over the letters while stems grow up from the soil and open into pink flowers, and then it rains.">
</p>

## What you can do

- **Grow a garden.** Type up to 48 characters. Moss creeps over the letters, and everything else grows up from the soil.
- **Write more.** The bottom line stands in the soil, and every line above it floats on a cloud.
- **Water it.** Hold and drag to use the watering can, or make it rain. Wet spots grow more.
- **Make it yours.** Pick the plants, one of 12 color themes, one of 4 fonts, and how big the letters are.
- **Save a picture** when you like what came up.

## Mail a letter

Put your garden on paper, choose the weather and a visitor, then press Send to get a link.

<p align="center">
  <img src="docs/letter.png" width="85%" alt="A letter on dark blue paper that says miss you mom. The first words sit on a cloud, the last word stands in soil, and there is a stamp with a tiny garden in the corner.">
</p>

## Open one

Whoever gets your link finds a sealed envelope. They open it, and the same garden grows for them.

<p align="center">
  <img src="docs/letter.gif" width="85%" alt="An orange envelope opens and a sheet of paper slides out. The words miss you appear on it, moss and pink flowers grow around them, and a butterfly lands.">
</p>

## How it works

**The moss.** Each letter is drawn out of sight, and the code looks for pixels with nothing above them. Those are the top edges, so that's where moss settles first. Then it spreads down and climbs up from the soil.

**The plants.** A stem's whole path is decided when it sprouts, and growing just travels further along it. Buds hang their heads, then lift and open.

**The letter.** There's no database. Your note is packed into the link itself, along with your choices and a number called a seed. The seed makes the "random" garden grow the same way every time. Nothing is secret, though: **anyone with the link can read the note.**

## The files

| File | What it does |
| --- | --- |
| `helpers.js` | colors, random numbers and small math helpers |
| `moss.js` | finds the tops of the letters and grows moss |
| `plants.js` | draws the flowers, ferns, grass and mushrooms |
| `garden.js` | page one: places the letters and draws everything |
| `letter.js` | page two: the paper, the envelope and the links |

It's plain HTML, CSS and JavaScript, drawn on a canvas. There are no libraries and nothing to install.

**To run it,** download this project and open `index.html` in your browser.

## Credits

Made by gk, built with assistance from Claude. Inspired by [Type Garden](https://type-garden.vercel.app) by Akshat Agarwal.

The fonts are Bagel Fat One, Caveat Brush, Patrick Hand and Young Serif, all free from Google Fonts.
