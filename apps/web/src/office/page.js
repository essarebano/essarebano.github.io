/** @type {(selector: string) => any} */
export const $ = (selector) => document.querySelector(selector);
/** @type {(selector: string) => NodeListOf<HTMLElement>} */
export const every = (selector) => document.querySelectorAll(selector);
/** The button over an object in the room. */
export const control = (key) => $('[data-object=' + key + ']');
