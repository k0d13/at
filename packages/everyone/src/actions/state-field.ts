export namespace StateField {
  /** Type of a state field, or a list of the values it allows. */
  export type Type = typeof String | typeof Number | typeof Boolean | readonly (string | number)[];

  /** Value of a state field. Lists narrow to their own values when declared `as const`. */
  export type Value<Field extends Type> = Field extends readonly (infer Allowed)[]
    ? Allowed
    : Field extends (...args: any[]) => infer Result
      ? Result
      : never;
}

/** Converts state values to text and back. */
export class StateField extends null {
  static '~write'(value: unknown) {
    // A digit packs smaller than "true" and "false"
    return String(typeof value === 'boolean' ? Number(value) : value);
  }

  /** Returns the value, or `undefined` if the field does not allow it. */
  static '~read'(type: StateField.Type, text: string) {
    if (typeof type !== 'function') return type.find((value) => String(value) === text);
    if (type === Boolean) return text === '0' || text === '1' ? text === '1' : undefined;
    return type(text);
  }
}
