import { MissingEnvError } from '#/errors/missing-env-error.js';
export namespace Env {
  /** Environment values by name. Individual values may be unset. */
  export type Variables<Name extends string> = Readonly<Record<Name, string | undefined>>;
}

/** Client settings and credentials kept private to avoid exposing them in logs. */
export class Env<Name extends string> {
  // Keep environment values private so logging the client cannot expose them
  readonly #variables: Env.Variables<Name>;

  constructor(variables: Env.Variables<Name>) {
    this.#variables = variables;
  }

  /**
   * Reads an environment value.
   *
   * @throws If `required` is true and the value is missing or empty.
   */
  get(key: Name, required: true): string;
  get(key: Name, required?: boolean): string | undefined;
  get(key: Name, required = false) {
    const value = this.#variables[key];
    if (required && !value)
      throw new MissingEnvError({
        key,
        given: Object.keys(this.#variables).filter((name) => this.#variables[name as Name]),
      });
    return value;
  }
}
