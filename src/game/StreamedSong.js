import { Events } from 'phaser';

// A song played straight from its file, a little at a time. Used by the picture
// frame only. Phaser normally unpacks whole songs into memory, which takes about
// 160 MB for our three: too much for a 1 GB Raspberry Pi. (Phaser's own streaming
// player ignores the first tap on touchscreens, so we don't use that either.)
//
// It has the same methods and 'complete' event as a Phaser sound, so Photo.js can
// treat both the same way.
export class StreamedSong extends Events.EventEmitter {
    constructor(key, url, volume) {
        super();
        this.key = key;
        this.isPlaying = false;
        this.isPaused = false;

        this.audio = new Audio(url);
        this.audio.volume = volume;
        this.audio.addEventListener('ended', () => this.finish());
        this.audio.addEventListener('error', () => {
            // A missing or broken file: wait a moment, then move on to the next song.
            console.warn(`Could not play ${url}`);
            this.skipTimer = setTimeout(() => this.finish(), 2000);
        });
    }

    play() {
        this.isPlaying = true;
        this.isPaused = false;
        this.audio.play().catch((error) => {
            // Some browsers only allow sound once the finger lifts off the screen.
            if (error.name !== 'NotAllowedError') return;
            window.addEventListener('pointerup', () => {
                if (this.isPlaying) this.audio.play().catch(() => {});
            }, { once: true });
        });
    }

    resume() {
        this.play();
    }

    pause() {
        this.isPlaying = false;
        this.isPaused = true;
        this.audio.pause();
    }

    stop() {
        this.isPlaying = false;
        this.isPaused = false;
        clearTimeout(this.skipTimer);
        this.audio.pause();
    }

    // The song reached its end.
    finish() {
        if (!this.isPlaying) return;
        this.isPlaying = false;
        this.emit('complete');
    }

    // Let go of the file so the browser can free its memory.
    destroy() {
        this.stop();
        this.removeAllListeners();
        this.audio = new Audio();
    }
}
