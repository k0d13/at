import { type ComponentInteraction, type ModalInteraction, Payload } from 'atsomeone';
import { CustomIdTooLongError } from '#/errors/custom-id-too-long-error.js';
import { WrongActionStateError } from '#/errors/wrong-action-state-error.js';
import type { Middleware } from '#/middlewares/middleware.js';
import { PackedState } from './packed-state.js';

export namespace BaseAction {
  /** Action class accepted by an `actions` list. */
  export type Type = new () => BaseAction;

  /** Interaction properties guaranteed by the action's middleware. */
  export type Proof<Self extends BaseAction> = Middleware.Proof<Self['middlewares'][number]>;

  /** State accepted by `with` and passed to `run`, inferred from the action's fields. */
  export type State<Self extends Pick<BaseAction, 'state'>> = string extends keyof Self['state']
    ? Record<string, never>
    : { [Key in keyof Self['state']]: ReturnType<Self['state'][Key]> };

  /** Discord payload accepted by messages and component builders. */
  export type Sent<Body> = Body & { toJSON(): Body };

  /** Arguments to `with`. The state argument is optional for actions without state fields. */
  export type With<Self extends Pick<BaseAction, 'state'>, Options> =
    {} extends State<Self>
      ? [state?: State<Self>, options?: Options]
      : [state: State<Self>, options?: Options];
}

/**
 * Base class for interactions triggered by an existing component or modal.
 *
 * The app reuses action handlers. Keep data specific to a single interaction in local variables.
 */
export abstract class BaseAction {
  /**
   * Unique action ID used to route interactions. It prefixes the custom ID and cannot contain a
   * colon.
   */
  abstract readonly id: string;

  /**
   * Fields encoded in the component's public custom ID, such as `{ from: String }`.
   *
   * The packed state typically fits about 160 Latin letters or 17 Discord IDs. Keep sensitive data
   * out of the custom ID.
   */
  readonly state: Record<string, typeof String | typeof Number> = {};

  /**
   * Middleware for this action, in execution order. Actions do not inherit the sending command's
   * middleware.
   */
  readonly middlewares: readonly Middleware.Type[] = [];

  /** Other action classes this action can send or open. */
  readonly actions: readonly BaseAction.Type[] = [];

  abstract '~handle'(interaction: ComponentInteraction | ModalInteraction): Promise<void>;

  // Action-specific values precede the state, for example a button index
  '~customId'(state: Record<string, unknown> = {}, before: readonly unknown[] = []) {
    const values = [...before, ...Object.keys(this.state).map((key) => state[key])].map(String);
    const customId = values.length ? `${this.id}:${PackedState['~write'](values)}` : this.id;
    if (customId.length > 100) throw new CustomIdTooLongError({ actionId: this.id, customId });
    return customId;
  }

  '~send'<Body extends object>(data: Payload.Write<Body>): BaseAction.Sent<Body> {
    const body = Payload.write<Body>(data);
    // Keep toJSON non-enumerable so spreading the object cannot copy a closure over the old data
    return Object.defineProperty(body, 'toJSON', {
      value: () => ({ ...body }),
    }) as BaseAction.Sent<Body>;
  }

  '~unpack'(customId: string) {
    return PackedState['~read'](customId.slice(this.id.length + 1)) ?? [];
  }

  '~state'(customId: string, skip = 0): Record<string, unknown> {
    const values = this['~unpack'](customId).slice(skip);
    const keys = Object.entries(this.state);
    // The action's state schema may have changed since the component was sent
    if (values.length !== keys.length)
      throw new WrongActionStateError({
        actionId: this.id,
        customId,
        fields: Object.keys(this.state),
        values,
      });
    return Object.fromEntries(keys.map(([key, type], index) => [key, type(values[index]!)]));
  }
}
