import { Scene } from 'phaser';
import {
    PEOPLE, POKEMON, SCALE, CAPTION, FILENAME,
    LOOP, PARADE_ORDER, WALK_GAP, WALK_SPEED, RETURN_SPEED, SPIN_STOPS, SPIN_STEP_MS, SONGS, VOLUME,
    WAVE_TILES, WAVE_FPS, CENTRE_TREE, TREE_COLOURS
} from '../photoConfig';
import { wantsFrame, VIEW_AREA } from '../mode';
import { StreamedSong } from '../StreamedSong';

const TILE = 32;
// Rows of every sprite sheet: down, left, right, up (4 frames each).
const DIR_ROW = { down: 0, left: 1, right: 2, up: 3 };
// Turning clockwise on screen.
const CLOCKWISE = { up: 'right', right: 'down', down: 'left', left: 'up' };
const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };
// The 5 leaf greens of the tileset's round tree, darkest to lightest.
const LEAF_GREENS = ['#385000', '#387018', '#389030', '#80d060', '#b8f888'];

// Picture-frame display: everyone in the garden with a song bar on top
// (< ▶ || >, like the old game). Play starts the music and the walkers
// (Norman & Mariah) go round and round the centre tree; Pause stops both.
// The Pokémon never leave their spots. Everyone steps in place whenever
// they're standing still.
export class Photo extends Scene {
    constructor() {
        super('Photo');
    }

    preload() {
        this.load.tilemapTiledJSON('map', 'assets/maps/wedding.tmj');
        this.load.image('tiles', 'assets/tiles/Outside.png');
        this.load.spritesheet('waves', 'assets/tiles/WAVES.png', { frameWidth: TILE, frameHeight: TILE });

        [...PEOPLE, ...POKEMON].forEach(({ key, file, frameWidth, frameHeight }) => {
            this.load.spritesheet(key, `assets/sprites/${file}`, { frameWidth, frameHeight });
        });
        // The picture frame streams its songs instead (see playSong).
        if (!wantsFrame) {
            SONGS.forEach((file, i) => this.load.audio(`song-${i}`, `assets/songs/${file}`));
        }
    }

    create() {
        const map = this.make.tilemap({ key: 'map' });
        const tileset = map.addTilesetImage('Pokeomon', 'tiles');
        // Draw the layers in the same order as Tiled shows them (bottom of the
        // Layers panel first), so the game always looks like the editor.
        // Right now that's grass, then flowers, then trees on top.
        // The waves go straight after the bottom (ground) layer, so flowers and
        // trees still draw over them.
        if (wantsFrame) this.addFlatLayers(map, tileset);
        else map.layers.forEach((layer, i) => {
            const drawn = map.createLayer(layer.name, tileset, 0, 0);
            if (i === 0) this.addWaves(drawn);
        });

        if (CENTRE_TREE) this.addTree(CENTRE_TREE);
        // Everything needed from the huge tileset is copied by now: free its memory.
        if (wantsFrame) {
            map.destroy();
            this.textures.remove('tiles');
        }

        this.chars = {};
        [...POKEMON, ...PEOPLE].forEach((c) => {
            this.createAnims(c.key);

            const x = c.tileX * TILE + TILE / 2 + (c.offsetX || 0);
            const y = c.tileY * TILE + TILE + (c.offsetY || 0);
            const sprite = this.add.sprite(x, y, c.key, c.frame || 0)
                .setOrigin(0.5, 1)
                .setScale(c.scale || 1)
                .setDepth(10 + y);
            sprite.dir = 'down';
            // Step in place while standing, like followers do in the games.
            sprite.anims.play(`idle-${c.key}`);
            this.chars[c.key] = sprite;
        });

        const { x, y, width, height } = VIEW_AREA;
        this.cameras.main.setScroll(x, y);

        if (CAPTION) {
            this.add.text(x + width / 2, y + height - 24, CAPTION, {
                fontFamily: 'Georgia, serif',
                fontSize: '22px',
                color: '#ffffff',
                stroke: '#3a2a2a',
                strokeThickness: 4
            }).setOrigin(0.5).setDepth(5000);
        }

        // Loop geometry (in tiles), walked clockwise starting at top-left.
        const w = LOOP.right - LOOP.left;
        const h = LOOP.bottom - LOOP.top;
        this.loopLength = 2 * (w + h);
        this.spacing = WALK_GAP;
        this.distance = this.closestLoopDistance(this.chars[PARADE_ORDER[0]]);
        this.spinStops = this.spinStopDistances();
        this.spinId = 0;
        // If the pose is (nearly) at a spin stop, line the walkers up on it
        // exactly, so the first Play starts with a spin there.
        this.startsAtStop = false;
        for (const s of this.spinStops) {
            const off = s - this.groupCentre();
            if (Math.abs(off) < 0.3) {
                this.distance += off;
                this.startsAtStop = true;
            }
        }
        this.homeDistance = this.distance; // the spawn spot on the loop (for ↺)
        this.returning = null;             // { target, sign } while walking home

        this.started = false;   // first Play done (fullscreen, wake lock)
        this.joined = false;    // walkers have stepped onto the loop
        this.walking = false;
        this.paused = true;
        this.songIndex = 0;     // selected song
        this.song = null;       // the Phaser sound currently loaded

        this.createSongBar();
        this.input.keyboard?.on('keydown-S', () => this.savePhoto());
    }

    // Where on the loop the leader should start: the spot nearest their pose,
    // so stepping onto the loop is a tiny move rather than a walk.
    closestLoopDistance(sprite) {
        let best = 0;
        let bestDist = Infinity;
        for (let s = 0; s < this.loopLength; s += 0.05) {
            const p = this.pointOnLoop(s);
            const d = (p.x - sprite.x) ** 2 + (p.y - sprite.y) ** 2;
            if (d < bestDist) { bestDist = d; best = s; }
        }
        return best;
    }

    // Song bar across the top, like the old game's: title, then < ▶ || >.
    createSongBar() {
        const { width } = VIEW_AREA;
        const barX = 10;
        const barY = 8;
        const barW = width - 20;
        const barH = 44;
        const btnW = 40;
        const btnH = 32;
        const gap = 6;
        const depth = 7000;

        this.add.rectangle(barX, barY, barW, barH, 0x222222, 0.9)
            .setOrigin(0, 0)
            .setStrokeStyle(2, 0xffffff)
            .setScrollFactor(0)
            .setDepth(depth);

        const buttons = wantsFrame ? 6 :5;
        const firstBtnX = barX + barW - 10 - btnW * buttons - gap * (buttons - 1);
        this.songLabelMaxWidth = firstBtnX - (barX + 12) - 8;
        this.songLabel = this.add.text(barX + 12, barY + barH / 2, '', {
            fontFamily: 'Arial', fontSize: '17px', color: '#ffffff'
        }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(depth + 1);

        const addButton = (i, glyph, onClick, fontSize = '18px') => {
            const x = firstBtnX + i * (btnW + gap);
            const y = barY + (barH - btnH) / 2;
            const button = this.add.rectangle(x, y, btnW, btnH, 0x444444)
                .setOrigin(0, 0)
                .setScrollFactor(0)
                .setDepth(depth + 1)
                .setInteractive({ useHandCursor: true });
            this.add.text(x + btnW / 2, y + btnH / 2, glyph, {
                fontFamily: 'Arial', fontSize, color: '#ffffff'
            }).setOrigin(0.5).setScrollFactor(0).setDepth(depth + 2);

            button.on('pointerdown', onClick);
            button.on('pointerover', () => button.setFillStyle(0x666666));
            button.on('pointerout', () => button.setFillStyle(0x444444));
            // A finger doesn't hover, so go back to normal when it lifts.
            if (wantsFrame) button.on('pointerup', () => button.setFillStyle(0x444444));
        };

        addButton(0, '<', () => this.selectSong(-1));
        addButton(1, '▶', () => this.play());
        addButton(2, '||', () => this.pause());
        addButton(3, '>', () => this.selectSong(1));
        addButton(4, '↺', () => this.restart(), '26px');
        if (wantsFrame) addButton(5, '⌂', () => { this.pause(); window.location.href = '/home/'; }, '26px');
        this.updateSongLabel();
    }

    songTitle(index) {
        return SONGS[index].replace(/\.mp3$/i, '');
    }

    updateSongLabel() {
        const playing = this.song?.isPlaying && this.song.key === `song-${this.songIndex}`;
        const full = `${playing ? 'Playing' : 'Play'} ${this.songTitle(this.songIndex)}`;
        // Shorten long titles with "…" so they never run under the buttons.
        this.songLabel.setText(full);
        let shown = full;
        while (this.songLabel.width > this.songLabelMaxWidth && shown.length > 4) {
            shown = shown.slice(0, -1);
            this.songLabel.setText(`${shown.trimEnd()}…`);
        }
    }

    // < and >: choose a song. If music is playing, switch to it right away.
    selectSong(step) {
        this.songIndex = (this.songIndex + step + SONGS.length) % SONGS.length;
        if (this.song?.isPlaying) this.playSong(this.songIndex);
        this.updateSongLabel();
    }

    // ▶: start (or resume) the selected song and the walk.
    play() {
        if (!this.started) {
            this.started = true;
            if (!wantsFrame) this.goFullscreen(); // the frame already is
            this.keepScreenOn();
        }

        const sameSong = this.song && this.song.key === `song-${this.songIndex}`;
        if (sameSong && this.song.isPaused) this.song.resume();
        else if (!(sameSong && this.song.isPlaying)) this.playSong(this.songIndex);

        this.paused = false;
        this.returning = null; // Play while walking home: carry on from here
        if (!this.joined) this.gatherIntoLoop();
        else this.walking = true;
        this.updateSongLabel();
    }

    // ||: pause the song; the walkers stop where they are, face forward and
    // step in place.
    pause() {
        if (this.song?.isPlaying) this.song.pause();
        this.paused = true;
        this.walking = false;
        this.spinId++; // cancel a spin in progress
        this.returning = null;
        PARADE_ORDER.forEach((key) => this.idle(key));
        this.updateSongLabel();
    }

    // ↺: stop the music and send the walkers back to their spawn spots, the
    // short way round the loop. The next ▶ starts over like the first time.
    restart() {
        if (this.song) this.song.stop();
        this.paused = true;
        this.walking = false;
        this.spinId++; // cancel a spin in progress
        PARADE_ORDER.forEach((key) => this.tweens.killTweensOf(this.chars[key]));
        this.updateSongLabel();

        if (!this.joined) {
            // Never left the spawn spots: just make sure they're standing there.
            PARADE_ORDER.forEach((key) => this.idle(key));
            return;
        }
        const L = this.loopLength;
        const forward = (((this.homeDistance - this.distance) % L) + L) % L;
        this.returning = forward <= L / 2
            ? { target: this.distance + forward, sign: 1 }
            : { target: this.distance - (L - forward), sign: -1 };
    }

    // Arrived home: stand on the spawn spots, ready for a fresh start.
    finishReturn() {
        this.returning = null;
        this.distance = this.homeDistance;
        this.placeWalkers();
        this.joined = false; // next ▶ steps in (and spins) like the first time
        PARADE_ORDER.forEach((key) => this.idle(key));
    }

    // Cover every water tile with an animated copy of itself that has moving
    // wave lines on it (see WAVE_TILES in photoConfig.js).
    addWaves(layer, onlyInView = false) {
        WAVE_TILES.forEach((tileId, row) => {
            this.anims.create({
                key: `waves-${tileId}`,
                frames: this.anims.generateFrameNumbers('waves', { start: row * 8, end: row * 8 + 7 }),
                frameRate: WAVE_FPS,
                repeat: -1
            });
        });
        layer.forEachTile((tile) => {
            // Tiled numbers tiles from 1, Phaser's tile.index matches that.
            if (!WAVE_TILES.includes(tile.index)) return;
            if (onlyInView && !this.inView(tile)) return;
            this.add.sprite(tile.pixelX, tile.pixelY, 'waves')
                .setOrigin(0, 0)
                .play(`waves-${tile.index}`);
        });
    }

    // Picture frame only: the same map, but each layer's still tiles are joined
    // into one picture up front. Drawing two pictures and the few visible waves
    // is far less work for the Pi than hundreds of tiles every frame.
    addFlatLayers(map, tileset) {
        const { x, y, width, height } = VIEW_AREA;
        const flatten = (key, layers) => {
            const canvas = this.textures.createCanvas(key, width, height);
            layers.forEach((layer) => layer.data.flat().forEach((tile) => {
                const from = tileset.getTileTextureCoordinates(tile.index);
                if (!from || !this.inView(tile)) return;
                const ctx = canvas.context;
                ctx.save();
                ctx.translate(tile.pixelX - x + TILE / 2, tile.pixelY - y + TILE / 2);
                ctx.rotate(tile.rotation);
                ctx.scale(tile.flipX ? -1 : 1, tile.flipY ? -1 : 1);
                ctx.drawImage(tileset.image.getSourceImage(), from.x, from.y, TILE, TILE,
                    -TILE / 2, -TILE / 2, TILE, TILE);
                ctx.restore();
            }));
            canvas.refresh();
            this.add.image(x, y, key).setOrigin(0, 0);
        };

        // Same order as the normal display: ground, waves, everything else.
        const [ground, ...rest] = map.layers;
        flatten('flat-ground', [ground]);
        this.addWaves({ forEachTile: (fn) => ground.data.flat().forEach(fn) }, true);
        flatten('flat-rest', rest);
    }

    // Is any part of this map tile on screen?
    inView({ pixelX, pixelY }) {
        const { x, y, width, height } = VIEW_AREA;
        return pixelX + TILE > x && pixelX < x + width && pixelY + TILE > y && pixelY < y + height;
    }

    // Build the centre tree out of tileset tiles. It's one picture (not map tiles)
    // so it can sit half a tile off the grid and be depth-sorted like a sprite.
    // The tiles are copied onto their own canvas so neighbouring tiles in the
    // tileset can't bleed in at the edges when the screen is scaled.
    addTree({ tiles, x, feetY, leaves, leafRows }) {
        const width = tiles[0].length * TILE;
        const height = tiles.length * TILE;
        const canvas = this.textures.createCanvas('centre-tree', width, height);
        const source = this.textures.get('tiles').getSourceImage();
        tiles.forEach((row, ty) => row.forEach((id, tx) => {
            if (!id) return;
            const sx = ((id - 1) % 8) * TILE;
            const sy = Math.floor((id - 1) / 8) * TILE;
            canvas.context.drawImage(source, sx, sy, TILE, TILE, tx * TILE, ty * TILE, TILE, TILE);
        }));
        if (leaves) this.recolourLeaves(canvas.context, width, leafRows * TILE, TREE_COLOURS[leaves] || leaves);
        canvas.refresh();
        // Just behind anyone whose feet are level with the trunk.
        this.add.image(x, feetY, 'centre-tree').setOrigin(0.5, 1).setDepth(10 + feetY - 1);
    }

    // Swap each leaf green for the matching shade of the new colour, in the top
    // part of the tree only (so the shadow on the ground stays green).
    recolourLeaves(ctx, width, height, colours) {
        const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
        const from = LEAF_GREENS.map((h) => hex(h).join());
        const to = colours.map(hex);
        const img = ctx.getImageData(0, 0, width, height);
        const px = img.data;
        for (let i = 0; i < px.length; i += 4) {
            const shade = from.indexOf(`${px[i]},${px[i + 1]},${px[i + 2]}`);
            if (px[i + 3] && shade >= 0) [px[i], px[i + 1], px[i + 2]] = to[shade];
        }
        ctx.putImageData(img, 0, 0);
    }

    createAnims(key) {
        Object.entries(DIR_ROW).forEach(([dir, row]) => {
            this.anims.create({
                key: `walk-${key}-${dir}`,
                frames: this.anims.generateFrameNumbers(key, { start: row * 4, end: row * 4 + 3 }),
                frameRate: 7,
                repeat: -1
            });
        });
        // Standing still: step in place facing the camera.
        this.anims.create({
            key: `idle-${key}`,
            frames: this.anims.generateFrameNumbers(key, { start: 0, end: 3 }),
            frameRate: 4,
            repeat: -1
        });
    }

    // Stand facing the camera, stepping in place.
    idle(key) {
        const sprite = this.chars[key];
        sprite.dir = 'down';
        sprite.anims.play(`idle-${key}`, true);
    }

    playSong(index) {
        if (this.song) {
            this.song.removeAllListeners();
            this.song.stop();
            this.song.destroy();
        }
        this.songIndex = index;
        this.song = wantsFrame
            ? new StreamedSong(`song-${index}`, `assets/songs/${encodeURIComponent(SONGS[index])}`, VOLUME)
            : this.sound.add(`song-${index}`, { volume: VOLUME });
        // When a song ends, move on to the next one.
        this.song.once('complete', () => {
            this.playSong((this.songIndex + 1) % SONGS.length);
            this.updateSongLabel();
        });
        this.song.play();
    }

    goFullscreen() {
        try {
            if (!this.scale.isFullscreen) this.scale.startFullscreen();
        } catch (e) {
            // Not supported (e.g. iPhone Safari) — that's fine.
        }
    }

    // Stop the tablet/phone screen from going to sleep while it's on display.
    keepScreenOn() {
        if (!('wakeLock' in navigator)) return;
        const request = () => navigator.wakeLock.request('screen').catch(() => {});
        request();
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') request();
        });
    }

    // Position (in pixels, feet) for a distance travelled along the loop.
    pointOnLoop(s) {
        const w = LOOP.right - LOOP.left;
        const h = LOOP.bottom - LOOP.top;
        s = ((s % this.loopLength) + this.loopLength) % this.loopLength;
        let tx, ty, dir;
        if (s < w) {
            tx = LOOP.left + s; ty = LOOP.top; dir = 'right';
        } else if (s < w + h) {
            tx = LOOP.right; ty = LOOP.top + (s - w); dir = 'down';
        } else if (s < 2 * w + h) {
            tx = LOOP.right - (s - w - h); ty = LOOP.bottom; dir = 'left';
        } else {
            tx = LOOP.left; ty = LOOP.bottom - (s - 2 * w - h); dir = 'up';
        }
        return { x: tx * TILE + TILE / 2, y: ty * TILE + TILE, dir };
    }

    face(sprite, key, dir, moving) {
        sprite.dir = dir;
        if (moving) {
            sprite.anims.play(`walk-${key}-${dir}`, true);
        } else {
            sprite.anims.stop();
            sprite.setFrame(DIR_ROW[dir] * 4);
        }
    }

    // The walkers step from their pose onto the loop, then start walking.
    gatherIntoLoop() {
        this.joined = true;
        const duration = 600;
        PARADE_ORDER.forEach((key, i) => {
            const sprite = this.chars[key];
            const target = this.pointOnLoop(this.distance - i * this.spacing);
            const dx = target.x - sprite.x;
            const dy = target.y - sprite.y;
            // A tiny nudge onto the path: just face the way the loop goes.
            const dir = Math.hypot(dx, dy) < TILE / 2 ? target.dir
                : Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
            this.face(sprite, key, dir, true);
            this.tweens.add({
                targets: sprite,
                x: target.x,
                y: target.y,
                duration,
                ease: 'Sine.easeInOut',
                onUpdate: () => sprite.setDepth(10 + sprite.y)
            });
        });
        this.time.delayedCall(duration + 50, () => {
            if (this.paused) {
                PARADE_ORDER.forEach((key) => this.idle(key));
            } else if (this.startsAtStop) {
                this.spinAll(); // starting at a stop: spin there first
            } else {
                this.walking = true;
            }
        });
    }

    // Loop distances of the middle of each side listed in SPIN_STOPS.
    spinStopDistances() {
        const w = LOOP.right - LOOP.left;
        const h = LOOP.bottom - LOOP.top;
        const middles = { top: w / 2, right: w + h / 2, bottom: w + h + w / 2, left: 2 * w + h + h / 2 };
        return SPIN_STOPS.map((side) => middles[side]).filter((s) => s !== undefined);
    }

    // Centre of the group of walkers, measured along the loop.
    groupCentre() {
        return this.distance - ((PARADE_ORDER.length - 1) * this.spacing) / 2;
    }

    // One full turn on the spot: each walker faces the way they were walking,
    // then turns clockwise through the other three directions, then walks on.
    async spinAll() {
        this.walking = false;
        const spinId = ++this.spinId;
        const wait = (ms) => new Promise((resolve) => this.time.delayedCall(ms, resolve));
        const start = PARADE_ORDER.map((key) => this.chars[key].dir);
        for (let step = 0; step < 4; step++) {
            if (spinId !== this.spinId) return; // paused (or restarted) mid-spin
            PARADE_ORDER.forEach((key, i) => {
                let dir = start[i];
                for (let k = 0; k < step; k++) dir = CLOCKWISE[dir];
                this.face(this.chars[key], key, dir, false);
            });
            await wait(SPIN_STEP_MS);
        }
        if (spinId === this.spinId && !this.paused) this.walking = true;
    }

    // backwards: walking the loop anticlockwise, so face the other way.
    placeWalkers(backwards = false) {
        PARADE_ORDER.forEach((key, i) => {
            const sprite = this.chars[key];
            const p = this.pointOnLoop(this.distance - i * this.spacing);
            const dir = backwards ? OPPOSITE[p.dir] : p.dir;
            sprite.setPosition(p.x, p.y).setDepth(10 + p.y);
            if (sprite.dir !== dir || !sprite.anims.isPlaying) this.face(sprite, key, dir, true);
        });
    }

    update(_time, delta) {
        if (this.returning) {
            const { target, sign } = this.returning;
            const step = (RETURN_SPEED * delta) / 1000;
            if (Math.abs(target - this.distance) <= step) this.finishReturn();
            else {
                this.distance += sign * step;
                this.placeWalkers(sign < 0);
            }
            return;
        }
        if (!this.walking) return;

        const before = this.groupCentre();
        this.distance += (WALK_SPEED * delta) / 1000;
        const after = this.groupCentre();

        // Did the pair just reach the middle of a side? Stop exactly there.
        const L = this.loopLength;
        const reached = this.spinStops.find((s) => Math.floor((after - s) / L) > Math.floor((before - s) / L));
        if (reached !== undefined) {
            this.distance -= (((after - reached) % L) + L) % L;
        }

        this.placeWalkers();
        if (reached !== undefined) this.spinAll();
    }

    savePhoto() {
        const { width, height } = VIEW_AREA;
        this.game.renderer.snapshotArea(0, 0, width, height, (image) => {
            // Upscale with nearest-neighbor so the pixel art stays sharp.
            const canvas = document.createElement('canvas');
            canvas.width = width * SCALE;
            canvas.height = height * SCALE;
            const ctx = canvas.getContext('2d');
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

            const link = document.createElement('a');
            link.download = FILENAME;
            link.href = canvas.toDataURL('image/png');
            link.click();
        });
    }
}
