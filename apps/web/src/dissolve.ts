/**
 * The office dissolves into the desktop, which opens on the same picture. Only
 * that one step takes part: where the next page does not, or still loads, the
 * browser reports an error. The desktop allows it on arrival in desktop.css.
 */
const sheet = new CSSStyleSheet();
let added = false;

export function setDissolve(on: boolean) {
  sheet.replaceSync(
    `@view-transition { navigation: ${on ? 'auto' : 'none'}; }`,
  );
  if (added) return;
  added = true;
  document.adoptedStyleSheets.push(sheet);
}
