// The one real file in this project: a funny picture, sent once per visit
// when the player falls into the trap. It is a plain JPEG from our own site.

export const GIFT_NAME = 'surprise-from-the-scammer.jpg';
export const GIFT_URL = `img/${GIFT_NAME}`;

let sent = false;

/**
 * Call it from the player's tap. Returns 'sent', or 'already' after the first time.
 * 'sent' means we asked the browser. It may still ask the player, or refuse.
 */
export function sendGift(doc = document) {
  if (sent) return 'already';
  sent = true;
  // A browser that ignores "download" opens the picture in this hidden frame,
  // so the game itself is never replaced.
  const frame = doc.createElement('iframe');
  frame.name = 'gift';
  frame.hidden = true;
  frame.title = 'Surprise picture';
  const link = doc.createElement('a');
  link.href = GIFT_URL;
  link.download = GIFT_NAME;
  link.target = 'gift';
  link.hidden = true;
  doc.body.append(frame, link);
  link.click();
  link.remove();
  return 'sent';
}
