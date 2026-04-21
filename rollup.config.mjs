import svelte from 'rollup-plugin-svelte';
import json from '@rollup/plugin-json';
import { nodeResolve } from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import typescript from '@rollup/plugin-typescript';
import builtins from 'builtin-modules';
import preprocess from 'svelte-preprocess';

const isProd = process.env.BUILD === 'production';

export default {
  input: 'src/main.ts',
  output: {
    file: 'main.js',
    sourcemap: isProd ? false : 'inline',
    format: 'cjs',
    exports: 'default',
    inlineDynamicImports: true,
  },
  external: ['obsidian', ...builtins],
  plugins: [
    svelte({ emitCss: false, preprocess: preprocess() }),
    json(),
    typescript({ sourceMap: !isProd, inlineSources: !isProd, exclude: ['tests/**'] }),
    nodeResolve({ browser: true }),
    commonjs(),
  ],
};
