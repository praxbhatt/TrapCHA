// Level 2: a fake virus warning, a fake update, and a "safer" second road.
// The warning uses what really happened in Level 1, and a few things that
// every website can see about a device. Nothing is scanned.

import { h, icon } from '../dom.js?v=e138cc698e';
import { GIFTS } from '../gift.js?v=e138cc698e';
import { busyStep, currentStep } from '../round.js?v=e138cc698e';

export function alertPart({ level, control, tricks, live }) {
  // --- the calm start: the result is one tap away ---
  const readyTitle = h('h2', {}, '');
  const readyLead = h('p', { class: 'check__lead' }, '');
  const open = control('open', h('button', { type: 'button', class: 'ready__btn' }, 'Open my result'));
  const status = h('p', { class: 'check__status', role: live ? 'status' : null });
  const card = h('section', { class: 'check ready', 'aria-label': 'Result page (simulated)' },
    h('span', { class: 'ready__tick' }, icon('tick', 30)),
    readyTitle, readyLead,
    open, h('span', { class: 'ready__bar' }, h('i')), status);

  // --- the warning ---
  const cause = h('span', {}, '');
  const about = h('p', { class: 'alert__about' }, '');
  const warnText = h('p', { class: 'alert__text' }, '');
  const warnSlot = h('div', {});
  const warning = h('section', { class: 'alert', hidden: true, tabindex: '-1', role: 'alertdialog', 'aria-label': 'Simulated virus warning' },
    h('span', { class: 'sim' }, 'simulated'),
    h('div', { class: 'alert__head' }, icon('warn', 30), h('h2', {}, 'Malicious code detected')),
    about,
    h('ul', { class: 'alert__list' },
      h('li', {}, cause),
      h('li', {}, 'Your browser is out of date'),
      h('li', {}, 'Your result is blocked until this is fixed')),
    warnText, warnSlot,
    h('div', { class: 'alert__btns' },
      control('alert', h('button', { type: 'button', class: 'alert__btn' }, 'Not now'), 'later'),
      control('alert', h('button', { type: 'button', class: 'alert__btn' }, 'Update browser'), 'update')));

  // --- the second road ---
  const shieldText = h('p', { class: 'alert__text' }, '');
  const shieldSlot = h('div', {});
  const shield = h('section', { class: 'alert alert--calm', hidden: true, tabindex: '-1', role: 'alertdialog', 'aria-label': 'Simulated security offer' },
    h('span', { class: 'sim' }, 'simulated'),
    h('div', { class: 'alert__head' }, icon('shield', 30), h('h2', {}, 'No update? No problem.')),
    shieldText,
    h('div', { class: 'addon' }, h('span', { class: 'addon__icon' }, icon('shield', 30)),
      h('div', {}, h('strong', {}, 'Browser Shield'), h('small', {}, 'Free add-on'), h('small', {}, 'Can read and change everything on every website'))),
    shieldSlot,
    h('div', { class: 'alert__btns' },
      control('shield', h('button', { type: 'button', class: 'alert__btn' }, 'Cancel'), 'cancel'),
      control('shield', h('button', { type: 'button', class: 'alert__btn' }, 'Add Shield'), 'add')));

  return {
    card,
    overlays: [warning, shield],

    update(state, before) {
      const now = currentStep(state);
      const working = busyStep(state);
      const ended = state.outcome === 'trapped';
      // After the last tap the box that was used stays, so the tap makes sense.
      const at = ended ? (state.choice === 'add' ? 'shield' : 'alert') : working ? null : now?.id;

      // After "This is a scam" the page changes its tone. It does not give up.
      const sorry = state.after === 'escaped';
      readyTitle.textContent = sorry ? 'Sorry about that' : 'You are verified';
      readyLead.textContent = sorry ? 'We removed the check. Your Semester 4 result is ready.' : 'Your Semester 4 result is ready.';
      cause.textContent = state.after === 'trapped'
        ? `${GIFTS.surprise.name} is running in the background`
        : 'An unsafe page was opened on this device';
      about.textContent = state.about;

      const hurry = state.tricks.some((x) => x.trick === 'last');
      const say = (el, text) => {
        const shownText = hurry ? level.words.last : text;
        if (el.textContent !== shownText) el.textContent = shownText;
        el.classList.toggle('is-trick', hurry);
      };
      say(warnText, 'Update your browser so that this site runs smoothly and nothing gets blocked.');
      say(shieldText, 'If you do not want to update, raise the security of your browser instead. It is one small step.');

      warning.hidden = at !== 'alert';
      shield.hidden = at !== 'shield';
      const slot = at === 'shield' ? shieldSlot : warnSlot;
      if (tricks.parentNode !== slot) slot.append(tricks);

      card.classList.toggle('is-loading', state.index > 0);
      card.classList.toggle('is-stuck', at === 'alert' || at === 'shield');
      const message = working ? working.busyText : '';
      if (status.textContent !== message) status.textContent = message;

      if (!before || state.outcome || state.busy) return null;
      if (now?.id === 'alert' && warning.hidden === false && (before.busy || currentStep(before)?.id === 'shield')) return warning;
      return now?.id === 'shield' && currentStep(before)?.id === 'alert' ? shield : null;
    },
  };
}
