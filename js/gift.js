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
  updatePhone: Object.freeze({
    url: 'img/update-complete.jpg',
    name: 'browser-update.apk.jpg',
    height: 1814,
    alt: 'The update picture: two cats, a dog and a goat. “Update complete. Your browser is exactly as old as it was before.”',
  }),
  updateLaptop: Object.freeze({
    url: 'img/update-complete.jpg',
    name: 'browser-update-setup.jpg',
    height: 1814,
    alt: 'The update picture: two cats, a dog and a goat. “Update complete. Your browser is exactly as old as it was before.”',
  }),
  shieldPhone: Object.freeze({
    url: 'img/shield-activated.jpg',
    name: 'browser-shield.apk.jpg',
    height: 1851,
    alt: 'The shield picture: a sleeping dog, an owl, a bulldog and a ram. “Shield activated. It protects you from absolutely nothing.”',
  }),
  shieldLaptop: Object.freeze({
    url: 'img/shield-activated.jpg',
    name: 'browser-shield-setup.jpg',
    height: 1851,
    alt: 'The shield picture: a sleeping dog, an owl, a bulldog and a ram. “Shield activated. It protects you from absolutely nothing.”',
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
