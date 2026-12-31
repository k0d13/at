import type { APIMessageInteractionMetadata, Snowflake } from 'discord-api-types/v10';
import { BaseSnowflake } from './base-snowflake.js';

export namespace InteractionMetadata {
  /** Discord interaction metadata. Available fields depend on the interaction type. */
  export type Data = APIMessageInteractionMetadata;
}

/** The interaction that a message was sent in response to. */
export class InteractionMetadata extends BaseSnowflake<InteractionMetadata.Data> {
  get type() {
    return this['~data'].type;
  }

  /** User who triggered the interaction. */
  get user() {
    return this.client.users['~get'](this['~data'].user);
  }

  /** User or guild ID for each installation type that authorised the interaction. */
  get authorizingIntegrationOwners() {
    return this['~data'].authorizing_integration_owners;
  }

  /** ID of the original response, present only on follow-up messages. */
  get originalResponseMessageId() {
    return this['~data'].original_response_message_id;
  }

  /** User targeted by a user command. */
  get targetUser() {
    const data = this['~data'];
    if (!('target_user' in data) || !data.target_user) return undefined;
    return this.client.users['~get'](data.target_user);
  }

  /** ID of the message targeted by a message command. */
  get targetMessageId(): Snowflake | undefined {
    const data = this['~data'];
    return 'target_message_id' in data ? data.target_message_id : undefined;
  }

  /** ID of the message containing the component that was used. */
  get interactedMessageId(): Snowflake | undefined {
    const data = this['~data'];
    return 'interacted_message_id' in data ? data.interacted_message_id : undefined;
  }

  /** Interaction that opened the modal, if this was a modal submission. */
  get triggeringInteraction(): InteractionMetadata | undefined {
    const data = this['~data'];
    if (!('triggering_interaction_metadata' in data)) return undefined;
    return new InteractionMetadata(this.client, data.triggering_interaction_metadata);
  }
}
