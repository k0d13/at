import { Client, Interaction, type Plugin } from 'atsomeone';
import {
  type APIInteraction,
  GatewayDispatchEvents,
  InteractionResponseType,
  InteractionType,
} from 'discord-api-types/v10';
import { NoResponseError } from '#/errors/no-response-error.js';
import { HttpPlugin } from '#/http-plugin.js';

export namespace Interactions {
  /** Listener arguments for `InteractionCreate`. */
  export type Events = { [GatewayDispatchEvents.InteractionCreate]: [interaction: Interaction] };
}

/**
 * Receives Discord interactions over HTTP. It is an error if no listener responds.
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
 * return client.handle(request, ctx);
 * ```
 */
export class Interactions extends HttpPlugin<Interactions.Events> {
  /** Exposes the same `InteractionCreate` event as the gateway. */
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
      .then(() => interaction['~response'])
      .then(() => {
        if (!interaction.responded)
          throw new NoResponseError({
            interaction: interaction['~summary'],
          });
      })
      .catch((error) => client.emit(Client.Events.Error, error));
    // Before a response, handle rejects with the same error
    context.waitUntil(
      listeners.catch((error) => {
        if (interaction.responded) throw error;
      }),
    );

    await Promise.race([interaction['~responded'].promise, listeners]);
    // HTTP 202 tells Discord the initial response went through the API
    return new Response(null, { status: interaction.responded ? 202 : 500 });
  }
}
