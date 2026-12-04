export type Mode = 'service' | 'academy';
export const DARK = { bg: '#0b1220', card: '#111a2e', border: '#22304d', primary: '#4ade80', onPrimary: '#06210f', text: '#e6f1ff', muted: '#8aa0bf', danger: '#f87171', warn: '#fbbf24' };
export const LIGHT = { bg: '#f3f7fc', card: '#ffffff', border: '#d3dded', primary: '#0b78d9', onPrimary: '#ffffff', text: '#14223b', muted: '#5b6b85', danger: '#d9382f', warn: '#b86e00' };
// Mutable on purpose: Shell calls applyTheme() on every render so the Service (dark) and Academy (light) sections match the web app.
export const C = { ...DARK };
export const applyTheme = (m: Mode) => { Object.assign(C, m === 'academy' ? LIGHT : DARK); };
export const MONO = 'Courier';
