import { isDeepStrictEqual } from 'node:util';
import { InteractionContextType } from 'discord-api-types/v10';

/** Compares the proposed registration payload with Discord's current definitions. */
export class Registration extends null {
  // Compare only registration fields. Discord adds IDs, versions and other metadata
  static readonly #keys = new Set([
    'type',
    'key',
    'name',
    'name_localizations',
    'description',
    'description_localizations',
    'options',
    'required',
    'choices',
    'value',
    'autocomplete',
    'channel_types',
    'file_types',
    'min_value',
    'max_value',
    'min_length',
    'max_length',
    'default_member_permissions',
    'nsfw',
    'contexts',
    'integration_types',
  ]);

  static isSame(ours: object, theirs: object) {
    return isDeepStrictEqual(this.#simplify(ours), this.#simplify(theirs));
  }

  static #simplify(value: object): object {
    const entries = Object.entries(value)
      .filter(([key]) => this.#keys.has(key))
      .map(([key, item]) => [key, this.#simplifyItem(key, item)] as const)
      .filter(([, item]) => !this.#isDefault(item));
    return Object.fromEntries(entries);
  }

  static #simplifyItem(key: string, item: any) {
    if (!Array.isArray(item)) return item;
    if (key === 'options' || key === 'choices') return item.map((child) => this.#simplify(child));

    // Order and duplicates do not affect these values
    const sorted = [...new Set(item)].sort();
    const isEverywhere =
      key === 'contexts' &&
      isDeepStrictEqual(sorted, [
        InteractionContextType.Guild,
        InteractionContextType.BotDM,
        InteractionContextType.PrivateChannel,
      ]);
    return isEverywhere ? undefined : sorted;
  }

  // Discord can return default values for omitted fields
  static #isDefault(item: unknown) {
    if (item === undefined || item === null || item === false || item === '') return true;
    return typeof item === 'object' && !Object.keys(item).length;
  }
}
