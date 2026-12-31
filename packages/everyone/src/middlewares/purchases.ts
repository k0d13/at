import { Base, type Product, type RepliableInteraction } from 'atsomeone';
import { Middleware } from './middleware.js';

/**
 * Requires an eligible purchase by the user or their server.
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
  /** Product IDs that grant access. Any one is sufficient. */
  abstract readonly products: readonly Product.Resolvable[];

  /** Continues for a qualifying purchase. Otherwise calls `denied`. */
  run(interaction: RepliableInteraction, next: Middleware.Next) {
    const ids = this.products.map((product) => Base['~resolveId'](product));
    const isBought = interaction.entitlements.some(
      ({ active, productId }) => active && ids.includes(productId),
    );

    return isBought ? next() : this.denied(interaction);
  }

  /** Handles missing purchases, for example by offering a purchase button. */
  abstract denied(interaction: RepliableInteraction): unknown;
}
