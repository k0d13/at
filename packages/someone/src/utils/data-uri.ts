import { UnknownFileTypeError } from '#/errors/unknown-file-type-error.js';

/** Encodes the images and sounds that Discord takes inside JSON. */
export class DataURI extends null {
  // First bytes of each type that Discord accepts, read as one character per byte
  static readonly #types = {
    'image/png': /^\x89PNG/,
    'image/jpeg': /^\xff\xd8\xff/,
    'image/gif': /^GIF8/,
    'image/webp': /^RIFF.{4}WEBP/s,
    'image/avif': /^.{4}ftypavi[fs]/s,
    'audio/ogg': /^OggS/,
    'audio/mpeg': /^(ID3|\xff[\xe2\xe3\xea\xeb\xf2\xf3\xfa\xfb])/,
  };

  static from(contents: Uint8Array | ArrayBuffer) {
    const bytes = contents instanceof ArrayBuffer ? new Uint8Array(contents) : contents;

    let text = '';
    // Spreading a whole file would pass too many arguments
    for (let start = 0; start < bytes.length; start += 8192)
      text += String.fromCharCode(...bytes.subarray(start, start + 8192));

    const type = Object.entries(this.#types).find(([, pattern]) => pattern.test(text))?.[0];
    if (!type)
      throw new UnknownFileTypeError({ size: bytes.length, start: [...bytes.subarray(0, 12)] });
    return `data:${type};base64,${btoa(text)}`;
  }
}
