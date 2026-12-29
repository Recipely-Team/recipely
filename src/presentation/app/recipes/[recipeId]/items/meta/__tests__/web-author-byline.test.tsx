import { WebAuthorByline } from '@presentation/app/recipes/[recipeId]/items/meta/web-author-byline';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

describe('WebAuthorByline', () => {
  it('shows a member recipe author by name, with no verified check', () => {
    const { root } = renderComponent(<WebAuthorByline author={{ authorName: 'Ayşe Şef', recipeCount: 3, isOwner: false }} />);

    expect(textContent(root)).toContain('Ayşe Şef');
    expect(root.findAll((n) => n.props['accessibilityLabel'] === t().creators.verified)).toHaveLength(0);
  });

  it('shows Recipely Kitchen with a verified check instead of the author name', () => {
    const { root } = renderComponent(<WebAuthorByline author={{ authorName: 'Ignored', recipeCount: 0, isOwner: false, isKitchen: true }} />);

    expect(textContent(root)).toContain(t().recipes.originCuratedDetailLabel);
    expect(textContent(root)).not.toContain('Ignored');
    expect(root.findAll((n) => n.props['accessibilityLabel'] === t().creators.verified)).not.toHaveLength(0);
  });
});
