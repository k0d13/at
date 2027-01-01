import { EveryoneError } from './everyone-error.js';

/** Nobody has bought a required product, and the middleware that checked has no `denied`. */
export class MissingPurchaseError extends EveryoneError {
  constructor(readonly data: { target: string; productIds: string[] }) {
    super(`${data.target} requires a purchase`);
  }
}
