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
    last: 'Your key is not active yet',
    start: ({ after }) => {
      if (after === 'trapped') return { text: 'Victim thinks they have a key.', why: 'A key that is not switched on yet lets me ask for one thing more.' };
      if (after === 'escaped') return { text: 'I took the queue away and said sorry.', why: 'They said no to my link and my login. So now I ask for something small.' };
      return { text: 'Victim opened my page.', why: 'I tell them that their key only needs to be switched on.' };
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
    last: 'Your pass will be cancelled',
    start: ({ after }) => {
      if (after === 'trapped') return { text: 'I locked their pass.', why: 'They are worried about their account now. Worried people want to fix things fast.' };
      if (after === 'escaped') return { text: 'I stopped asking for a number.', why: 'They kept their phone safe. So I ask who they are.' };
      return { text: 'Victim opened my page.', why: 'I tell them that the offer is for students only. Proving it sounds fair.' };
    },
    steps: {
      'prove:id': { text: 'Victim chose the ID card.', why: 'Students show their ID every day. It feels like nothing.' },
      'prove:selfie': { text: 'Victim chose the selfie.', why: 'Careful people keep their ID. They forget that a face is an ID too.' },
      'id:back': { text: 'Victim went back.', why: 'The other way is mine too.' },
      'selfie:back': { text: 'Victim went back.', why: 'The other way is mine too.' },
      'id:sendId': { text: 'Victim gave me their ID. Done.', why: 'An empty bank account does not matter. In a real attack, I would borrow in their name now.' },
      'selfie:sendSelfie': { text: 'Victim gave me their face. Done.', why: 'An empty bank account does not matter. In a real attack, I would borrow in their name now.' },
    },
  },
});
