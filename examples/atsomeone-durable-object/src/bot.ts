import { Gateway } from '@atsomeone/gateway';
import { Client } from 'atsomeone';
import { DurableObject } from 'cloudflare:workers';
import { ChannelType, GatewayIntentBits } from 'discord-api-types/v10';

export class Bot extends DurableObject {
  readonly client = new Client({
    env: { token: process.env.DISCORD_TOKEN },
    plugins: [new Gateway({ store: this.ctx.storage, intents: GatewayIntentBits.Guilds })],
  });

  constructor(ctx: DurableObjectState, env: Cloudflare.Env) {
    super(ctx, env);

    this.client.on(Gateway.Events.Error, console.error);
    this.client.on(Gateway.Events.Ready, (user) => {
      console.log(`Ready as ${user.username}, try making a channel`);
    });
    this.client.on(Gateway.Events.ChannelCreate, async (channel) => {
      if (channel.type === ChannelType.GuildText) await channel.send('First!');
    });
  }

  // Not called connect, as that is something else on a Durable Object
  async start() {
    await this.client.plugin(Gateway).connect();
    // An object that nothing calls is shut down after a minute or two, so this keeps it going
    await this.ctx.storage.setAlarm(Date.now() + 30_000);
  }

  override async alarm() {
    await this.start();
  }
}
