import { DiscordSnowflake } from '@sapphire/snowflake';
import type { Snowflake } from 'discord-api-types/v10';
import { Base } from './base.js';

/** A Discord resource whose snowflake ID encodes its creation time. */
export abstract class BaseSnowflake<Data extends { id: Snowflake }> extends Base<Data> {
  get id(): Snowflake {
    return this['~data'].id;
  }

  get createdAt() {
    return new Date(DiscordSnowflake.timestampFrom(this.id));
  }
}
