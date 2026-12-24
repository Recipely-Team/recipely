import { renderComponent } from '@presentation/base/test-support/render-component';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { RuleThumb } from '@presentation/app/automations/shared/items/rule-thumb';
import { RecipeImage } from '@presentation/base/widgets/media/recipe-image';

describe('RuleThumb', () => {
  it('draws the Instagram tile at the requested size when the post has no cover', () => {
    const { root } = renderComponent(<RuleThumb uri={null} size={48} />);

    expect(root.findAll((n) => n.props['name'] === 'logo-instagram').length).toBeGreaterThan(0);
    expect(root.findAllByType(RecipeImage)).toHaveLength(0);
    const tile = root.find((n) => flatStyle(n.props['style']).width === 48);
    expect(flatStyle(tile.props['style']).height).toBe(48);
  });

  it('shows the post cover, without the Instagram glyph, when there is one', () => {
    const { root } = renderComponent(<RuleThumb uri="https://cdn.example.com/p.jpg" size={56} />);

    expect(root.findByType(RecipeImage).props['uri']).toBe('https://cdn.example.com/p.jpg');
    expect(root.findAll((n) => n.props['name'] === 'logo-instagram')).toHaveLength(0);
    expect(flatStyle(root.find((n) => flatStyle(n.props['style']).width === 56).props['style']).height).toBe(56);
  });
});
