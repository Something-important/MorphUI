const peerDepsExternal = require('rollup-plugin-peer-deps-external');
const resolve = require('@rollup/plugin-node-resolve');
const commonjs = require('@rollup/plugin-commonjs');
const typescript = require('@rollup/plugin-typescript');
const postcss = require('rollup-plugin-postcss');
const pkg = require('./package.json');

const sharedPlugins = () => [peerDepsExternal(), resolve(), commonjs()];

const external = Object.keys(pkg.peerDependencies || {});

// Config 1 — the existing single-file build: CJS + ESM barrels, type
// declarations, and the single extracted CSS. Backward-compatible with
// `import { Button } from 'morphui-react'` and `import 'morphui-react/css'`.
// ESM-only since 0.14.0. The CJS single-file build was dropped — modern
// bundlers (webpack, vite, esbuild, rollup, Turbopack) all resolve ESM,
// and the React ecosystem is ESM-first. Consumers doing
// `require('morphui-react')` in Node CJS must now use a dynamic import
// or configure their bundler for ESM.
const singleFileBuild = {
  input: 'src/components/index.ts',
  output: [
    {
      file: pkg.module,
      format: 'esm',
      sourcemap: true,
      // "use client" marks this entry as a React Client Component boundary:
      // every MorphUI component uses forwardRef/memo (+ many use hooks), so
      // none are RSC-safe. This lets consumers import components into RSC
      // trees. Pure theme data has its own server-safe subpath (./themes).
      banner: '"use client";',
    },
  ],
  plugins: [
    ...sharedPlugins(),
    typescript({
      // Scoped config: excludes *.stories.tsx and src/stories so no
      // Storybook declarations leak into dist.
      tsconfig: './tsconfig.build.json',
      declaration: true,
      declarationDir: 'dist',
    }),
    // Extract all component CSS into a single dist CSS file instead of
    // runtime <style> injection. Consumers then control load order:
    //   import 'morphui-react/dist/morphui.css';
    // This keeps user stylesheets able to override ours without !important.
    postcss({
      extract: 'morphui.css',
      minimize: true,
    }),
  ],
  external,
};

// Config 2 — preserveModules ESM for tree-shakeable subpath imports
// (`morphui-react/button`). One output file per source module, so consumers
// importing a single component pull only its code (and its shared
// dependencies). Declarations come from config 1; CSS comes from config 1's
// single extract. @rollup/plugin-typescript cannot mix `file` and `dir`
// outputs in one config, so this is a separate build pass.
const preserveModulesBuild = {
  input: 'src/components/index.ts',
  output: {
    dir: 'dist/esm',
    format: 'esm',
    sourcemap: true,
    preserveModules: true,
    preserveModulesRoot: 'src',
    entryFileNames: '[name].js',
    // Each per-component subpath entry (morphui-react/<name>) is a client
    // boundary for the same reason as config 1 — components use hooks/
    // forwardRef/memo. The banner is harmless on shared internal modules
    // (only the imported entry's directive defines the boundary).
    banner: '"use client";',
  },
  plugins: [
    ...sharedPlugins(),
    typescript({
      tsconfig: './tsconfig.build.json',
      declaration: false,
      declarationDir: undefined,
      // Override the base outDir so it sits inside this config's dir
      // (required by @rollup/plugin-typescript's path validation).
      outDir: 'dist/esm',
    }),
    // Handle CSS imports without extracting or injecting — the single
    // morphui.css is produced by config 1. This just strips the
    // `import './X.css'` statements so rollup doesn't try to parse CSS
    // as JavaScript.
    postcss({
      extract: false,
      inject: false,
      minimize: true,
    }),
  ],
  external,
};

// Config 3 — RSC-safe themes entry: `morphui-react/themes`.
// Exports ONLY the pure theme preset data + helpers (no hooks, no
// forwardRef/memo, no browser globals). Built WITHOUT a "use client" banner
// so it can be imported into React Server Components (e.g. to define a theme
// server-side). Declarations come from `build:types` (tsc); this config
// emits JS only, mirroring the preserveModules config's declaration:false.
const themesBuild = {
  input: 'src/themes.ts',
  output: {
    file: 'dist/themes.esm.js',
    format: 'esm',
    sourcemap: true,
    // No banner: this is intentionally NOT a client boundary.
  },
  plugins: [
    ...sharedPlugins(),
    typescript({
      tsconfig: './tsconfig.build.json',
      declaration: false,
      declarationDir: undefined,
      outDir: 'dist',
    }),
  ],
  external,
};

module.exports = [singleFileBuild, preserveModulesBuild, themesBuild];
