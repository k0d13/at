export interface Giveaway {
  channelId: string;
  prize: string;
  endsAt: number;
  entrants: Set<string>;
}

// Enough to try it here, but a restart forgets them all, so a real bot needs a database
export const giveaways = new Map<string, Giveaway>();
