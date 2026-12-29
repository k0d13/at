import { Collection } from '@discordjs/collection';
import type { APIPoll, RESTGetAPIPollAnswerVotersQuery } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Base } from './base.js';
import { PartialEmoji } from './emoji.js';
import { Message, type PartialMessage } from './message.js';

export namespace Poll {
  /** Which of an answer's voters to get. */
  export type VotersOptions = RESTGetAPIPollAnswerVotersQuery;
}

/** A poll on a message. */
export class Poll extends Base<APIPoll> {
  readonly message: PartialMessage;

  constructor(client: Client, data: APIPoll, message: PartialMessage) {
    super(client, data);
    this.message = message;
  }

  /** The id of the message it is on. */
  get id() {
    return this.message.id;
  }
  override toString() {
    return this.question;
  }

  get question() {
    return this['~data'].question.text ?? '';
  }

  /** Each answer with its votes, which are only a close count until the poll is finalised. */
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

  /** Fetch the latest results, by fetching the message. */
  async fetch() {
    const { poll } = await this.message.fetch();
    if (poll) this['~patch'](poll['~data']);
    return this;
  }

  /**
   * Fetch who voted for an answer, by user id.
   *
   * Discord gives 25 unless `limit` says otherwise, and at most 100 at a time.
   */
  async fetchVoters(answerId: number, options: Poll.VotersOptions = {}) {
    const { users } = await this.client.api.poll //
      .getAnswerVoters(this.message.channelId, this.message.id, answerId, options);
    return new Collection(users.map((data) => [data.id, this.client.users['~add'](data)]));
  }

  /**
   * End the poll now. Only for the client's own polls.
   *
   * @returns The message the poll is on
   */
  async end() {
    const data = await this.client.api.poll //
      .expirePoll(this.message.channelId, this.message.id);
    return new Message(this.client, { ...data, guild_id: this.message.guildId });
  }
}
