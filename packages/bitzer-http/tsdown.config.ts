import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: {
    interactions: 'src/interactions/interactions.ts',
  },
  outputOptions: { comments: { jsdoc: false } },
});
