import { act, StrictMode, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { useSaveOnLeave, useSnapshot } from './use-snapshot';

/** Just enough of a page for components that draw nothing. */
const page = () => {
  const node = {
    nodeType: 1,
    nodeName: 'DIV',
    tagName: 'DIV',
    namespaceURI: 'http://www.w3.org/1999/xhtml',
    textContent: '',
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  return { ...node, ownerDocument: { ...node, nodeType: 9, activeElement: null } };
};

beforeEach(() => {
  vi.stubGlobal('window', {
    addEventListener: () => {},
    removeEventListener: () => {},
    HTMLIFrameElement: class {},
  });
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
});
afterEach(() => void vi.unstubAllGlobals());

let metres = 0;
function Play({ registerSnapshot }: { registerSnapshot: (read: (() => number) | null) => void }) {
  const world = useRef<number | null>(null);
  useEffect(() => {
    world.current = 5;
    return () => {
      world.current = null;
    };
  }, []);
  useSnapshot({ registerSnapshot }, () => (world.current === null ? 0 : world.current + metres));
  return null;
}

function Session({ save }: { save: (value: number) => void }) {
  const read = useRef<(() => number) | null>(null);
  useSaveOnLeave(() => {
    if (read.current) save(read.current());
  });
  return <Play registerSnapshot={(next) => void (read.current = next)} />;
}

it.each([false, true])('saves the world when the page goes away, strict: %s', async (strict) => {
  metres = 0;
  const save = vi.fn();
  const root = createRoot(page() as unknown as Element);
  const session = <Session save={save} />;
  await act(async () => root.render(strict ? <StrictMode>{session}</StrictMode> : session));
  // React runs the effects twice in development, that must not save an empty world.
  expect(save.mock.calls).toEqual(strict ? [[5]] : []);
  metres = 13;
  await act(async () => root.unmount());
  expect(save).toHaveBeenLastCalledWith(18);
});
