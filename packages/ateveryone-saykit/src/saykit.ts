import { Plugin } from 'ateveryone';
import { Locale } from 'discord-api-types/v10';
import type { Catalogue, Scope } from 'saykit';

export namespace SayKit {
  /** What `SayKit` translates with. */
  export interface Options {
    /** Its first locale is the one commands are named in, and events and tasks use */
    catalogue: Catalogue;
    /**
     * With an `AsyncLocalStorage`, or people using the bot at once would get each other's language
     */
    scope: Scope;
  }
}

/**
 * Registers commands and linked roles in every language, and answers in that of whoever used them.
 * Nobody uses events and tasks, so those are in the first locale.
 *
 * @example
 * ```ts
 * class Hug extends Command {
 *   name = say`hug`;
 *   description = say`Hug someone`;
 * }
 *
 * const app = new App({
 *   client,
 *   commands: [Hug],
 *   plugins: [new SayKit({ catalogue, scope })],
 * });
 * ```
 */
export class SayKit extends Plugin {
  readonly #catalogue: Catalogue;
  readonly #scope: Scope;

  /** Also makes the first locale of `catalogue` the current one of `scope`. */
  constructor({ catalogue, scope }: SayKit.Options) {
    super();
    this.#catalogue = catalogue;
    this.#scope = scope;
    // The app makes its commands after this, and has to know them by the names Discord does
    scope.use(catalogue.locale(catalogue.locales[0]));
  }

  override async describe(next: () => Promise<Plugin.Description>) {
    const [first] = this.#catalogue.locales;
    const body = await this.#scope.run(this.#catalogue.locale(first), next);
    for (const locale of Object.values(Locale)) {
      const match = this.#catalogue.match(locale);
      if (match === first) continue;

      const view = await this.#catalogue.load(match);
      this.#localise(body, await this.#scope.run(view, next), locale);
    }

    return body;
  }

  override async prepare({ interaction }: Plugin.Cause, next: () => Promise<void>) {
    const [first] = this.#catalogue.locales;
    // Always said, as a task set by someone could still be in their language
    const locale = interaction ? this.#catalogue.match(interaction.locale) : first;
    await this.#scope.run(await this.#catalogue.load(locale), next);
  }

  // Both are the same app, so everything in one is in the same place in the other
  #localise(body: any, translated: any, locale: Locale) {
    if (Array.isArray(body)) {
      body.forEach((child, index) => this.#localise(child, translated[index], locale));
      return;
    }

    for (const key of ['name', 'description']) {
      if (body[key] === translated[key]) continue;

      body[`${key}_localizations`] = {
        ...body[`${key}_localizations`],
        [locale]: translated[key],
      };
    }

    for (const key of ['commands', 'linkedRole', 'options', 'choices']) {
      if (body[key]) this.#localise(body[key], translated[key], locale);
    }
  }
}
