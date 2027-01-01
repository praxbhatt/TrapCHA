// The only real files in this project: funny pictures, sent when the player
// falls into a trap. Each one is a plain JPEG from our own site, sent once per visit.
//   url   the picture on this site
//   name  the name the browser saves it under. The ending is always the true one.

export const GIFTS = Object.freeze({
  surprise: Object.freeze({
    url: 'img/surprise-from-the-scammer.jpg',
    name: 'surprise-from-the-scammer.jpg',
    height: 1777,
    alt: 'The surprise picture: a cat, a dog, a sheep and an owl. “Thanks for using our website. You got something to learn today.”',
  }),
  appPhone: Object.freeze({
    url: 'img/key-generated.jpg',
    name: 'api-key-generator.apk.jpg',
    height: 1656,
    alt: 'The key picture: two cats, a dog and a goat. “Key generated. It opens absolutely nothing.”',
  }),
  appLaptop: Object.freeze({
    url: 'img/key-generated.jpg',
    name: 'api-key-generator-setup.jpg',
    height: 1656,
    alt: 'The key picture: two cats, a dog and a goat. “Key generated. It opens absolutely nothing.”',
  }),
  waited: Object.freeze({
    url: 'img/thanks-for-waiting.jpg',
    name: 'your-api-key.txt.jpg',
    height: 1775,
    alt: 'The waiting picture: a sleeping dog, an owl, a bulldog and a ram. “Thanks for waiting. There was never a line, and there is no key.”',
  }),
});

const sent = new Set();

/**
 * Call it from the player's tap. Returns 'sent', or 'already' after the first time.
 * 'sent' means we asked the browser. It may still ask the player, or refuse.
 */
export function sendGift(gift, doc = document) {
  if (sent.has(gift.url)) return 'already';
  sent.add(gift.url);
  // A browser that ignores "download" opens the picture in this hidden frame,
  // so the game itself is never replaced.
  const frame = doc.createElement('iframe');
  frame.name = `gift-${sent.size}`;
  frame.hidden = true;
  frame.title = 'Surprise picture';
  const link = doc.createElement('a');
  link.href = gift.url;
  link.download = gift.name;
  link.target = frame.name;
  link.hidden = true;
  doc.body.append(frame, link);
  link.click();
  link.remove();
  return 'sent';
}
