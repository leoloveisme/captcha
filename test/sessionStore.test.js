import { afterEach, describe, expect, test } from '@jest/globals';
import { MemoryCaptchaStore } from '../src/store/sessionStore.js';

describe('MemoryCaptchaStore', () => {
  let store;

  afterEach(() => {
    store?.stop();
  });

  test('verifies a correct answer once', () => {
    store = new MemoryCaptchaStore();
    store.create('id-1', 'AB12', 60);

    expect(store.verify('id-1', 'ab12')).toBe(true); // case-insensitive
  });

  test('is single-use: a second verify attempt always fails', () => {
    store = new MemoryCaptchaStore();
    store.create('id-2', 'AB12', 60);

    store.verify('id-2', 'AB12');
    expect(store.verify('id-2', 'AB12')).toBe(false);
  });

  test('rejects a wrong answer and still consumes the session', () => {
    store = new MemoryCaptchaStore();
    store.create('id-3', 'AB12', 60);

    expect(store.verify('id-3', 'wrong')).toBe(false);
    expect(store.verify('id-3', 'AB12')).toBe(false); // already consumed
  });

  test('rejects an unknown session id', () => {
    store = new MemoryCaptchaStore();
    expect(store.verify('does-not-exist', 'AB12')).toBe(false);
  });

  test('rejects an expired session', () => {
    store = new MemoryCaptchaStore();
    store.create('id-4', 'AB12', 0); // ttl 0 => expires immediately

    expect(store.verify('id-4', 'AB12')).toBe(false);
  });
});
