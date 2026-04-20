import svelte from 'rollup-plugin-svelte';
import { nodeResolve } from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import typescript from '@rollup/plugin-typescript';
import builtins from 'builtin-modules';

const isProd = process.env.BUILD === 'production';

export default {
  input: 'src/main.ts',
  output: {
    dir: '.',
    sourcemap: isProd ? false : 'inline',
    format: 'cjs',
    exports: 'default',
  },
  external: ['obsidian', ...builtins],
  plugins: [
    svelte({ emitCss: false }),
    typescript({ sourceMap: !isProd, inlineSources: !isProd }),
    nodeResolve({ browser: true }),
    commonjs(),
  ],
};
