import { readOfficeView, takeRaceArrival } from '../desktop/storage';
import { timeOfDay } from '../daytime';
import { createArcade } from './arcade';
import { $ } from './page';

// The office hands over its time of day once. History keeps it for a reload,
// and with it the fact that the office is one step back.
const arrival = takeRaceArrival();
if (arrival) history.replaceState({ race: arrival.period }, '');
const period = history.state?.race;

createArcade($('#race'), {
  time: period ?? timeOfDay(new Date()),
  camera: readOfficeView() === '2d' ? 'overhead' : 'chase',
  music: arrival?.music ?? false,
});

// Going back finds the office as the visitor left it. From a link, or for a
// second tab, the plain link opens it.
let leaving = false;
window.addEventListener('pageshow', () => (leaving = false));
$('[data-race=close]').onclick = (event) => {
  if (!period) return;
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  // A second press before the office shows would go back past it.
  if (!leaving) history.back();
  leaving = true;
};
