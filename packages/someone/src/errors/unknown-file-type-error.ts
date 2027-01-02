import { SomeoneError } from './someone-error.js';

/** The contents of a file are not an image or sound type that Discord accepts. */
export class UnknownFileTypeError extends SomeoneError {
  constructor(readonly data: { size: number; start: number[] }) {
    super('The file is not a PNG, JPEG, GIF, WebP, AVIF, MP3 or Ogg file');
  }
}
