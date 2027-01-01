// The scammer's own words, level by level.
//   text  what the victim did        why  what the scammer thinks about it
//   last  the short form of the "do not leave" trick
//   ready  lines for the moments when the page shows something new, by the step before

export const STORY = Object.freeze({
  'one-last-step': {
    last: 'Only one step left',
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
  'get-your-key': {
    last: 'You will lose your place',
    start: ({ after }) => {
      if (after === 'trapped') return { text: 'Victim is still on my page.', why: 'They fell for the check, so they trust this page a little more.' };
      if (after === 'escaped') return { text: 'I took the check away and said sorry.', why: 'They saw through it. An apology makes me look honest.' };
      return { text: 'Victim opened my page.', why: 'I tell them that their free year is ready.' };
    },
    ready: {
      open: { text: 'I put them in a line.', why: 'There is no line. They are the only one in it.' },
      queue: { text: 'I moved them to my second site.', why: 'The address at the top changed. Most people never look.' },
    },
    steps: {
      open: { text: 'Victim asked for the API key.', why: 'There is no key. There never was.' },
      'queue:now': { text: 'Victim could not wait. Done.', why: 'I added bonus credits. Hurry did the rest.' },
      'queue:wait': { text: 'Victim chose to wait.', why: 'Patient people feel safe. I have a road for them too.' },
      'login:signin': { text: 'Victim signed in. Done.', why: 'In a real attack, I would have their account now.' },
      'login:back': { text: 'Victim went back.', why: 'Back to the line. Every button leads where I want.' },
    },
  },
});
