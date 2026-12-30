import { Middleware } from 'ateveryone';
import type { RepliableInteraction } from 'atsomeone';
import { MessageFlags } from 'discord-api-types/v10';
import { startCooldown } from './store.ts';

export abstract class Cooldown extends Middleware {
  abstract readonly seconds: number;

  async run(interaction: RepliableInteraction, next: Middleware.Next, target: Middleware.Target) {
    const name = 'id' in target ? target.id : target.name;

    const end = await startCooldown(`${name}:${interaction.user.id}`, this.seconds);
    if (!end) return next();

    await interaction.reply({
      content: `You can use this again <t:${Math.ceil(end / 1000)}:R>`,
      flags: MessageFlags.Ephemeral,
    });
  }

  static with(seconds: number): new () => Cooldown {
    return class extends Cooldown {
      seconds = seconds;
    };
  }
}
