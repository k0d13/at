import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: { index: 'src/index.ts', relay: 'src/relay/index.ts' },
  outputOptions: { comments: { jsdoc: false } },
});
