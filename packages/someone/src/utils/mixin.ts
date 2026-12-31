export type Class<Instance extends object = object> = abstract new (...args: any[]) => Instance;

// Track mixed classes, and every class copied into them, for instanceof checks and later additions
const mixes = new WeakMap<Class, { mixed: Class; added: Class[] }[]>();

// Extend the first class and copy methods and accessors from the second. Only the first constructor
// runs, so the second class cannot rely on instance fields or constructor logic
export function Mixin<First extends Class, Second extends object>(
  first: First,
  second: Class<Second>,
) {
  abstract class Mixed extends first {}

  // Stop at the first shared ancestor to avoid copying inherited members twice
  const added: Class[] = [];
  let current: Class = second;
  while (current !== first && !Object.prototype.isPrototypeOf.call(current, first)) {
    added.unshift(current);
    current = Object.getPrototypeOf(current);
  }

  copy(Mixed, added);
  for (const source of added) {
    mixes.set(source, [...(mixes.get(source) ?? []), { mixed: Mixed, added }]);
    Object.defineProperty(source, Symbol.hasInstance, { value: hasInstance, configurable: true });
  }

  // Preserve the first class's generic parameters
  return Mixed as unknown as First & Class<Second>;
}

// Copy a class again after its prototype changed, so classes that mixed it in follow
export function remix(source: Class) {
  for (const { mixed, added } of mixes.get(source) ?? []) copy(mixed, added);
}

// Base classes come first, so overrides in their subclasses win
function copy(mixed: Class, added: readonly Class[]) {
  for (const source of added) {
    const { constructor: _, ...members } = Object.getOwnPropertyDescriptors(source.prototype);
    Object.defineProperties(mixed.prototype, members);
  }
}

function hasInstance(this: Class, value: unknown): boolean {
  const isInstance = Function.prototype[Symbol.hasInstance];
  if (isInstance.call(this, value)) return true;
  return mixes.get(this)?.some(({ mixed }) => isInstance.call(mixed, value)) ?? false;
}
