export namespace Env {
  export type Variables<Name extends string> = Readonly<Record<Name, string | undefined>>;
}

export class Env<Name extends string> {
  // Private, so logging a client does not print them
  readonly #variables: Env.Variables<Name>;

  constructor(variables: Env.Variables<Name>) {
    this.#variables = variables;
  }

  get(key: Name, required: true): string;
  get(key: Name, required?: boolean): string | undefined;
  get(key: Name, required = false) {
    const value = this.#variables[key];
    if (required && !value) throw new Error(`Missing client environment variable: ${key}`);
    return value;
  }
}
