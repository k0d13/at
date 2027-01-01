import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: {
    interactions: 'src/interactions/index.ts',
    oauth2: 'src/oauth2/index.ts',
    'webhook-events': 'src/webhook-events/webhook-events.ts',
  },
  outputOptions: { comments: { jsdoc: false } },
});
