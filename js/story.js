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
      'number:app': { text: 'I showed them a code.', why: 'I asked the chat app to link my computer to their number. It gave me this code. Only they can enter it.' },
      'number:sms': { text: 'Their chat app sent them a code.', why: 'I tried to log in with their number. The code in that message is all I need.' },
    },
    steps: {
      'number:app': { text: 'Victim gave me their number.', why: 'Many real sites ask for one, so it feels normal.' },
      'number:sms': { text: 'Victim gave me their number and chose SMS.', why: 'They know codes by SMS. What people know feels safe.' },
      'app:open': { text: 'Victim opened their chat app.', why: 'That message was from the real app. It makes my page look real too.' },
      'app:back': { text: 'Victim looked for another way.', why: 'There are two ways. Both end with me.' },
      'code:confirm': { text: 'Victim typed my code. Done.', why: 'In a real attack, my computer would be linked to their chats now.' },
      'code:back': { text: 'Victim closed the chat app.', why: 'My page still shows the code. I can wait.' },
      'sms:send': { text: 'Victim gave me the code. Done.', why: 'The message said “do not share”. In a real attack, their chat account would be mine now.' },
      'sms:back': { text: 'Victim looked for another way.', why: 'There are two ways. Both end with me.' },
    },
  },
  'prove-you-study': {
    last: 'Your AI will stay locked',
    start: ({ after }) => {
      if (after === 'trapped') return { text: 'I told them that someone is in their account.', why: 'It is true. It is me. Now they want to prove that they are the real one.' };
      if (after === 'escaped') return { text: 'I stopped asking for a number.', why: 'They kept their phone safe. So I ask who they are.' };
      return { text: 'Victim opened my page.', why: 'I tell them that the offer is for students only. Proving it sounds fair.' };
    },
    steps: {
      'prove:sendId': { text: 'Victim gave me their ID. Done.', why: 'Students show it every day. In a real attack, I would borrow in their name now. Their empty bank account does not matter.' },
      'prove:sendSelfie': { text: 'Victim gave me their face. Done.', why: 'Careful people keep their ID. But a face is an ID too. In a real attack, I would borrow in their name now.' },
      'prove:type': { text: 'Victim had no photo.', why: 'The number of the card is fine too.' },
      'typed:sendId': { text: 'Victim gave me their ID number. Done.', why: 'In a real attack, I would borrow in their name now. Their empty bank account does not matter.' },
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
