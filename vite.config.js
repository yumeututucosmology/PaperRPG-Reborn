import { defineConfig } from 'vite';

// https://vitejs.dev/config/
export default defineConfig({
    base: './', // Use relative paths for assets (crucial for Electron file:// protocol)
    server: {
        open: false,
    },
});
