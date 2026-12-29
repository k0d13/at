import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: {
    interactions: 'src/interactions/interactions.ts',
    oauth2: 'src/oauth2/oauth2.ts',
    'webhook-events': 'src/webhook-events/webhook-events.ts',
  },
  outputOptions: { comments: { jsdoc: false } },
});
