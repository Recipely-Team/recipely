/** The placeholder shown while a saved draft loads: it must stay cancellable. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);

import { ResumingView } from '@presentation/app/create-recipe/body/resuming-view';
import { pressByLabel, renderComponent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

describe('ResumingView', () => {
  it('lets the user cancel while the draft is loading', () => {
    const onClose = jest.fn();
    const { root } = renderComponent(<ResumingView hasTopNavigation={false} topInset={20} onClose={onClose} />);

    pressByLabel(root, t().createRecipe.cancel);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('labels the placeholder as loading for screen readers, with and without top navigation', () => {
    for (const hasTopNavigation of [true, false]) {
      const { root } = renderComponent(<ResumingView hasTopNavigation={hasTopNavigation} topInset={20} onClose={jest.fn()} />);

      expect(root.findAll((n) => n.props['accessibilityLabel'] === t().common.loading).length).toBeGreaterThan(0);
    }
  });
});
