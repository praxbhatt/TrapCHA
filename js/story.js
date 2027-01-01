// The scammer's own words, level by level.
//   text  what the victim did        why  what the scammer thinks about it
//   last  the short form of the "do not leave" trick
//   readyAfter  the step after which the page shows something new, with ready() as its line

export const STORY = Object.freeze({
  'one-last-step': {
    last: 'Only one step left',
    readyAfter: null,
    start: () => ({ text: 'Victim opened my page.', why: 'They want premium AI for free. My check stands in the way.' }),
    steps: {
      tick: { text: 'Victim ticked my box.', why: 'The box checks nothing. It only makes the page feel familiar.' },
      images: { text: 'Victim picked the right images.', why: 'Now they feel that the hard part is over. That is when I ask.' },
      copy: { text: 'Victim tapped, text was copied.', why: 'They never saw what was inside.' },
      open_run: { text: 'Victim opened the Run box.', why: 'Now we are outside the web page. That is what I need.' },
      'open_run:key': { text: 'Victim pressed the real Windows key.', why: 'They did it by themselves, outside my page. Exactly what I need.' },
      paste: { text: 'Victim pasted my text.', why: 'One click left.' },
      run: { text: 'Victim pressed OK. Done.', why: 'In a real attack, my command would be running now.' },
      'permission:allow': { text: 'Victim tapped Allow. Done.', why: 'One tap is all my page was waiting for.' },
      'permission:block': { text: 'Victim tapped Block. Done.', why: 'I drew that box. Block was my button too.' },
    },
  },
  'update-now': {
    last: 'Do not leave',
    readyAfter: 'open',
    start: ({ after }) => {
      if (after === 'trapped') return { text: 'Victim is still on my page.', why: 'They fell for the check, so they trust this page a little more.' };
      if (after === 'escaped') return { text: 'I took the check away and said sorry.', why: 'They saw through it. An apology makes me look honest.' };
      return { text: 'Victim opened my page.', why: 'I tell them that their free year is ready.' };
    },
    ready: ({ after }) => (after === 'trapped'
      ? { text: 'I showed a virus warning.', why: 'I named the file that I sent them myself. That makes it look true.' }
      : { text: 'I showed a virus warning.', why: 'I found nothing. I only wrote it on the page.' }),
    steps: {
      open: { text: 'Victim pressed Activate Premium.', why: 'There is no free year. There never was.' },
      'alert:update': { text: 'Victim tapped Update browser. Done.', why: 'They think they are fixing a problem. I made the problem up.' },
      'alert:later': { text: 'Victim said no to the update.', why: 'Fine. I have a second road, and it sounds safer.' },
      'shield:add': { text: 'Victim added my Shield. Done.', why: 'Saying no once made them feel careful. So they said yes.' },
      'shield:cancel': { text: 'Victim cancelled the Shield.', why: 'I sent them back to the warning. Every button leads where I want.' },
    },
  },
});
