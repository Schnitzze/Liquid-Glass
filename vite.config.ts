import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'LiquidGlass',
      fileName: (format) => `liquid-glass.${format}.js`,
      formats: ['es', 'umd'],
    },
    rollupOptions: { external: [], output: { globals: {} } },
    target: 'es2022',
    minify: 'terser',
    sourcemap: true,
  },
  resolve: { alias: { '@': resolve(__dirname, 'src') } },
  esbuild: { target: 'es2022', keepNames: true },
});
