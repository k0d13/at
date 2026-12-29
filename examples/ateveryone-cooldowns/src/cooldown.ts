import { Middleware } from 'ateveryone';
import type { RepliableInteraction } from 'atsomeone';
import { MessageFlags } from 'discord-api-types/v10';

// When each ends. Enough to try it here, but once deployed, a worker needs a store outside its own
// memory, such as Redis
const ends = new Map<string, number>();

export abstract class Cooldown extends Middleware {
  abstract readonly seconds: number;

  async run(interaction: RepliableInteraction, next: Middleware.Next, target: Middleware.Target) {
    const name = 'id' in target ? target.id : target.name;
    const key = `${name}:${interaction.user.id}`;

    const end = ends.get(key) ?? 0;
    if (end > Date.now()) {
      await interaction.reply({
        content: `You can use this again <t:${Math.ceil(end / 1000)}:R>`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    ends.set(key, Date.now() + this.seconds * 1000);
    await next();
  }

  static with(seconds: number): new () => Cooldown {
    return class extends Cooldown {
      seconds = seconds;
    };
  }
}
