// Three short tips for a first visit. Each one waits until the visitor has done
// it, in any order. Nothing is blocked, and closing them is one press.
const words = {
  touch: ({ finger }) =>
    (finger ? 'Tap' : 'Click') + ' to pet me, or drag me to an object.',
  look: ({ finger, still }) =>
    still
      ? 'Turn the room with the round arrows. There’s more behind you.'
      : (finger ? 'Drag' : 'Drag, or press ← and →,') +
        ' to look around. There’s more behind you.',
  start: () => 'Essa’s work is on the computer. Start it when you’re ready.',
};
export const steps = Object.keys(words);

export const tipText = (step, input = {}) => words[step](input);

/** The first tip that is still open, or nothing once all are done. */
export const nextStep = (done) => steps.find((step) => !done.has(step));

export function createGuide(root, input, { changed, closed }) {
  const text = root.querySelector('p');
  const count = root.querySelector('small');
  let done = new Set();
  let step;
  function show(focus) {
    step = nextStep(done);
    root.hidden = !step;
    if (step) {
      text.textContent = tipText(step, input());
      count.textContent = `${steps.indexOf(step) + 1} of ${steps.length}`;
    }
    changed();
    if (focus) root.querySelector('button').focus();
  }
  function close() {
    if (!step) return;
    const focused = root.contains(document.activeElement);
    step = undefined;
    root.hidden = true;
    changed();
    closed(focused);
  }
  root.querySelector('button').onclick = close;
  return {
    open(focus) {
      done = new Set();
      show(focus);
    },
    /** Another input or motion setting can change the words. */
    refresh() {
      if (step) text.textContent = tipText(step, input());
    },
    did(action) {
      if (!step || done.has(action)) return;
      done.add(action);
      if (nextStep(done)) show();
      else close();
    },
    close,
  };
}
