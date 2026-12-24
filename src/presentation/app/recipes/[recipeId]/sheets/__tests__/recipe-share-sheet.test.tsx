/** The share dialog's link row: copying puts the link on the clipboard and says so for a moment. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));
jest.mock('@presentation/app/recipes/[recipeId]/sheets/share-channels', () => ({ ShareChannels: (): null => null }));

import * as Clipboard from 'expo-clipboard';
import { act } from 'react-test-renderer';
import { RecipeShareSheet } from '@presentation/app/recipes/[recipeId]/sheets/recipe-share-sheet';
import { pressByLabel, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const URL = 'https://recipely.net/recipes/r1';
const COPIED_RESET_MS = 1800;

const mount = (overrides: { cuisine?: string; imageUrl?: string } = {}): ReturnType<typeof renderComponent> =>
  renderComponent(
    <RecipeShareSheet visible onClose={jest.fn()} recipeName="Menemen" url={URL} totalMinutes={20} servings={4} ingredients={['3 eggs']} {...overrides} />,
  );

describe('RecipeShareSheet', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.mocked(Clipboard.setStringAsync).mockClear();
    jest.mocked(Clipboard.setStringAsync).mockResolvedValue(true);
  });
  afterEach(() => jest.useRealTimers());

  it('shows the recipe name, its cuisine and the link', () => {
    const { root } = mount({ cuisine: 'Turkish' });

    expect(textContent(root)).toEqual(expect.arrayContaining(['Menemen', 'Turkish', URL]));
  });

  it('shows a photo thumbnail when the recipe has one and a plain placeholder when not', () => {
    const withPhoto = mount({ imageUrl: 'https://img.example/m.jpg' });
    const without = mount();

    expect(withPhoto.root.findAll((n) => n.props['accessibilityRole'] === 'image' && n.props['accessibilityLabel'] === 'Menemen')).not.toHaveLength(0);
    expect(without.root.findAll((n) => n.props['accessibilityRole'] === 'image')).toHaveLength(0);
  });

  it('copies the link, confirms it, and goes back to Copy after a moment', async () => {
    const { root } = mount();

    await act(async () => pressByLabel(root, t().recipes.shareCopy));
    expect(Clipboard.setStringAsync).toHaveBeenCalledWith(URL);
    expect(root.findAll((n) => n.props['accessibilityLabel'] === t().recipes.shareCopied)).not.toHaveLength(0);

    act(() => jest.advanceTimersByTime(COPIED_RESET_MS));
    expect(root.findAll((n) => n.props['accessibilityLabel'] === t().recipes.shareCopy)).not.toHaveLength(0);
  });

  it('restarts the confirmation when copied twice in a row', async () => {
    const { root } = mount();

    await act(async () => pressByLabel(root, t().recipes.shareCopy));
    act(() => jest.advanceTimersByTime(COPIED_RESET_MS - 1));
    await act(async () => pressByLabel(root, t().recipes.shareCopied));
    act(() => jest.advanceTimersByTime(COPIED_RESET_MS - 1));

    expect(root.findAll((n) => n.props['accessibilityLabel'] === t().recipes.shareCopied)).not.toHaveLength(0);
    act(() => jest.advanceTimersByTime(1));
    expect(root.findAll((n) => n.props['accessibilityLabel'] === t().recipes.shareCopy)).not.toHaveLength(0);
  });

  it('does not claim success when the clipboard refuses', async () => {
    jest.mocked(Clipboard.setStringAsync).mockRejectedValue(new Error('denied'));
    const { root } = mount();

    await act(async () => pressByLabel(root, t().recipes.shareCopy));

    expect(root.findAll((n) => n.props['accessibilityLabel'] === t().recipes.shareCopied)).toHaveLength(0);
  });
});
