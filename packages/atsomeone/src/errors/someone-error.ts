/**
 * Base of every error thrown by the client, its resources and the official client plugins.
 *
 * Errors are logged, so `data` never holds tokens or whole resources. Durations in it are in
 * milliseconds. Failed Discord API requests throw a `DiscordAPIError` instead.
 *
 * @example
 * ```ts
 * try {
 *   await interaction.reply('Hi');
 * } catch (error) {
 *   if (error instanceof AlreadyRespondedError) return;
 *   throw error;
 * }
 * ```
 */
export abstract class SomeoneError extends Error {
  /** Details for debugging, depending on the class. */
  abstract readonly data: object;

  override get name() {
    return this.constructor.name;
  }
}
