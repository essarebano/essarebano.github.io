import { useEffect, useMemo, useRef } from 'react';
import { isDarkPeriod } from '../daytime';
import page from '../../index.html?raw';
import racePage from '../../race.html?raw';
import portraitUrl from '../office/hamster/portrait.png';
import roomStyles from '../office/style.css?inline';
import raceStyles from '../office/race.css?inline';
import {
  cardSize,
  collection,
  drawCard,
  drawIgnition,
  icon,
  tipText,
  type Time,
} from './pieces';
import { useStill } from './Stage';
import './workshop.css';

export const screens = [
  'buttons',
  'tips',
  'settings',
  'cabinet',
  'race',
  'startup',
  'login',
] as const;
export type Screen = (typeof screens)[number];
const about: Record<Screen, string> = {
  buttons: 'The buttons and the hint around the office',
  tips: 'Hammy’s first tip, above the buttons',
  settings: 'Room settings, open',
  cabinet: 'The hobby cabinet, open at its first card',
  race: 'The racing game, before it starts',
  startup: 'A steaming sweet potato over a loading bar',
  login: 'The login screen, with Hammy’s portrait for the guest',
};

// The office and the race each style a whole page. Here they stay inside one box, so the box
// takes the place of the document, the body and the window.
const boxed = (styles: string) =>
  styles
    .replace(/:root\b/g, ':host')
    .replace(/(^|[\s,}(])body(?=[\s,.:[{])/g, '$1.page')
    .replace(/(\d)(?:d|s|l)?v([wh])\b/g, '$1cq$2')
    .replace(
      /@media ([^{]*\((?:min|max)-(?:width|height)[^{]*)\{/g,
      // A list of queries becomes one, with each part in parentheses.
      (_, query: string) => {
        const parts = query.split(',').map((part) => part.trim());
        const either = parts.map((part) => `(${part})`).join(' or ');
        return `@container ${parts.length > 1 ? either : parts[0]} {`;
      },
    );

const styles = { office: boxed(roomStyles), race: boxed(raceStyles) };

/** The part of a page that a screen shows, without its scripts */
function markup(screen: Screen, time: Time) {
  const race = screen === 'race';
  const parsed = new DOMParser().parseFromString(
    race ? racePage : page,
    'text/html',
  );
  const find = <Kind extends HTMLElement = HTMLElement>(selector: string) =>
    parsed.querySelector<Kind>(selector)!;
  for (const spot of parsed.querySelectorAll<HTMLElement>('[data-icon]'))
    spot.innerHTML = icon(spot.dataset.icon!);
  if (race) {
    find('[data-race="ticker"]').textContent =
      '← → Steer · ↑ ↓ Shift · Home centers';
    find('noscript').remove();
    return find('#race').outerHTML;
  }
  for (const portrait of ['.avatar', '#guide img'])
    find<HTMLImageElement>(portrait).src = portraitUrl;
  const id = { startup: 'boot', login: 'login' }[screen as string] ?? 'room';
  const shown = find('#' + id);
  shown.hidden = false;
  shown.removeAttribute('data-loading');
  find('#login').dataset.theme = isDarkPeriod(time) ? 'dark' : 'light';
  find('#date').textContent = 'Tuesday, December 15';
  find('time').textContent = '10:09';
  if (id === 'room') {
    for (const empty of ['#scene', '#hotspots']) find(empty).remove();
    if (screen === 'tips') {
      const tip = find('#guide');
      tip.hidden = false;
      tip.querySelector('p')!.textContent = tipText('touch');
      tip.querySelector('small')!.textContent = '1 of 3';
    }
    if (screen === 'settings') find('#lighting').hidden = false;
    if (screen === 'cabinet') {
      for (const around of ['header', 'footer'])
        shown.querySelector(around)!.remove();
      find('#collection').hidden = false;
    }
    const [first] = collection;
    const shelves = [...new Set(collection.map(({ shelf }) => shelf))];
    find('#collection .tabs').innerHTML = shelves
      .map((_, i) => `<button aria-pressed="${i === 0}"></button>`)
      .join('');
    find('#collection .tabs')
      .querySelectorAll('button')
      .forEach((button, i) => (button.textContent = shelves[i]));
    find('[data-collection="count"]').textContent = '1 of 3';
    find('#collection strong').textContent = first.title;
    find('#collection [role="status"] p').textContent = first.text;
  }
  return shown.outerHTML;
}

/** One of the screens around the room, or the race, from the page itself */
export function OfficeScreen({ screen, time }: { screen: Screen; time: Time }) {
  const still = useStill();
  const place = useRef<HTMLDivElement>(null);
  const html = useMemo(() => markup(screen, time), [screen, time]);
  useEffect(() => {
    const box = place.current!;
    const root = box.shadowRoot ?? box.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>${styles[screen === 'race' ? 'race' : 'office']}
      .page { position: absolute; inset: 0; contain: layout paint; }</style>
      <div class="page${still ? ' reduce-motion' : ''}" inert
        data-time="${time}">${html}</div>`;
    if (screen === 'race') drawIgnition(root, time);
    const card = root.querySelector<HTMLCanvasElement>('#collection canvas');
    if (card) {
      Object.assign(card, cardSize);
      drawCard(0, card.getContext('2d')!);
    }
  }, [html, time, still]);
  return (
    <div className="shop-screen">
      <div ref={place} role="img" aria-label={about[screen]} />
    </div>
  );
}
