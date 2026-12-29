import { View } from 'react-native';
import Svg, { Circle, Mask, Path } from 'react-native-svg';
import { CampaignArt } from '@domain/campaigns/campaign-art';
import { CampaignArtLayer } from '@presentation/base/widgets/launch-campaign/campaign-art';
import { CampaignArtFrame, ART_LAYOUTS, ART_VIEW_BOX } from '@presentation/base/widgets/launch-campaign/launch-campaign-geometry';
import { renderComponent } from '@presentation/base/test-support/render-component';

describe('CampaignArtLayer', () => {
  it('draws nothing for the plain art', () => {
    const { root } = renderComponent(<CampaignArtLayer art={CampaignArt.None} frame={CampaignArtFrame.Hero} />);

    expect(root.findAllByType(Circle)).toHaveLength(0);
    expect(root.findAllByType(Path)).toHaveLength(0);
    expect(root.findAllByType(Mask)).toHaveLength(0);
  });

  it('draws a masked crescent plus its stars and dots for the crescent art', () => {
    const { root } = renderComponent(<CampaignArtLayer art={CampaignArt.Crescent} frame={CampaignArtFrame.Splash} />);
    const layout = ART_LAYOUTS[CampaignArt.Crescent][CampaignArtFrame.Splash];

    expect(root.findAllByType(Mask)).toHaveLength(1);
    expect(root.findAllByType(Path)).toHaveLength(layout.stars?.length ?? -1);
    // the cut-out circle + the crescent circle + one per dot
    expect(root.findAllByType(Circle)).toHaveLength(2 + (layout.dots?.length ?? -1));
  });

  it('draws only dots for snow, with no crescent mask or stars', () => {
    const { root } = renderComponent(<CampaignArtLayer art={CampaignArt.Snow} frame={CampaignArtFrame.Hero} />);

    expect(root.findAllByType(Mask)).toHaveLength(0);
    expect(root.findAllByType(Path)).toHaveLength(0);
    expect(root.findAllByType(Circle)).toHaveLength(ART_LAYOUTS[CampaignArt.Snow][CampaignArtFrame.Hero].dots?.length ?? -1);
  });

  it('draws unfilled outline rings for the sun art', () => {
    const { root } = renderComponent(<CampaignArtLayer art={CampaignArt.Sun} frame={CampaignArtFrame.Hero} />);
    const rings = root.findAllByType(Circle).filter((c) => c.props['fill'] === 'none');

    expect(rings).toHaveLength(ART_LAYOUTS[CampaignArt.Sun][CampaignArtFrame.Hero].rings?.length ?? -1);
  });

  it.each(Object.values(CampaignArtFrame))('uses the %s frame view box and hides the art from screen readers', (frame) => {
    const { root } = renderComponent(<CampaignArtLayer art={CampaignArt.Snow} frame={frame} />);

    expect(root.findByType(Svg).props['viewBox']).toBe(ART_VIEW_BOX[frame]);
    const wrapper = root.findAllByType(View).find((n) => n.props['pointerEvents'] === 'none');
    expect(wrapper?.props['importantForAccessibility']).toBe('no-hide-descendants');
  });
});
