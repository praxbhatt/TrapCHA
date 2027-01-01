// Level 1 on phones: the last "check". Share the post, copy its link, paste it here.
// The link is never used. The copy is the trap: the post climbs while the player looks on.
//
// The post, the app and its share menu are drawn here. Nothing is shared, the clipboard
// is not touched, and the field shows a made-up link of ours.

import { h, icon } from '../dom.js?v=a22e595e33';

const LINK = 'postapp.example/ai-student-pass/post/1482';
const VIEWS = { before: 48.2, after: 61.4 }; // in thousands

export function postPart({ control, timings, live }) {
  const views = h('b', {}, '');
  const viewsLine = h('span', { class: 'post__views' }, icon('eye', 18), views, ' views');
  const share = control('share', h('button', { type: 'button', class: 'post__share' }, icon('share', 20), 'Share'));
  const post = h('div', { class: 'post', role: 'group', 'aria-label': 'Post on POSTAPP (simulated)' },
    h('p', { class: 'post__head' }, h('span', { class: 'post__face' }, 'AI'), h('b', {}, 'AI Student Pass'), h('span', {}, 'POSTAPP')),
    h('p', { class: 'post__text' }, 'Premium AI, free for 12 months. Students only!'),
    h('div', { class: 'post__foot' }, h('span', {}, icon('heart', 18), h('b', {}, '2.1K')), viewsLine, share));

  const pasteText = h('span', {}, '');
  const paste = control('pastelink', h('button', { type: 'button', class: 'post__paste' }, icon('link', 20), pasteText));
  const el = h('div', { class: 'post__both' }, post, paste);

  const copy = control('copylink', h('button', { type: 'button', class: 'sheet__copy' }, icon('link', 24), 'Copy link'), 'copy');
  const sheet = h('section', { class: 'sheet', hidden: true, role: 'dialog', 'aria-label': 'Share menu (simulated)' },
    h('p', { class: 'sheet__head' }, h('b', {}, 'Share this post'), h('span', { class: 'sim' }, 'simulated')),
    h('p', { class: 'sheet__link' }, LINK),
    copy,
    control('copylink', h('button', { type: 'button', class: 'sheet__close' }, 'Cancel'), 'back'));

  const place = (state, id) => state.steps.findIndex((x) => x.id === id);

  return {
    el,
    sheet,
    focus: (id) => ({ share, copylink: copy, pastelink: paste })[id],

    update(state) {
      const at = state.outcome ? null : state.steps[state.index]?.id;
      const copied = state.index > place(state, 'copylink');
      const pasted = state.index > place(state, 'pastelink');
      // After a "This is a scam" the menu closes. Nothing on the page is waiting any more.
      sheet.hidden = at !== 'copylink' || state.busy;
      const text = pasted ? LINK : copied ? 'Link copied. Tap to paste' : 'Paste the link here';
      if (pasteText.textContent !== text) pasteText.textContent = text;
      paste.classList.toggle('is-full', pasted);
      viewsLine.classList.toggle('is-up', copied);
    },

    /** The made-up views climb from the moment of the copy. In the replay they are already up. */
    tick(state, t) {
      const copied = state.index > place(state, 'copylink');
      const part = !copied ? 0 : live ? Math.min(1, Math.max(0, (t - state.since) / timings.viewsMs)) : 1;
      const text = `${(VIEWS.before + (VIEWS.after - VIEWS.before) * (1 - (1 - part) ** 2)).toFixed(1)}K`;
      if (views.textContent !== text) views.textContent = text;
    },
  };
}
