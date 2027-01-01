// The scammer's own words, level by level.
//   text  what the victim did        why  what the scammer thinks about it
//   last  the short form of the "do not leave" trick
//   ready  lines for the moments when the page shows something new, by the step before
//          (and its button, where the two lead to different things)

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
      share: { text: 'Victim tapped Share on my post.', why: 'A human check that needs a post? They did not ask.' },
      'copylink:copy': { text: 'Victim copied the link.', why: 'That was all I wanted. To the app, my post is popular now.' },
      'copylink:back': { text: 'Victim closed the share menu.', why: 'They will open it again. My check does not go on without it.' },
      pastelink: { text: 'Victim pasted the link. Done.', why: 'I throw it away. While they look at the link, my file goes to their phone.' },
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
      'login:signin': { text: 'Victim signed in. Done.', why: 'In a real attack, I would have their login now.' },
      'login:back': { text: 'Victim went back.', why: 'Back to the line. Every button leads where I want.' },
    },
  },
  'activate-your-key': {
    last: 'Your AI is still locked',
    start: ({ after }) => {
      if (after === 'trapped') return { text: 'Victim has my key, but no AI.', why: 'I show them the AI behind a lock. So close, they will give a little more.' };
      if (after === 'escaped') return { text: 'I took the queue away and said sorry.', why: 'They said no to my link and my login. So now I ask for something small.' };
      return { text: 'Victim opened my page.', why: 'I tell them that their AI only needs to be unlocked.' };
    },
    ready: {
      'contact:phone': { text: 'I gave them a code.', why: 'I asked their chat app to link my computer to that number. The code is from there.' },
      'contact:mail': { text: 'Their photo app sent them a code.', why: 'I tapped “Forgot password?” with their address. The code in that mail is all I need.' },
    },
    steps: {
      'contact:phone': { text: 'Victim gave me their number.', why: 'Many real sites ask for one, so it feels normal.' },
      'contact:mail': { text: 'Victim gave me their email instead.', why: 'They keep their number safe. But most accounts can be opened with an email and a code.' },
      'open:open': { text: 'Victim opened their chat app.', why: 'It is their own app, and I sent them there. That is why they trust it.' },
      'open:back': { text: 'Victim went back to change it.', why: 'Number or email, I take both.' },
      'link:sendLink': { text: 'Victim linked my computer. Done.', why: 'The app said what the code does. Nobody reads that far. I say thank you and go on.' },
      'link:back': { text: 'Victim closed the app.', why: 'My code is still on the page, and the message is still there.' },
      'code:sendMail': { text: 'Victim gave me the code. Done.', why: 'The mail said “do not share”. Nobody reads that far. I say thank you and go on.' },
      'code:back': { text: 'Victim went back to change it.', why: 'Number or email, I take both.' },
    },
  },
  'prove-you-study': {
    last: 'Your AI will stay locked',
    start: ({ after }) => {
      if (after === 'trapped') return { text: 'I called it the last step.', why: 'They have come this far. Nobody turns back one step before the end.' };
      if (after === 'escaped') return { text: 'I stopped asking for a number.', why: 'They kept their phone safe. So I ask who they are.' };
      return { text: 'Victim opened my page.', why: 'I tell them that every student gets one free year. Showing who you are sounds fair.' };
    },
    steps: {
      'prove:sendId': { text: 'Victim gave me their ID. Done.', why: 'People show it every day. One photo is no loan yet, but it is a real name and a real face for my forged ID.' },
      'prove:sendSelfie': { text: 'Victim gave me their face. Done.', why: 'Careful people keep their ID. But a face is what I need for a forged one.' },
      'prove:type': { text: 'Victim had no photo.', why: 'The number of the card is fine too.' },
      'typed:sendNumber': { text: 'Victim gave me their ID number. Done.', why: 'A real number makes a forged ID look real.' },
      'typed:back': { text: 'Victim went back.', why: 'The other two ways are mine too.' },
    },
  },
  'your-ai-is-open': {
    last: 'Your chat is not saved yet',
    start: ({ after }) => {
      if (after === 'trapped') return { text: 'I gave them the AI at last.', why: 'It is what they came for. Nobody doubts a thing they waited for.' };
      if (after === 'escaped') return { text: 'I stopped asking. I opened the AI.', why: 'They say no to every question of mine. So now I let them ask.' };
      return { text: 'Victim opened my AI.', why: 'It looks like every other AI. That is enough.' };
    },
    steps: {
      'ask:send': { text: 'Victim wrote to my AI. Done.', why: 'There is no AI. In a real attack, I would read every word.' },
      'ask:homework': { text: 'Victim asked for help with an assignment. Done.', why: 'First the homework, then the secrets. They always come back.' },
      'ask:resume': { text: 'Victim asked for a resume. Done.', why: 'Next they would send me their name, address and whole life.' },
      'ask:safe': { text: 'Victim asked me if I am safe. Done.', why: 'They had a doubt, and they brought it to me.' },
    },
  },
});
