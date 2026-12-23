import { PHOTO_AREA, FRAME_AREA } from './photoConfig';

// Which version of the page to show, chosen by the end of the web address:
//   (nothing)  the normal display
//   ?frame     the same display, tuned for the Raspberry Pi picture frame
//   ?game      the old interactive game
const params = new URLSearchParams(window.location.search);

export const wantsGame = params.has('game');
export const wantsFrame = !wantsGame && params.has('frame');

// The part of the map that fills the screen.
export const VIEW_AREA = wantsFrame ? FRAME_AREA : PHOTO_AREA;
