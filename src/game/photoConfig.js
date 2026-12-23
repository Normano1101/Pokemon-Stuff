// ─────────────────────────────────────────────────────────────
//  PICTURE-FRAME DISPLAY SETTINGS
//  The site shows everyone in the garden with a song bar on top.
//  Press Play and the music starts and Norman & Mariah walk around
//  the centre tree. The Pokémon stay put, stepping in place.
//  (Press S to download a high-res still PNG. Add ?game to the URL
//  for the old interactive game.)
// ─────────────────────────────────────────────────────────────

// Sprite sheets in public/assets/sprites. Pokemon Essentials sheets are
// 4 columns x 4 rows (rows = down, left, right, up), so frame 0 = facing
// the camera. Change frameWidth/frameHeight if your own sprites differ.
//   tileX / tileY  : which map tile the character stands on (feet = bottom of tile)
//   offsetX/offsetY: fine-tune in pixels
//   scale          : 1 = native pixel size (keeps pixel art crisp)
export const PEOPLE = [
    // Norman
    { key: 'norman', file: 'NORMAN.png', frameWidth: 34, frameHeight: 44, frame: 0, tileX: 15, tileY: 16, offsetX: -4, offsetY: 0, scale: 1 },
    // Mariah
    { key: 'mariah', file: 'MARIAH.png', frameWidth: 33, frameHeight: 43, frame: 0, tileX: 16, tileY: 16, offsetX: 4,  offsetY: 0, scale: 1 }
];

// 3 on Norman's side (left), 3 on Mariah's side (right), in a U-shape
// hugging the bottom of the centre tree, inside the walking loop.
// They never walk, but they step in place.
// GENGAR.png is also in the sprites folder if you want to swap one in.
export const POKEMON = [
    // Norman's side
    { key: 'p-gallade',    file: 'GALLADE.png',    frameWidth: 64, frameHeight: 64, frame: 0, tileX: 14, tileY: 14, offsetX: 0, offsetY: 0, scale: 1 },
    { key: 'p-lucario',    file: 'LUCARIO.png',    frameWidth: 64, frameHeight: 64, frame: 0, tileX: 14, tileY: 15, offsetX: 0, offsetY: 0, scale: 1 },
    { key: 'p-dragonite',  file: 'DRAGONITE.png',  frameWidth: 64, frameHeight: 64, frame: 0, tileX: 15, tileY: 15, offsetX: 0, offsetY: 0, scale: 1 },
    // Mariah's side
    { key: 'p-mimikyu',    file: 'MIMIKYU.png',    frameWidth: 64, frameHeight: 64, frame: 0, tileX: 16, tileY: 15, offsetX: 0, offsetY: 0, scale: 1 },
    { key: 'p-umbreon',    file: 'UMBREON.png',    frameWidth: 64, frameHeight: 64, frame: 0, tileX: 17, tileY: 15, offsetX: 0, offsetY: 0, scale: 1 },
    { key: 'p-gothitelle', file: 'GOTHITELLE.png', frameWidth: 64, frameHeight: 64, frame: 0, tileX: 17, tileY: 14, offsetX: 0, offsetY: 0, scale: 1 }
];

// The walking loop (in tiles): the outer edge of the garden's open middle,
// going around the Pokémon and the centre tree. These walk it clockwise, leader first. Keys must
// match the ones above. (Adding a Pokémon key here makes it walk too.)
export const LOOP = { left: 12, top: 11, right: 19, bottom: 16 };
export const PARADE_ORDER = ['norman', 'mariah'];
export const WALK_GAP = 1.25;        // tiles between walkers
export const WALK_SPEED = 2;         // tiles per second
export const RETURN_SPEED = 4;       // tiles per second when ↺ sends them back to their spawn spots
// Where the walkers stop for a spin: the middle of these sides of the loop.
// They turn clockwise on the spot, starting with the way they were walking
// (e.g. on the top: right, down, left, up), then walk on. [] = never spin.
export const SPIN_STOPS = ['top', 'right', 'bottom', 'left'];
export const SPIN_STEP_MS = 300;     // how long each of the 4 facings lasts

// Moving waves on the water. These are the pond tile numbers from the tileset
// (as Tiled shows them, +1). Each gets its own animated row in WAVES.png, made
// by tools/make_waves.py, so keep the order the same there. [] = still water.
export const WAVE_TILES = [703, 702, 704, 710, 711, 712, 694, 695, 696];
export const WAVE_FPS = 5;           // wave frames per second (8 frames per loop)

// A tree in the middle of the garden, built from tileset tiles (tile numbers as
// Tiled shows them, +1; 0 = empty). x is its centre and feetY the bottom of its
// trunk, in map pixels. It's drawn like a character, so whoever stands lower on
// screen is in front of it. Set to null for no tree.
export const CENTRE_TREE = {
    tiles: [
        [0, 485, 0],
        [492, 493, 494],
        [500, 501, 502],
        [508, 509, 510]
    ],
    x: 512,        // between columns 15 and 16 = dead centre of the garden
    feetY: 480,    // bottom of row 14, level with Gallade and Gothitelle
    // Leaf colours, darkest to lightest (5 shades), swapped in for the tile's
    // greens. Pick one of TREE_COLOURS below, or null to keep it green.
    leaves: 'pink',
    leafRows: 3    // only the top 3 tile rows are leaves; the bottom row is ground shadow
};

// Ready-made leaf colours for CENTRE_TREE.leaves (darkest to lightest).
export const TREE_COLOURS = {
    pink:   ['#682040', '#a03860', '#d86898', '#f0a0c8', '#ffd8e8'],   // cherry blossom
    autumn: ['#602010', '#983018', '#d05828', '#f09040', '#ffc870'],
    purple: ['#402060', '#603890', '#9060c0', '#b890e8', '#e0c8ff'],
    white:  ['#585878', '#8888a8', '#c0c0d8', '#e8e8f4', '#ffffff']
};

// Songs in public/assets/songs. They play in order and repeat forever.
export const SONGS = [
    'Completely Beloved Every Dearly Beloved At Once.mp3',
    'The Stranglers - Golden Brown SLOWED BEST PART LOOPED.mp3',
    'Young beautiful but its only the best part..mp3'
];
export const VOLUME = 0.6;

// Which part of the map (in pixels, map is 1024x1024) is shown on screen.
// Keep width <= 1024 and height <= 768. Default frames the flower garden.
export const PHOTO_AREA = { x: 192, y: 208, width: 640, height: 480 };

// The same thing for the Raspberry Pi picture frame (?frame in the URL).
// Exactly half of its 1024x600 screen, so every map pixel becomes a crisp 2x2
// block. It has to include the whole walking loop.
export const FRAME_AREA = { x: 256, y: 270, width: 512, height: 300 };
// Most pictures per second on the frame. 0 = as many as the screen shows (60).
// Try 31 if the Pi ever struggles or runs hot (gives a steady 30).
export const FRAME_FPS_LIMIT = 0;

// Each map pixel becomes SCALE x SCALE pixels in the saved PNG.
// 640x480 at 6x = 3840x2880 → about 12.8" x 9.6" at 300 DPI.
export const SCALE = 6;

// Optional text at the bottom of the photo. Set to '' for none.
export const CAPTION = '';

export const FILENAME = 'us.png';
