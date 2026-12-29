import { usePathname } from 'expo-router';
import { useAssistantFloatingClearance } from '@presentation/base/hooks/assistant/use-assistant-floating-clearance';
import { controlSizes } from '@presentation/base/theme';
import { RoutePaths } from '@presentation/base/constants';

jest.mock('expo-router', () => ({ usePathname: jest.fn() }));
let mockIsExpanded = false;
jest.mock('@presentation/base/responsive/use-layout', () => ({ useLayout: () => ({ isExpanded: mockIsExpanded }) }));

const useAt = (path: string): number => {
  jest.mocked(usePathname).mockReturnValue(path);
  // Both hooks inside are mocked, so it can be called directly.
  return useAssistantFloatingClearance();
};

describe('useAssistantFloatingClearance', () => {
  it('lifts the assistant off the automation editor so it does not cover Next', () => {
    expect(useAt(RoutePaths.automationEdit)).toBeGreaterThan(0);
  });

  // On a phone the assistant sat on top of cook mode's "Next step".
  it('rests above the step buttons in cook mode on a phone, and stays put where they are a centred column', () => {
    expect(useAt(RoutePaths.recipeCook('r1'))).toBeGreaterThan(controlSizes.fab);
    mockIsExpanded = true;
    expect(useAt(RoutePaths.recipeCook('r1'))).toBe(0);
    mockIsExpanded = false;
  });

  it('leaves an ordinary screen alone', () => {
    expect(useAt(RoutePaths.automations)).toBe(0);
  });
});
