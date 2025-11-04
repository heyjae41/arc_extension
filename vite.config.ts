import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { copyFileSync, mkdirSync, existsSync, readdirSync, statSync } from 'fs';
import { join } from 'path';

// HTML 파일을 dist 루트로 이동시키는 함수
function moveHtmlFiles(dir: string) {
  const extensionDir = resolve(dir, 'extension');
  if (existsSync(extensionDir)) {
    const files = readdirSync(extensionDir);
    files.forEach(file => {
      const srcPath = join(extensionDir, file);
      const destPath = join(dir, file);
      if (statSync(srcPath).isFile() && file.endsWith('.html')) {
        copyFileSync(srcPath, destPath);
      }
    });
  }
}

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'copy-manifest-and-organize',
      closeBundle() {
        const distDir = resolve(__dirname, 'dist');
        
        // Copy manifest.json
        copyFileSync(
          resolve(__dirname, 'extension/manifest.json'),
          resolve(distDir, 'manifest.json')
        );
        
        // Create offscreen directory and copy offscreen.html
        mkdirSync(resolve(distDir, 'offscreen'), { recursive: true });
        copyFileSync(
          resolve(__dirname, 'extension/offscreen/offscreen.html'),
          resolve(distDir, 'offscreen/offscreen.html')
        );
        
        // Move HTML files from extension/ to dist root
        moveHtmlFiles(distDir);
      },
    },
  ],
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        popup: resolve(__dirname, 'extension/popup.html'),
        options: resolve(__dirname, 'extension/options.html'),
        background: resolve(__dirname, 'extension/background/index.ts'),
        content: resolve(__dirname, 'extension/content/index.ts'),
        injected: resolve(__dirname, 'extension/content/injected.ts'),
        offscreen: resolve(__dirname, 'extension/offscreen/offscreen.ts'),
      },
      output: {
        entryFileNames: (chunkInfo) => {
          if (chunkInfo.name === 'background') {
            return 'background/index.js';
          }
          if (chunkInfo.name === 'content') {
            return 'content/index.js';
          }
          if (chunkInfo.name === 'injected') {
            return 'content/injected.js';
          }
          if (chunkInfo.name === 'offscreen') {
            return 'offscreen/offscreen.js';
          }
          return 'assets/[name]-[hash].js';
        },
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
      },
    },
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'extension'),
    },
  },
});

