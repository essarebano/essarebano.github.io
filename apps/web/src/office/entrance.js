import {
  leaveArrival,
  leaveForRace,
  markBooted,
  readOfficeGuest,
  takeRaceArrival,
  writeOfficeGuest,
} from '../desktop/storage';
import morning from '../desktop/still/morning.png?no-inline';
import day from '../desktop/still/day.png?no-inline';
import sunset from '../desktop/still/sunset.png?no-inline';
import night from '../desktop/still/night.png?no-inline';
import { setDissolve } from '../dissolve';
import * as audio from './audio';
import { $, control } from './page';
/** @import { Office } from './state' */

/** The ways out of the room and back: through the monitor to login and the
 * desktop, and through the TV to the race.
 * @param {Office} office */
export function createEntrance(office) {
  const { state, messages, guide, placement } = office;
  let animation, bootTimer;
  // What led to the race, and gets the focus back
  let player = 'ps4';
  /** @param {'computer' | 'tv'} screen */
  function zoom(inward, screen, done) {
    const start = performance.now();
    function tick(t) {
      const p = state.reduceMotion
        ? 1
        : Math.min(1, Math.max(0, (t - start) / (inward ? 900 : 660)));
      const eased = p * p * (3 - 2 * p);
      const amount = inward ? eased : 1 - eased;
      office.scene.move(amount, screen);
      // Ease the active screen to black before the next one takes over.
      $('#scene').style.setProperty(
        '--blackout',
        Math.max(0, (amount - 0.82) / 0.18),
      );
      if (p < 1) animation = requestAnimationFrame(tick);
      else done();
    }
    animation = requestAnimationFrame(tick);
  }
  function login() {
    if (office.phase !== 'boot') return;
    history.pushState({ office: 'login' }, '');
    showLogin();
  }
  function showLogin() {
    leaveRoom();
    fetchDesktop();
    office.phase = 'login';
    $('#boot').hidden = true;
    $('#skip').hidden = true;
    $('#room').hidden = true;
    $('#scene').hidden = true;
    $('#login').hidden = false;
    focusNext('#loginButton');
  }
  // Fetch what comes next during the zoom. The build lists the files of each
  // page in an inert template, which is empty after the first call.
  function fetchPage(name) {
    const files = $('#' + name + '-files');
    if (files) document.head.append(files.content);
  }
  function fetchDesktop() {
    new Image().src = { morning, day, sunset, night }[state.time];
    fetchPage('desktop');
  }
  // Stop everything the room is doing before another screen takes over.
  function leaveRoom() {
    cancelAnimationFrame(animation);
    clearTimeout(bootTimer);
    office.computer.stopIdle();
    office.computer.forgetTap();
    office.game.forgetTap();
    office.closePanels();
    audio.hum(null);
    office.setMenu(false);
    if (state.sleeping) office.computer.rouse();
    messages.hideLabel();
    office.controls.hover();
    office.markers?.dismiss();
    $('#room').inert = true;
    $('#room').classList.add('zoom');
    office.music.stopMusic();
  }
  function enter() {
    if (office.phase !== 'room') return;
    office.pointer.cancel();
    guide.close();
    if (readOfficeGuest()) {
      // The browser may restore this page later, so leave the room usable.
      office.music.stopMusic();
      location.assign(desktopAddress());
      return;
    }
    office.phase = 'boot';
    leaveRoom();
    fetchDesktop();
    // Unlock audio on the user gesture, then sound the chord when the display powers up.
    audio.startAudio();
    if (state.reduceMotion) {
      audio.boot();
      return login();
    }
    $('#skip').hidden = false;
    focusNext('#skip');
    zoom(true, 'computer', () => {
      $('#boot').hidden = false;
      audio.boot();
      bootTimer = setTimeout(login, 400);
    });
  }
  /** @param {'ps4' | 'gamepad' | 'tv'} key */
  function play(key) {
    if (office.phase !== 'room') return;
    player = key;
    office.pointer.cancel();
    guide.close();
    office.phase = 'race';
    const music = state.playing && !audio.muted;
    leaveRoom();
    fetchPage('race');
    function go() {
      leaveForRace(state.time, music);
      location.assign('./race.html');
      // Nobody should wait in the dark. The race still opens when it arrives.
      bootTimer = setTimeout(() => {
        if (office.phase === 'race') showOffice('Still loading');
      }, 4000);
    }
    if (state.reduceMotion) return go();
    audio.chirp(330, 660);
    zoom(true, 'tv', go);
  }
  // The desktop has its own short boot for direct visits. Skip it after the office.
  function desktopAddress() {
    leaveArrival(state.time);
    setDissolve(!state.reduceMotion);
    return './desktop.html' + (markBooted() ? '' : '#office');
  }
  /** Back to the room, from the screen that the visitor left through
   * @param {string} [news] what the PS4 says about it */
  function showOffice(news) {
    cancelAnimationFrame(animation);
    clearTimeout(bootTimer);
    const screen = office.phase === 'race' ? 'tv' : 'computer';
    office.phase = 'leaving';
    $('#room').hidden = false;
    $('#scene').hidden = false;
    $('#login').hidden = true;
    function ready() {
      office.scene.move(0);
      $('#scene').style.removeProperty('--blackout');
      placement.measure();
      office.controls.place();
      $('#room').classList.remove('zoom');
      $('#room').inert = false;
      office.phase = 'room';
      office.restoreRoom();
      audio.hum(state.cooling.running);
      office.computer.resetIdle();
      // An object shows its label with the focus, which a tap did not ask for.
      if (screen === 'computer') focusNext('#enter');
      else if (!office.byPointer) control(player).focus();
      if (news) office.answer('ps4', news);
    }
    if (state.reduceMotion) ready();
    else zoom(false, screen, ready);
  }
  // Login owns one history entry. Every way back pops it, so none pile up.
  function back() {
    // The race has a page of its own, and this one is still here.
    if (office.phase === 'race') {
      window.stop();
      takeRaceArrival();
      return showOffice();
    }
    if (office.phase !== 'login') return;
    office.phase = 'leaving';
    history.back();
  }
  function followHistory() {
    if (history.state?.office === 'login') {
      if (office.phase !== 'login') showLogin();
    } else if (office.phase === 'login' || office.phase === 'leaving')
      showOffice();
  }
  // Show the ring on the next screen only to visitors who arrived by keyboard.
  function focusNext(selector) {
    $(selector).focus(office.byPointer ? { focusVisible: false } : undefined);
  }
  $('#skip').onclick = login;
  // The page has a link to the desktop here, which works before this script.
  const start = $('#enter');
  start.setAttribute('role', 'button');
  start.onclick = (event) => {
    event.preventDefault();
    enter();
  };
  start.onkeydown = (event) => {
    if (event.key !== ' ') return;
    event.preventDefault();
    if (!event.repeat) start.click();
  };
  $('#loginButton').onclick = (event) => {
    writeOfficeGuest();
    const link = event.currentTarget;
    link.href = desktopAddress();
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
      return;
    // The desktop takes login's place in history, so Back returns to the office.
    event.preventDefault();
    location.replace(link.href);
  };
  $('.back').onclick = back;
  window.addEventListener('popstate', followHistory);
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    if (office.phase === 'race') showOffice();
    else followHistory();
  });
  return { enter, play, login, back, followHistory };
}
