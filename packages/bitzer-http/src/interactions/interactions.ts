import { type Client, type Interaction, interactions, type Plugin } from 'bitzer';
import {
  type APIInteraction,
  InteractionResponseType,
  InteractionType,
} from 'discord-api-types/v10';
import { HttpPlugin } from '#/http-plugin.js';

export namespace Interactions {
  export type Events = { interactionCreate: [interaction: Interaction] };
}

export class Interactions extends HttpPlugin<Interactions.Events> {
  override accepts(data: object) {
    return 'token' in data;
  }

  protected async receive(
    client: Client<[Interactions]>,
    data: APIInteraction,
    context: Plugin.RequestContext,
  ) {
    if (data.type === InteractionType.Ping)
      return Response.json({ type: InteractionResponseType.Pong });

    const interaction = new interactions[data.type](client, data);
    const listeners = client
      .emit('interactionCreate', interaction)
      .then(() => interaction['~response']);
    context.waitUntil(listeners);

    await Promise.race([interaction['~responded'], listeners]);
    if (!interaction.responded) throw new Error('No listener responded to the interaction');

    // The response went to the API instead, which is what this status tells Discord
    return new Response(null, { status: 202 });
  }
}
