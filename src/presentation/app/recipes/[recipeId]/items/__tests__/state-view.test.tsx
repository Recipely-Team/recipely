/** The recipe page's state router: skeleton while loading, a way out on every error, content when ready. */
import { Text } from 'react-native';
import { NetworkFailure, NotFoundFailure } from '@core/failure';
import { StateView } from '@presentation/app/recipes/[recipeId]/items/state-view';
import { StateViewStatus } from '@presentation/app/recipes/[recipeId]/model/state-view-status';
import { DetailSkeleton } from '@presentation/app/recipes/[recipeId]/items/detail-skeleton';
import { pressByLabel, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

describe('StateView', () => {
  it('draws the loading skeleton and none of the content', () => {
    const { root } = renderComponent(
      <StateView status={StateViewStatus.Loading}>
        <Text>Recipe body</Text>
      </StateView>,
    );

    expect(root.findAllByType(DetailSkeleton)).toHaveLength(1);
    expect(textContent(root)).not.toContain('Recipe body');
  });

  it('renders its children once the recipe is ready', () => {
    const { root } = renderComponent(
      <StateView status={StateViewStatus.Content}>
        <Text>Recipe body</Text>
      </StateView>,
    );

    expect(textContent(root)).toEqual(['Recipe body']);
  });

  it('offers Try again for a failure that can succeed, and retries on tap', () => {
    const onRetry = jest.fn();
    const { root } = renderComponent(<StateView status={StateViewStatus.Error} failure={new NetworkFailure('offline')} onRetry={onRetry} />);

    pressByLabel(root, t().errors.retry);

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('labels the retry with the caller own wording and shows the diagnostic code', () => {
    const { root } = renderComponent(
      <StateView status={StateViewStatus.Error} failure={new NetworkFailure('offline')} onRetry={jest.fn()} retryLabel="Reload recipe" code="E-17" />,
    );

    expect(textContent(root)).toEqual(expect.arrayContaining(['Reload recipe', 'E-17']));
  });

  it('falls back to an unknown failure when the page gives none', () => {
    const { root } = renderComponent(<StateView status={StateViewStatus.Error} onRetry={jest.fn()} />);

    expect(textContent(root)).toContain(t().errors.retry);
  });

  // An old shared link to a deleted recipe can never load: retry was a dead end.
  it('promotes the secondary action and drops Try again for a recipe that is gone', () => {
    const onRetry = jest.fn();
    const onSecondary = jest.fn();
    const { root } = renderComponent(
      <StateView status={StateViewStatus.Error} failure={new NotFoundFailure('gone')} onRetry={onRetry} onSecondary={onSecondary} secondaryLabel="Browse recipes" />,
    );

    expect(textContent(root)).not.toContain(t().errors.retry);
    pressByLabel(root, 'Browse recipes');
    expect(onSecondary).toHaveBeenCalledTimes(1);
    expect(onRetry).not.toHaveBeenCalled();
  });

  it('keeps Try again as primary and the way out as secondary for other failures', () => {
    const { root } = renderComponent(
      <StateView status={StateViewStatus.Error} failure={new NetworkFailure('offline')} onRetry={jest.fn()} onSecondary={jest.fn()} secondaryLabel="Browse recipes" />,
    );

    expect(textContent(root)).toEqual(expect.arrayContaining([t().errors.retry, 'Browse recipes']));
  });

  it('shows no action at all on an error with neither retry nor way out', () => {
    const { root } = renderComponent(<StateView status={StateViewStatus.Error} failure={new NetworkFailure('offline')} />);

    expect(textContent(root)).not.toContain(t().errors.retry);
  });

  it('shows the empty state with the caller copy, or the generic one without', () => {
    const custom = renderComponent(<StateView status={StateViewStatus.Empty} emptyTitle="Nothing here" emptyMessage="Add one" onRetry={jest.fn()} retryLabel="Refresh" />);
    const plain = renderComponent(<StateView status={StateViewStatus.Empty} onRetry={jest.fn()} />);
    const noAction = renderComponent(<StateView status={StateViewStatus.Empty} />);

    expect(textContent(custom.root)).toEqual(expect.arrayContaining(['Nothing here', 'Add one', 'Refresh']));
    expect(textContent(plain.root)).toEqual(expect.arrayContaining([t().common.empty, t().common.retry]));
    expect(textContent(noAction.root)).not.toContain(t().common.retry);
  });
});
