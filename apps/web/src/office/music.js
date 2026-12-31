import { readOfficeMuted, writeOfficeMuted } from '../desktop/storage';
import * as audio from './audio';
import { icon } from './icons';
import { $ } from './page';
/** @import { Office } from './state' */

/** The sound button and the headphones.
 * @param {Office} office */
export function createMusic(office) {
  const { state } = office;
  function setMuted(muted) {
    audio.mute(muted);
    writeOfficeMuted(muted);
    // Nothing hums until sound is allowed, so catch up with the room.
    audio.hum(muted ? null : state.cooling.running);
    updateSound();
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
    office.refreshLabel('music');
    office.scene.refresh('music');
  }
  function play() {
    // This tap already restarted the music, so it should not pause it again.
    if (audio.musicReturned()) return office.answer('music', '♫ After Hours');
    // Asking for music also asks for sound, even after an earlier mute.
    // Sound that comes back can restart the music and change state.playing.
    const unmuting = audio.muted;
    const wanted = unmuting || !state.playing;
    if (unmuting) setMuted(false);
    function unavailable() {
      setPlaying(false);
      office.answer('music', 'Audio unavailable');
    }
    if (!audio.music(wanted, unavailable)) return unavailable();
    setPlaying(wanted);
    office.answer(
      'music',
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
  return { play, stopMusic };
}
