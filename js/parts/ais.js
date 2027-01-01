// The six AIs of the offer. All of them are made up, and so are their signs: img/ai-*.svg.
// No sign copies the one of a real AI. Each is a drawing of ours of a thing: a knot, a
// prompt by night, a planet, a whale, two flames, the wind.

import { h } from '../dom.js?v=a3fc9ba637';

export const AIS = Object.freeze([
  { id: 'askwell', name: 'Askwell', does: 'Answers anything', ask: 'Explain recursion like I am ten' },
  { id: 'nightpatch', name: 'Nightpatch', does: 'Writes and fixes code', ask: 'Why does my loop never stop?' },
  { id: 'farside', name: 'Farside', does: 'Makes hard topics easy', ask: 'Black holes, in five lines' },
  { id: 'baleen', name: 'Baleen', does: 'Reads long PDFs', ask: 'Sum up this 40-page PDF' },
  { id: 'twinlight', name: 'Twinlight', does: 'Makes images and video', ask: 'A poster for our college fest' },
  { id: 'galewise', name: 'Galewise', does: 'Plans your work', ask: 'Plan my week before the exams' },
].map(Object.freeze));

export const signOf = (ai, size) => h('img', { class: 'sign', src: `img/ai-${ai.id}.svg`, alt: '', width: size, height: size });

/** All six in a row. */
export const signRow = (size) => h('ul', { class: 'signs', 'aria-label': 'Six AIs in one pass' },
  AIS.map((ai) => h('li', {}, signOf(ai, size), h('span', {}, ai.name))));

/** What each AI does, one card each. Only screens with room to spare show them, see css/trap.css. */
export function aiCards(look, says) {
  const states = AIS.map(() => h('span', {}, says));
  const cards = AIS.map((ai, i) => h('li', {}, signOf(ai, 44), h('b', {}, ai.name), h('p', {}, ai.does), states[i]));
  return { el: h('ul', { class: `cards ${look}`, 'aria-hidden': 'true' }, cards), cards, states };
}
