import { isString } from '@core/guards/type-guards';
import type { ReactTestInstance } from 'react-test-renderer';

/**
 * Calls the handler prop `name` on a rendered node with `args`, failing the test loudly when the
 * node has no such handler (so a typo cannot turn a test into a silent no-op).
 */
export const callProp = (node: ReactTestInstance, name: string, ...args: unknown[]): unknown => {
  const handler: unknown = node.props[name];
  if (typeof handler !== 'function') throw new Error(`node has no "${name}" handler`);
  return (handler as (...a: unknown[]) => unknown)(...args);
};

/** Whether `node` is a host element (`View`, `Text`…) rather than a composite component. */
export const isHostNode = (node: ReactTestInstance): boolean => isString(node.type);
