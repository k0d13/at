import { type ComponentInteraction, type ModalInteraction, Payload } from 'atsomeone';
import type { Middleware } from '#/middlewares/middleware.js';

export namespace BaseAction {
  /** What an action list takes: an action class. */
  export type Type = new () => BaseAction;

  /** What an interaction is known to have after the middlewares of an action. */
  export type Proof<Self extends BaseAction> = Middleware.Proof<Self['middlewares'][number]>;

  /** The values of the `state` of an action, as `run` is given them and `with` takes them. */
  export type State<Self extends BaseAction> = string extends keyof Self['state']
    ? Record<string, never>
    : { [Key in keyof Self['state']]: ReturnType<Self['state'][Key]> };

  /** Something as Discord takes it, which can go in a message or in a builder. */
  export type Sent<Body> = Body & { toJSON(): Body };

  /** What `with` takes, where state can be left out if there is none. */
  export type With<Self extends BaseAction, Options> =
    {} extends State<Self>
      ? [state?: State<Self>, options?: Options]
      : [state: State<Self>, options?: Options];
}

/**
 * Something a user can use after it was sent.
 *
 * One is made for the whole app to answer with, so nothing about a single use should be kept on it.
 */
export abstract class BaseAction {
  /**
   * Starts the custom id, which is how the app finds what was used.
   *
   * It has to differ between actions, and cannot have a `:` in it.
   */
  abstract readonly id: string;

  /**
   * What to keep between sending this and it being used, such as `{ from: String }`.
   *
   * It is kept in the custom id, which anyone can read and only has room for 100 characters.
   */
  readonly state: Record<string, typeof String | typeof Number> = {};

  /** Run around `run`, in order. Those of the command that sent this do not apply. */
  readonly middlewares: readonly Middleware.Type[] = [];

  /** Any others that this sends, so that they are answered too. */
  readonly actions: readonly BaseAction.Type[] = [];

  abstract '~handle'(interaction: ComponentInteraction | ModalInteraction): Promise<void>;

  '~customId'(state: Record<string, unknown> = {}) {
    const values = Object.keys(this.state).map((key) => this.#pack(String(state[key])));
    const customId = [this.id, ...values].join(':');
    if (customId.length > 100)
      throw new RangeError(`Action ${this.id} has ${customId.length - 100} characters too many`);
    return customId;
  }

  '~send'<Body extends object>(data: Payload.Write<Body>): BaseAction.Sent<Body> {
    const body = Payload.write<Body>(data);
    // Hidden from spreading, or a builder would copy it and lose what is changed after
    return Object.defineProperty(body, 'toJSON', {
      value: () => ({ ...body }),
    }) as BaseAction.Sent<Body>;
  }

  '~state'(customId: string): Record<string, unknown> {
    const [, ...values] = customId.split(':');
    const keys = Object.entries(this.state);
    // It was sent before its state was changed
    if (values.length !== keys.length)
      throw new Error(`Action ${this.id} expects different state from ${customId}`);
    return Object.fromEntries(
      keys.map(([key, type], index) => [key, type(this.#unpack(values[index]!))]),
    );
  }

  // Discord's ids are 64 bit numbers, so in base 64 they are 11 characters. A + marks them
  #pack(value: string) {
    if (/^[1-9]\d{16,19}$/.test(value) && BigInt(value) < 2n ** 64n) {
      const bytes = new Uint8Array(8);
      new DataView(bytes.buffer).setBigUint64(0, BigInt(value));
      return `+${btoa(String.fromCharCode(...bytes)).slice(0, 11)}`;
    }

    // Only what would be mistaken for something else, to save room
    return value.replace(/^\+|[%:]/g, encodeURIComponent);
  }

  #unpack(value: string) {
    if (!value.startsWith('+')) return decodeURIComponent(value);
    const bytes = Uint8Array.from(atob(value.slice(1)), (char) => char.charCodeAt(0));
    return String(new DataView(bytes.buffer).getBigUint64(0));
  }
}
