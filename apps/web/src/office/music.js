import { readOfficeMuted, writeOfficeMuted } from '../desktop/storage';
import * as audio from './audio';
import { icon } from './icons';
import { $ } from './page';
/** @import { Office } from './state' */

/** The sound button and the headphones.
 * @param {Office} office */
export function createMusic(office) {
  const { state } = office;
  // The radio in Hammy's car arrives with the race.
  let radio, station;
  let volume = 10;
  function updateRadio() {
    if (!radio) return;
    const on = state.playing && !audio.muted;
    radio.setAttribute('aria-pressed', String(on));
    radio.title = on
      ? 'Pause After Hours'
      : 'Play After Hours and turn sound on';
    station.textContent = on ? 'After Hours' : 'Radio off';
  }
  function adjustVolume(step) {
    volume = Math.max(1, Math.min(10, volume + step));
    audio.setMusicLevel(volume / 10);
    $('[data-race=volume]').textContent = 'Vol ' + volume;
  }
  function connectRadio() {
    radio = $('[data-race=radio]');
    station = $('[data-race=station]');
    $('[data-race=quieter]').onclick = () => adjustVolume(-1);
    $('[data-race=louder]').onclick = () => adjustVolume(1);
    radio.onclick = () => play(true);
    updateRadio();
  }

  function setMuted(muted) {
    audio.mute(muted);
    writeOfficeMuted(muted);
    // Nothing hums until sound is allowed, so catch up with the room.
    audio.hum(muted ? null : state.cooling.running);
    updateSound();
    updateRadio();
    office.refreshLabel('music');
  }
  function updateSound() {
    const b = $('#sound');
    b.innerHTML = icon(audio.muted ? 'mute' : 'speaker');
    b.title = audio.muted ? 'Unmute sound' : 'Mute sound';
    b.setAttribute('aria-label', b.title);
  }
  function setPlaying(playing) {
    state.playing = playing;
    updateRadio();
    office.refreshLabel('music');
    office.scene.refresh('music');
  }
  function play(fromRadio = false) {
    const announce = (message) => {
      if (!fromRadio) office.answer('music', message);
    };
    // This tap already restarted the music, so it should not pause it again.
    if (audio.musicReturned()) return announce('♫ After Hours');
    // Asking for music also asks for sound, even after an earlier mute.
    // Sound that comes back can restart the music and change state.playing.
    const unmuting = audio.muted;
    const wanted = unmuting || !state.playing;
    if (unmuting) setMuted(false);
    function unavailable() {
      setPlaying(false);
      if (fromRadio) station.textContent = 'No audio';
      announce('Audio unavailable');
    }
    if (!audio.music(wanted, unavailable)) return unavailable();
    setPlaying(wanted);
    announce(
      wanted
        ? '♫ After Hours' + (unmuting ? ' · Sound on' : '')
        : 'Music paused',
    );
  }
  function stopMusic() {
    // Interrupted music shows as paused, but would return with the next tap.
    audio.music(false);
    if (!state.playing) return;
    state.playing = false;
    updateRadio();
    office.refreshLabel('music');
    if (state.reduceMotion) office.scene.refresh();
  }
  if (readOfficeMuted() === false) audio.mute(false);
  updateSound();
  $('#sound').onclick = () => {
    setMuted(!audio.muted);
    audio.chirp();
  };
  // Show music as paused while the device keeps it silent.
  audio.onMusicHeard((heard) => {
    if (state.playing !== heard) setPlaying(heard);
  });
  return { play: () => play(), stopMusic, connectRadio };
}
