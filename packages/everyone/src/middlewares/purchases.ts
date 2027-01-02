import { Base, type SKU, type RepliableInteraction } from 'atsomeone';
import { MissingPurchaseError } from '#/errors/missing-purchase-error.js';
import { Middleware } from './middleware.js';

/**
 * Requires an eligible purchase by the user or their server.
 *
 * @example
 * ```ts
 * class PremiumOnly extends Purchases {
 *   skus = ['1234567890123456789'];
 *
 *   override async denied(interaction: RepliableInteraction) {
 *     await interaction.reply('This is only for people with premium');
 *   }
 * }
 * ```
 */
export abstract class Purchases extends Middleware {
  /** SKU IDs that grant access. Any one is sufficient. */
  abstract readonly skus: readonly SKU.Resolvable[];

  /** Continues for a qualifying purchase. Otherwise calls `denied`. */
  run(interaction: RepliableInteraction, next: Middleware.Next, target: Middleware.Target) {
    const ids = this.skus.map((sku) => Base[' resolveId'](sku));
    const isBought = interaction.entitlements.some(
      ({ active, skuId }) => active && ids.includes(skuId),
    );

    return isBought ? next() : this.denied(interaction, target);
  }

  /**
   * Handles missing purchases, for example by offering a purchase button.
   *
   * @throws Unless overridden.
   */
  denied(_interaction: RepliableInteraction, target: Middleware.Target): unknown {
    throw new MissingPurchaseError({
      target: target.constructor.name,
      skuIds: this.skus.map((sku) => Base[' resolveId'](sku)),
    });
  }
}
