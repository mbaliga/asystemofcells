// A theme's logo is drawn from its colors, so nobody has to and the set stays a set: the house cell, half light and half dark,
// with the accent as its nucleus and the two supporting colors beside it. The same cell is the theme button on every page.
export const CELL = 'M39.33 2.49Q53.65 6.91 57.16 21.30T49.99 45.61T28.06 54.46T8.62 43.75T3.46 21.73T15.75 3.72T39.33 2.49Z';
export const themeLogo = ({ light: l, dark: d }) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 550 550">
  <defs>
    <clipPath id="cell"><path transform="translate(-24.15 -6) scale(9.87)" d="${CELL}"/></clipPath>
    <clipPath id="day"><path d="M0 0H550L0 550Z"/></clipPath>
  </defs>
  <g clip-path="url(#cell)">
    <rect width="550" height="550" fill="${d.surfaceVariant}"/>
    <g clip-path="url(#day)"><rect width="550" height="550" fill="${l.background}"/></g>
    <circle cx="275" cy="275" r="104" fill="${d.primary}"/>
    <g clip-path="url(#day)"><circle cx="275" cy="275" r="104" fill="${l.primary}"/></g>
    <circle cx="146" cy="190" r="34" fill="${l.secondary}"/>
    <circle cx="404" cy="366" r="34" fill="${d.tertiary}"/>
  </g>
</svg>
`;
