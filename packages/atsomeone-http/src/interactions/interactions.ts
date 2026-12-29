import { type Client, Interaction, type Plugin } from 'atsomeone';
import {
  type APIInteraction,
  GatewayDispatchEvents,
  InteractionResponseType,
  InteractionType,
} from 'discord-api-types/v10';
import { HttpPlugin } from '#/http-plugin.js';

export namespace Interactions {
  /** What listeners get for the event this adds to a client. */
  export type Events = { [GatewayDispatchEvents.InteractionCreate]: [interaction: Interaction] };
}

/**
 * Receives interactions over HTTP.
 *
 * A listener has to respond, or handling the request throws.
 *
 * @example
 * ```ts
 * const client = new Client({
 *   env: { token: env.DISCORD_TOKEN, publicKey: env.DISCORD_PUBLIC_KEY },
 *   plugins: [new Interactions()],
 * });
 *
 * client.on(Interactions.Events.InteractionCreate, async (interaction) => {
 *   if (interaction.isCommand()) await interaction.reply(`Hi ${interaction.user}`);
 * });
 *
 * return client.plugin(Interactions).handle(request, ctx);
 * ```
 */
export class Interactions extends HttpPlugin<Interactions.Events> {
  /** The event this adds to a client, for `client.on`. It is the same one as the gateway's. */
  static readonly Events = {
    InteractionCreate: GatewayDispatchEvents.InteractionCreate,
  } as const;

  protected recognises(data: object) {
    return 'token' in data;
  }

  protected async receive(
    client: Client<[Interactions]>,
    data: APIInteraction,
    context: Plugin.RequestContext,
  ) {
    if (data.type === InteractionType.Ping)
      return Response.json({ type: InteractionResponseType.Pong });

    const interaction = Interaction.create(client, data);
    const listeners = client
      .emit(Interactions.Events.InteractionCreate, interaction)
      .then(() => interaction['~response']);
    context.waitUntil(listeners);

    await Promise.race([interaction['~responded'], listeners]);
    if (!interaction.responded) throw new Error('No listener responded to the interaction');

    // The response went to the API instead, which is what this status tells Discord
    return new Response(null, { status: 202 });
  }
}
