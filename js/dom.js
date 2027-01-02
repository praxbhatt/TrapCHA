// The only way this project builds HTML. Text is always text, never markup.

const SVG = 'http://www.w3.org/2000/svg';

function fill(el, attrs, children) {
  for (const [key, value] of Object.entries(attrs ?? {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else el.setAttribute(key, value === true ? '' : String(value));
  }
  el.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}

export const h = (tag, attrs, ...children) => fill(document.createElement(tag), attrs, children);
export const s = (tag, attrs, ...children) => fill(document.createElementNS(SVG, tag), attrs, children);

const ICONS = {
  tick: 'M5 12.5 L10 17.5 L19 7',
  clock: 'M12 7.5 V12.5 L15.2 14.6 M12 3.5 A8.5 8.5 0 1 0 12 20.5 A8.5 8.5 0 1 0 12 3.5',
  crowd: 'M9 11 A3 3 0 1 0 9 5 A3 3 0 1 0 9 11 M3.5 19 C3.5 15.5 6 14 9 14 S14.5 15.5 14.5 19 M15.5 11 A2.6 2.6 0 1 0 15 5.9 M17 14.2 C19.3 14.8 20.5 16.4 20.5 19',
  arrow: 'M12 4 V15 M7 10.5 L12 15.5 L17 10.5 M5 20 H19',
  globe: 'M12 3.5 A8.5 8.5 0 1 0 12 20.5 A8.5 8.5 0 1 0 12 3.5 M3.5 12 H20.5 M12 3.5 C8.5 7.5 8.5 16.5 12 20.5 C15.5 16.5 15.5 7.5 12 3.5',
  key: 'M14.5 4 A5.5 5.5 0 1 0 14.5 15 A5.5 5.5 0 1 0 14.5 4 M10.5 13.5 L4 20 M6.5 17.5 L9 20',
  chat: 'M4.5 5.5 H19.5 V16 H11 L7 19.5 V16 H4.5 Z',
  mail: 'M4 6 H20 V18 H4 Z M4 7 L12 13 L20 7',
  card: 'M3.5 6 H20.5 V18 H3.5 Z M8.5 12 A1.8 1.8 0 1 0 8.5 8.4 A1.8 1.8 0 1 0 8.5 12 M5.8 15.6 C6 13.9 7 13.4 8.5 13.4 S11 13.9 11.2 15.6 M14 10 H18 M14 13.5 H18',
  face: 'M12 3.5 A8.5 8.5 0 1 0 12 20.5 A8.5 8.5 0 1 0 12 3.5 M9 10 V10.6 M15 10 V10.6 M8.6 14.2 C10 16.6 14 16.6 15.4 14.2',
  lock: 'M6 11 H18 V20 H6 Z M8.5 11 V8 A3.5 3.5 0 0 1 15.5 8 V11',
  send: 'M5 12 H18 M12.5 6 L18.5 12 L12.5 18',
  heart: 'M12 19.5 C6.5 15.8 4 12.8 4 9.4 A4 4 0 0 1 12 7.8 A4 4 0 0 1 20 9.4 C20 12.8 17.5 15.8 12 19.5 Z',
  eye: 'M3 12 C6 7 9 5.8 12 5.8 S18 7 21 12 C18 17 15 18.2 12 18.2 S6 17 3 12 Z M12 9.4 A2.6 2.6 0 1 0 12 14.6 A2.6 2.6 0 1 0 12 9.4',
  share: 'M12 15 V4 M8 7.5 L12 3.5 L16 7.5 M6 11 V20 H18 V11',
  link: 'M10 14 L14 10 M11 7.5 L13.5 5 A3.9 3.9 0 0 1 19 10.5 L16.5 13 M13 16.5 L10.5 19 A3.9 3.9 0 0 1 5 13.5 L7.5 11',
  menu: 'M4.5 7 H19.5 M4.5 12 H19.5 M4.5 17 H19.5',
  pull: 'M9 7 L4 12 L9 17 M15 7 L20 12 L15 17',
  pause: 'M8.5 6 V18 M15.5 6 V18',
  play: 'M8 5.5 L18.5 12 L8 18.5 Z',
  next: 'M6.5 6 L14.5 12 L6.5 18 Z M17.5 6 V18',
  back: 'M17.5 6 L9.5 12 L17.5 18 Z M6.5 6 V18',
  close: 'M6.5 6.5 L17.5 17.5 M17.5 6.5 L6.5 17.5',
  again: 'M19 12 A7 7 0 1 1 16.5 6.6 M17 3 V7 H13',
};

export const icon = (name, size = 24) =>
  s('svg', { viewBox: '0 0 24 24', width: size, height: size, class: 'icon', 'aria-hidden': 'true', focusable: 'false' }, s('path', { d: ICONS[name] }));

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
