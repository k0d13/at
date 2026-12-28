export namespace Env {
  export type Variables<K extends string> = Readonly<Record<K, string | undefined>>;
}

export class Env<K extends string> {
  // Private, so logging a client does not print them
  readonly #variables: Env.Variables<K>;

  constructor(variables: Env.Variables<K>) {
    this.#variables = variables;
  }

  get(key: K, required: true): string;
  get(key: K, required?: boolean): string | undefined;
  get(key: K, required = false) {
    const value = this.#variables[key];
    if (required && !value) throw new Error(`Missing client environment variable: ${key}`);
    return value;
  }
}
