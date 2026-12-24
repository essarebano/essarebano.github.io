const sizeOf = (element) => ({
  width: element.offsetWidth,
  height: element.offsetHeight,
});

/** The label of a hovered or focused object, and the message it answers with. */
export function createMessages(tip, toast, placement) {
  let labelled, labelSize, answered, messageSize, timer;

  function hideLabel() {
    tip.hidden = true;
    labelled = undefined;
  }
  function label(key, text) {
    tip.hidden = false;
    tip.textContent = text;
    labelled = key;
    labelSize = sizeOf(tip);
    place();
  }
  function clear() {
    clearTimeout(timer);
    toast.textContent = '';
    answered = undefined;
  }
  /** Without an object, the message appears near the top of the screen. */
  function say(text, key) {
    clear();
    toast.textContent = text;
    toast.classList.toggle('beside', Boolean(key));
    toast.removeAttribute('style');
    answered = key;
    messageSize = sizeOf(toast);
    place();
    timer = setTimeout(clear, 3000);
  }
  function place() {
    const avoid = labelled ? [placement.put(tip, labelled, labelSize)] : [];
    if (answered) placement.put(toast, answered, messageSize, avoid);
  }
  return {
    label,
    hideLabel,
    say,
    clear,
    place,
    labels: (key) => labelled === key,
    answers: (key) => Boolean(key) && answered === key,
  };
}
