import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: { index: 'src/index.ts', relay: 'src/relay/index.ts', voice: 'src/voice/index.ts' },
  outputOptions: { comments: { jsdoc: false } },
});
