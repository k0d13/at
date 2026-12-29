import { Collection } from '@discordjs/collection';
import type { APIPoll, RESTGetAPIPollAnswerVotersQuery } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Base } from './base.js';
import { PartialEmoji } from './emoji.js';
import { Message, type PartialMessage } from './message.js';

export namespace Poll {
  export type VotersOptions = RESTGetAPIPollAnswerVotersQuery;
}

export class Poll extends Base<APIPoll> {
  readonly message: PartialMessage;

  constructor(client: Client, data: APIPoll, message: PartialMessage) {
    super(client, data);
    this.message = message;
  }

  get id() {
    return this.message.id;
  }
  override toString() {
    return this.question;
  }

  get question() {
    return this['~data'].question.text ?? '';
  }

  // Votes are only a close count until the poll is finalised
  get answers() {
    const counts = this['~data'].results?.answer_counts ?? [];
    return this['~data'].answers.map(({ answer_id: id, poll_media: { text, emoji } }) => {
      const count = counts.find((count) => count.id === id);
      return {
        id,
        text,
        emoji: emoji && new PartialEmoji(this.client, emoji),
        votes: count?.count ?? 0,
        voted: count?.me_voted ?? false,
      };
    });
  }

  get multiselect() {
    return this['~data'].allow_multiselect;
  }
  get finalized() {
    return this['~data'].results?.is_finalized ?? false;
  }

  get expiresAt() {
    const { expiry } = this['~data'];
    return expiry ? new Date(expiry) : undefined;
  }

  async fetch() {
    const { poll } = await this.message.fetch();
    if (poll) this['~patch'](poll['~data']);
    return this;
  }

  // Up to 100 at a time, by user id
  async fetchVoters(answerId: number, options: Poll.VotersOptions = {}) {
    const { users } = await this.client.api.poll //
      .getAnswerVoters(this.message.channelId, this.message.id, answerId, options);
    return new Collection(users.map((data) => [data.id, this.client.users['~add'](data)]));
  }

  // Only on the client's own polls
  async end() {
    const data = await this.client.api.poll //
      .expirePoll(this.message.channelId, this.message.id);
    return new Message(this.client, { ...data, guild_id: this.message.guildId });
  }
}
