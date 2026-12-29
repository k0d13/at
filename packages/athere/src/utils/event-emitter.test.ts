import { describe, expect, it, vi } from 'vitest';
import { EventEmitter } from './event-emitter.js';

const create = () => new EventEmitter<{ tick: [count: number] }>();

describe('EventEmitter', () => {
  it('waits for every listener', async () => {
    const events = create();
    let done = false;
    events.on('tick', async () => {
      await new Promise((resolve) => setTimeout(resolve, 5));
      done = true;
    });

    await events.emit('tick', 1);

    expect(done).toBe(true);
  });

  it('calls a once listener for one event only', async () => {
    const events = create();
    const listener = vi.fn();
    events.once('tick', listener);

    await Promise.all([events.emit('tick', 1), events.emit('tick', 2)]);

    expect(listener.mock.calls).toEqual([[1]]);
    expect(events.listenerCount('tick')).toBe(0);
  });

  it('runs the rest when one throws, then throws what it did', async () => {
    const events = create();
    const error = new Error('Oops');
    const listener = vi.fn();
    events.on('tick', () => {
      throw error;
    });
    events.on('tick', listener);

    await expect(events.emit('tick', 1)).rejects.toBe(error);
    expect(listener).toHaveBeenCalledOnce();
  });

  it('throws them all together when several do', async () => {
    const events = create();
    events.on('tick', () => Promise.reject(new Error('One')));
    events.on('tick', () => Promise.reject(new Error('Two')));

    await expect(events.emit('tick', 1)).rejects.toBeInstanceOf(AggregateError);
  });
});
