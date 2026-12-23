import { Game as GameScene } from './scenes/Game';
import { MainMenu } from './scenes/MainMenu';
import { Preloader } from './scenes/Preloader';
import { Photo } from './scenes/Photo';
import { FRAME_FPS_LIMIT } from './photoConfig';
import { wantsGame, wantsFrame, VIEW_AREA } from './mode';
import { CANVAS, Game as PhaserGame, Scale } from 'phaser';

// The site shows the still photo by default. Add ?game to the URL
// to get the old interactive game back, or ?frame for the Raspberry Pi
// picture frame (see mode.js).
if (wantsFrame) {
    // Turns on the touchscreen styles in index.html.
    document.documentElement.classList.add('frame');
    // A long press shouldn't open a menu.
    window.addEventListener('contextmenu', (event) => event.preventDefault());
}

const config = {
    // The full tileset exceeds WebGL texture limits on some browsers.
    type: CANVAS,
    // In photo mode the canvas is exactly the photo, so it fills the window.
    width: wantsGame ? 1024 : VIEW_AREA.width,
    height: wantsGame ? 768 : VIEW_AREA.height,
    scale: {
        mode: Scale.FIT,
        autoCenter: Scale.CENTER_BOTH
    },

    // Keep pixel art crisp instead of blurry when scaled.
    pixelArt: true,

    // The frame plays its songs with StreamedSong instead of Phaser's player.
    ...(wantsFrame && { audio: { noAudio: true }, fps: { limit: FRAME_FPS_LIMIT } }),

    scene: wantsGame ? [Preloader, MainMenu, GameScene] : [Photo]
};

const StartGame = (parent) => new PhaserGame({ ...config, parent });

export default StartGame;
