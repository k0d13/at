/** Proves a request is from the relay, as only it and the bot have the secret. */
export class Signer {
  readonly #secret: string;
  #key?: Promise<CryptoKey>;

  constructor(secret: string) {
    this.#secret = secret;
  }

  async sign(body: string) {
    const timestamp = String(Date.now());
    const signature = await crypto.subtle.sign(
      'HMAC',
      await this.#import(),
      new TextEncoder().encode(timestamp + body),
    );

    return {
      'x-relay-timestamp': timestamp,
      'x-relay-signature': btoa(String.fromCharCode(...new Uint8Array(signature))),
    };
  }

  async verify(headers: Headers, body: string) {
    const timestamp = headers.get('x-relay-timestamp');
    const signature = headers.get('x-relay-signature');
    if (!timestamp || !signature) return false;

    // So that one somebody got hold of cannot be sent again later
    const age = Math.abs(Date.now() - Number(timestamp));
    if (!(age < 5 * 60 * 1000)) return false;

    const bytes = this.#decode(signature);
    if (!bytes) return false;

    const signed = new TextEncoder().encode(timestamp + body);
    return crypto.subtle.verify('HMAC', await this.#import(), bytes, signed);
  }

  #import() {
    this.#key ??= crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(this.#secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign', 'verify'],
    );
    return this.#key;
  }

  #decode(signature: string) {
    try {
      return Uint8Array.from(atob(signature), (character) => character.charCodeAt(0));
    } catch {
      return undefined;
    }
  }
}
