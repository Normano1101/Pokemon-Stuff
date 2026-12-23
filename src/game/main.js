import { Game as GameScene } from './scenes/Game';
import { MainMenu } from './scenes/MainMenu';
import { Preloader } from './scenes/Preloader';
import { Photo } from './scenes/Photo';
import { PHOTO_AREA } from './photoConfig';
import { CANVAS, Game as PhaserGame, Scale } from 'phaser';

// The site shows the still photo by default. Add ?game to the URL
// to get the old interactive game back.
const wantsGame = new URLSearchParams(window.location.search).has('game');

const config = {
    // The full tileset exceeds WebGL texture limits on some browsers.
    type: CANVAS,
    // In photo mode the canvas is exactly the photo, so it fills the window.
    width: wantsGame ? 1024 : PHOTO_AREA.width,
    height: wantsGame ? 768 : PHOTO_AREA.height,
    scale: {
        mode: Scale.FIT,
        autoCenter: Scale.CENTER_BOTH
    },

    // Keep pixel art crisp instead of blurry when scaled.
    pixelArt: true,

    scene: wantsGame ? [Preloader, MainMenu, GameScene] : [Photo]
};

const StartGame = (parent) => new PhaserGame({ ...config, parent });

export default StartGame;
