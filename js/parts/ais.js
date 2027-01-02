// The six AIs of the offer. All of them are made up, and so are their signs: img/ai-*.svg.
// No sign copies the one of a real AI. Each is a drawing of ours of a thing: a knot, a
// prompt by night, a planet, a whale, two flames, the wind.

import { h, icon } from '../dom.js?v=616af5e99d';
import { sceneOf } from './scenes.js?v=616af5e99d';

export const AIS = Object.freeze([
  { id: 'askwell', name: 'Askwell', does: 'Answers anything', ask: 'Explain recursion like I am ten' },
  { id: 'nightpatch', name: 'Nightpatch', does: 'Writes and fixes code', ask: 'Why does my loop never stop?' },
  { id: 'farside', name: 'Farside', does: 'Makes hard topics easy', ask: 'Black holes, in five lines' },
  { id: 'baleen', name: 'Baleen', does: 'Reads long PDFs', ask: 'Sum up this 40-page PDF', opens: 'when you confirm' },
  { id: 'twinlight', name: 'Twinlight', does: 'Makes images and video', ask: 'A poster for our college fest', opens: 'after the code' },
  { id: 'galewise', name: 'Galewise', does: 'Plans your work', ask: 'Plan my week before the exams', opens: 'with your photo' },
].map(Object.freeze));

export const signOf = (ai, size) => h('img', { class: 'sign', src: `img/ai-${ai.id}.svg`, alt: '', width: size, height: size });

/** All six in a row. */
export const signRow = (size) => h('ul', { class: 'signs', 'aria-label': 'Six AIs in one pass' },
  AIS.map((ai) => h('li', {}, signOf(ai, size), h('span', {}, ai.name))));

/** The scene of an AI behind glass. Without .is-lit on it or around it, it is dark and still. */
export const paneOf = (ai, whole) => h('div', { class: 'pane' }, sceneOf(ai.id, whole), h('span', { class: 'pane__lock' }, icon('lock', 20)));

/**
 * One card each, with its scene. lit: how many are open.
 * says(ai, i) is the last line of a card.
 */
export function aiCards(look, says, lit = AIS.length) {
  const states = AIS.map((ai, i) => h('span', {}, says(ai, i)));
  const cards = AIS.map((ai, i) => h('li', { class: i < lit ? 'is-lit' : null }, paneOf(ai), h('b', {}, signOf(ai, 24), ai.name), h('p', {}, ai.does), states[i]));
  return { el: h('ul', { class: `cards ${look}` }, cards), cards, states };
}
