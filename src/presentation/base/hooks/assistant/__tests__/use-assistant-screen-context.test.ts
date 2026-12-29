/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
let mockPathname = '/recipes';
jest.mock('expo-router', () => ({ usePathname: () => mockPathname }));

import { renderAssistantHook } from '@presentation/base/test-support/render-assistant-hook';
import { useAssistantScreenContext } from '@presentation/base/hooks/assistant/use-assistant-screen-context';

describe('useAssistantScreenContext', () => {
  it('tells the assistant which page the user is on', () => {
    mockPathname = '/recipes';

    const { registry } = renderAssistantHook(useAssistantScreenContext);

    expect(registry.screenContext).toBe('screen=/recipes');
  });

  it('follows the user to the next page', () => {
    mockPathname = '/recipes';
    const { registry, rerender } = renderAssistantHook(useAssistantScreenContext);

    mockPathname = '/diary';
    rerender();

    expect(registry.screenContext).toBe('screen=/diary');
  });
});
