import { Collection } from '@discordjs/collection';
import type { APIPoll, RESTGetAPIPollAnswerVotersQuery } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Base } from './base.js';
import { PartialEmoji } from './emoji.js';
import type { PartialMessage } from './message.js';

export namespace Poll {
  /** Pagination options for voters on a poll answer. */
  export type VotersOptions = RESTGetAPIPollAnswerVotersQuery;
}

/** A poll attached to a message. */
export class Poll extends Base<APIPoll> {
  readonly message: PartialMessage;

  constructor(client: Client, data: APIPoll, message: PartialMessage) {
    super(client, data);
    this.message = message;
  }

  /** ID of the message containing the poll. */
  get id() {
    return this.message.id;
  }
  override toString() {
    return this.question;
  }

  get question() {
    return this[' data'].question.text ?? '';
  }

  /** Answers and vote counts. Counts are approximate until Discord finalises the results. */
  get answers() {
    const counts = this[' data'].results?.answer_counts ?? [];
    return this[' data'].answers.map(({ answer_id: id, poll_media: { text, emoji } }) => {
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

  get layoutType() {
    return this[' data'].layout_type;
  }

  get multiselect() {
    return this[' data'].allow_multiselect;
  }
  get finalized() {
    return this[' data'].results?.is_finalized ?? false;
  }

  get expiresAt() {
    const { expiry } = this[' data'];
    return expiry ? new Date(expiry) : undefined;
  }

  /** Fetches the latest poll results by fetching the message. */
  async fetch() {
    const { poll } = await this.message.fetch();
    if (poll) this[' patch'](poll[' data']);
    return this;
  }

  /** Fetches voters for an answer, keyed by user ID. Defaults to 25 voters per page, up to 100. */
  async fetchVoters(answerId: number, options: Poll.VotersOptions = {}) {
    const { users } = await this.client.api.poll //
      .getAnswerVoters(this.message.channelId, this.message.id, answerId, options);
    return new Collection(users.map((data) => [data.id, this.client.users[' cache'].add(data)]));
  }

  /**
   * Ends a poll created by the client.
   *
   * @returns The message containing the poll.
   */
  async end() {
    const data = await this.client.api.poll //
      .expirePoll(this.message.channelId, this.message.id);
    return this.client[' messages'].add({ ...data, guild_id: this.message.guildId });
  }
}
