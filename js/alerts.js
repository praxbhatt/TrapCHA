// The two things a page can really do to feel like a message has come in.
// Neither needs a permission, and nothing leaves the page.

/** Phones that can, buzz for a moment. Others do nothing. */
export function buzz(pattern = [120, 60, 120]) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // A browser that refuses is no problem: the message is on the screen too.
  }
}

const title = document.title;

/** The browser tab shows "(1) New message" while there is one. */
export function unread(count) {
  document.title = count > 0 ? `(${count}) New message` : title;
}
