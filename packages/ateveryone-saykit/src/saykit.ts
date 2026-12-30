import { Plugin } from 'ateveryone';
import { Locale } from 'discord-api-types/v10';
import type { Catalogue, Scope } from 'saykit';

export namespace SayKit {
  /** Translation catalogue and locale scope for the SayKit plugin. */
  export interface Options {
    /** The first locale supplies command names and the default language for events and tasks. */
    catalogue: Catalogue;
    /** Use `AsyncLocalStorage` to isolate the locale of each concurrent interaction. */
    scope: Scope;
  }
}

/**
 * Registers localised commands and linked role requirements. Replies use the caller's Discord
 * locale. Events and tasks use the catalogue's first locale.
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

  /** Sets the scope's current locale to the first locale in the catalogue. */
  constructor({ catalogue, scope }: SayKit.Options) {
    super();
    this.#catalogue = catalogue;
    this.#scope = scope;
    // Build commands in the default locale so their names match the ones registered with Discord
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
    // Set the locale even for tasks, which can inherit the interaction's language
    const locale = interaction ? this.#catalogue.match(interaction.locale) : first;
    await this.#scope.run(await this.#catalogue.load(locale), next);
  }

  // Both trees describe the same app, so translated entries match by position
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
