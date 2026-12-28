import type { Bot } from './bot.ts';

export { Bot } from './bot.ts';

export default {
  // Always the same name, as each name is another object with its own connection
  async scheduled(_event: unknown, env: { BOT: DurableObjectNamespace<Bot> }) {
    await env.BOT.getByName('bot').start();
  },
};
