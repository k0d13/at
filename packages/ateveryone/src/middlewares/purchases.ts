import { Base, type Product, type RepliableInteraction } from 'atsomeone';
import { Middleware } from './middleware.js';

/**
 * Stops a use unless the user, or the server they are in, has bought a product.
 *
 * @example
 * ```ts
 * class PremiumOnly extends Purchases {
 *   products = ['1234567890123456789'];
 *
 *   async denied(interaction: RepliableInteraction) {
 *     await interaction.reply('This is only for people with premium');
 *   }
 * }
 * ```
 */
export abstract class Purchases extends Middleware {
  /** What has to be bought. Any one of these is enough. */
  abstract readonly products: readonly Product.Resolvable[];

  /** Carry on if one of the products was bought, or else call `denied`. */
  run(interaction: RepliableInteraction, next: Middleware.Next) {
    const ids = this.products.map((product) => Base['~resolveId'](product));
    const isBought = interaction.entitlements.some(
      ({ active, productId }) => active && ids.includes(productId),
    );

    return isBought ? next() : this.denied(interaction);
  }

  /** What to do without one, such as reply with a button to buy it. */
  abstract denied(interaction: RepliableInteraction): unknown;
}
