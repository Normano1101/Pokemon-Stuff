import { defineConfig } from 'vite';

// `npm run build:frame` builds with --mode frame, for the Raspberry Pi.
export default defineConfig(({ mode }) => ({
    server: {
        port: 5173,
        open: true
    },
    build: {
        outDir: 'dist',
        // Source maps only help with debugging, and making them needs more
        // memory than the Pi has.
        sourcemap: mode !== 'frame'
    }
}));
