import type {
  Guild,
  GuildMember,
  PartialGuild,
  PartialGuildMember,
  RepliableInteraction,
} from 'bitzer';
import { Precondition } from './precondition.js';

export namespace GuildOnly {
  export interface Proof {
    guild: Guild | PartialGuild;
    member: GuildMember | PartialGuildMember;
  }
}

export class GuildOnly extends Precondition<GuildOnly.Proof> {
  check(interaction: RepliableInteraction) {
    return Boolean(interaction.guild && interaction.member);
  }
}
