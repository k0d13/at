type Class<Instance extends object = object> = abstract new (...args: any[]) => Instance;

// The classes made by mixing in each class, for instanceof
const mixes = new WeakMap<Class, Class[]>();

// Extends the first class, and gives it what the second has too. Only the first is constructed, so
// the second can have getters and methods, but no fields or constructor of its own
export function Mixin<First extends Class, Second extends object>(
  first: First,
  second: Class<Second>,
) {
  abstract class Mixed extends first {}

  // The second and what it extends, up to where the two meet
  const added: Class[] = [];
  let current: Class = second;
  while (current !== first && !Object.prototype.isPrototypeOf.call(current, first)) {
    added.unshift(current);
    current = Object.getPrototypeOf(current);
  }

  for (const source of added) {
    const { constructor: _, ...members } = Object.getOwnPropertyDescriptors(source.prototype);
    Object.defineProperties(Mixed.prototype, members);

    mixes.set(source, [...(mixes.get(source) ?? []), Mixed]);
    Object.defineProperty(source, Symbol.hasInstance, { value: hasInstance, configurable: true });
  }

  // The first keeps its type parameters
  return Mixed as unknown as First & Class<Second>;
}

function hasInstance(this: Class, value: unknown): boolean {
  const isInstance = Function.prototype[Symbol.hasInstance];
  if (isInstance.call(this, value)) return true;
  return mixes.get(this)?.some((mixed) => isInstance.call(mixed, value)) ?? false;
}
