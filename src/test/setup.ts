import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Node 26 exposes an unbacked globalThis.localStorage getter unless --localstorage-file is passed.
function ensureWorkingStorage() {
  if (typeof window === 'undefined') {
    return;
  }
  const existing = Object.getOwnPropertyDescriptor(window, 'localStorage')?.value as
    | Storage
    | undefined;
  if (existing && typeof existing.getItem === 'function') {
    return;
  }

  const store = new Map<string, string>();
  const memoryStorage: Storage = {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(String(key)) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(String(key));
    },
    setItem: (key: string, value: string) => {
      store.set(String(key), String(value));
    },
  };

  Object.defineProperty(window, 'localStorage', {
    value: memoryStorage,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, 'localStorage', {
    value: memoryStorage,
    configurable: true,
    writable: true,
  });
}

ensureWorkingStorage();

afterEach(() => {
  cleanup();
});
