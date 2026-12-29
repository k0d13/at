import { PermissionFlagsBits } from 'discord-api-types/v10';
import { describe, expect, it } from 'vitest';
import { BitField } from './bit-field.js';

const { BanMembers, KickMembers, UseExternalApps } = PermissionFlagsBits;

describe('BitField', () => {
  it('needs every flag to be set', () => {
    const bits = new BitField([BanMembers, KickMembers]);

    expect(bits.has(BanMembers)).toBe(true);
    expect(bits.has([BanMembers, KickMembers])).toBe(true);
    expect(bits.has(BanMembers, UseExternalApps)).toBe(false);
  });

  it('copies rather than changes', () => {
    const bits = new BitField(BanMembers);

    expect(bits.add(KickMembers).has(KickMembers)).toBe(true);
    expect(bits.remove(BanMembers).has(BanMembers)).toBe(false);
    expect(bits.valueOf()).toBe(BanMembers);
  });

  it('keeps flags too big for a number', () => {
    expect(JSON.stringify(new BitField(UseExternalApps))).toBe(`"${UseExternalApps}"`);
  });

  it('throws for anything else', () => {
    expect(() => BitField.resolve('8')).toThrow(TypeError);
  });
});
