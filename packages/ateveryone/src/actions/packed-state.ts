/**
 * Turns the state of an action into as few characters as it can.
 *
 * Discord counts characters and not bytes, so each one holds 15 bits. Values are one after another,
 * each starting with a byte for what it is:
 *
 * - 0 is the end, as there can be a byte to spare
 * - 1 to 9 is a whole number, in 0 to 8 bytes, which Discord's ids are too
 * - 10 and up is text, in that many bytes over 10
 */
export class PackedState extends null {
  static '~write'(values: readonly string[]) {
    let packed = '';
    let held = 0;
    let bits = 0;

    for (const byte of values.flatMap((value) => this.#toBytes(value))) {
      held = (held << 8) | byte;
      bits += 8;
      if (bits < 15) continue;
      bits -= 15;
      packed += this.#toCharacter(held >> bits);
      held &= (1 << bits) - 1;
    }

    return bits ? packed + this.#toCharacter(held << (15 - bits)) : packed;
  }

  /** The values, or nothing if this is not packed state. */
  static '~read'(packed: string) {
    const bytes: number[] = [];
    let held = 0;
    let bits = 0;

    for (const character of packed) {
      const value = this.#fromCharacter(character);
      if (value === undefined) return undefined;
      held = (held << 15) | value;
      bits += 15;
      while (bits >= 8) {
        bits -= 8;
        bytes.push(held >> bits);
        held &= (1 << bits) - 1;
      }
    }

    const values: string[] = [];
    for (let index = 0; bytes[index];) {
      const kind = bytes[index++]!;
      const size = kind < 10 ? kind - 1 : kind - 10;
      const data = bytes.slice(index, (index += size));
      if (data.length < size) return undefined;
      values.push(kind < 10 ? this.#toNumber(data) : this.#toText(data));
    }
    return values;
  }

  static #toBytes(value: string) {
    if (/^(0|[1-9]\d{0,19})$/.test(value) && BigInt(value) < 2n ** 64n) {
      const bytes: number[] = [];
      for (let left = BigInt(value); left; left >>= 8n) bytes.unshift(Number(left & 255n));
      return [bytes.length + 1, ...bytes];
    }

    const bytes = new TextEncoder().encode(value);
    return [bytes.length + 10, ...bytes];
  }

  static #toNumber(bytes: number[]) {
    return String(bytes.reduce((number, byte) => (number << 8n) | BigInt(byte), 0n));
  }

  static #toText(bytes: number[]) {
    return new TextDecoder('utf-8', { ignoreBOM: true }).decode(Uint8Array.from(bytes));
  }

  // Chinese characters, then Korean ones for the rest, as text keeps both as they are
  static #toCharacter(value: number) {
    return String.fromCharCode(value < 0x6c00 ? 0x3400 + value : 0xac00 + value - 0x6c00);
  }

  static #fromCharacter(character: string) {
    const code = character.charCodeAt(0);
    if (code >= 0x3400 && code < 0xa000) return code - 0x3400;
    if (code >= 0xac00 && code < 0xc000) return code - 0xac00 + 0x6c00;
    return undefined;
  }
}
