// The Sekiz star: every part is two equal squares, one turned 45 degrees.
// From the centre to the side of the square is 11 equal units: heart 4, band 3, line 1, band 3.
const f = (n) => String(+n.toFixed(2));
/** Star whose upright square has half-side `s` and whose points reach `t`. */
export const star = (c, s, t = s * Math.SQRT2) => {
  const n = t - s;
  const q = [[0, -t], [n, -s], [s, -s], [s, -n]];
  let d = '';
  for (let i = 0; i < 4; i++) for (let [x, y] of q) { for (let k = 0; k < i; k++) [x, y] = [-y, x]; d += `${d ? 'L' : 'M'}${f(c + x)} ${f(c + y)}`; }
  return d + 'Z';
};
const U = 48.5 / (11 * Math.SQRT2);
export const parts = { size: 100, body: star(50, 11 * U), line: star(50, 8 * U), field: star(50, 7 * U), heart: star(50, 4 * U), under: star(50, 4 * U + .35) };
/** Any colouring. `heart: null` leaves the heart open; `line: null` leaves the line open. */
export const mark = ({ body, heart = null, line = null }, p = parts) =>
  (line ? `<path fill="${line}" d="${p.line}"/>` : '') + (heart ? `<path fill="${heart}" d="${p.under}"/>` : '') +
  `<path fill="${body}" fill-rule="evenodd" d="${p.body}${p.line}${p.field}${p.heart}"/>`;
export const svg = (inner, size = 100) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">${inner}</svg>\n`;
