/**
 * The hero photo's less happy paths: a frame or photo that reports no height,
 * a photo that fails to load, and a recipe whose photo changes under it.
 */

import { useState } from 'react';
import { act } from 'react-test-renderer';
import { View } from 'react-native';
import { Image } from 'expo-image';
import { SmartPhoto } from '@presentation/app/recipes/[recipeId]/items/media/smart-photo';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';

const URL = 'https://cdn.example.com/dish.jpg';
const OTHER_URL = 'https://cdn.example.com/other.jpg';

/** Swaps the photo url in place, the way a recycled list cell receives a new recipe. */
const Swappable = (): React.JSX.Element => {
  const [url, setUrl] = useState(URL);
  return (
    <>
      <View testID="swap" onTouchEnd={() => setUrl(OTHER_URL)} />
      <SmartPhoto url={url} accessibilityLabel="Photo" />
    </>
  );
};

const swapUrl = (rendered: Rendered): void => {
  act(() => (rendered.root.find((n) => n.props['testID'] === 'swap').props['onTouchEnd'] as () => void)());
};

type Rendered = ReturnType<typeof renderComponent>;

const layOut = (rendered: Rendered, layout: { width: number; height: number }): void => {
  const frame = rendered.root.findAllByType(View).find((n) => typeof n.props['onLayout'] === 'function');
  act(() => (frame?.props['onLayout'] as (e: object) => void)({ nativeEvent: { layout } }));
};

const sharp = (rendered: Rendered) => rendered.root.findAllByType(Image).find((n) => typeof n.props['onLoad'] === 'function');

const load = (rendered: Rendered, photo: { width: number; height: number }): void => {
  act(() => (sharp(rendered)?.props['onLoad'] as (e: object) => void)({ source: { ...photo, url: URL, mediaType: null } }));
};

describe('SmartPhoto', () => {
  it('keeps cropping when the frame has not been measured yet (zero height)', () => {
    const rendered = renderComponent(<SmartPhoto url={URL} accessibilityLabel="Photo" />);

    layOut(rendered, { width: 400, height: 0 });
    load(rendered, { width: 1080, height: 1920 });

    expect(rendered.root.findAllByType(Image)).toHaveLength(1);
    expect(sharp(rendered)?.props['contentFit']).toBe('cover');
  });

  it('ignores a decode report with zero height instead of dividing by zero', () => {
    const rendered = renderComponent(<SmartPhoto url={URL} accessibilityLabel="Photo" />);

    layOut(rendered, { width: 400, height: 300 });
    load(rendered, { width: 1080, height: 0 });

    expect(sharp(rendered)?.props['contentFit']).toBe('cover');
  });

  it('shows the no-photo placeholder when the image fails to load', () => {
    const rendered = renderComponent(<SmartPhoto url={URL} accessibilityLabel="Photo" />);

    act(() => (sharp(rendered)?.props['onError'] as () => void)());

    expect(rendered.root.findAllByType(Image)).toHaveLength(0);
    expect(textContent(rendered.root)).toContain('No photo yet');
  });

  it('tries the new photo again after a failed one is replaced', () => {
    const rendered = renderComponent(<Swappable />);
    act(() => (sharp(rendered)?.props['onError'] as () => void)());

    swapUrl(rendered);

    expect(sharp(rendered)?.props['source']).toEqual({ uri: OTHER_URL });
  });

  it('forgets the old photo ratio when the url changes', () => {
    const rendered = renderComponent(<Swappable />);
    layOut(rendered, { width: 400, height: 300 });
    load(rendered, { width: 1080, height: 1920 });
    expect(sharp(rendered)?.props['contentFit']).toBe('contain');

    swapUrl(rendered);

    expect(sharp(rendered)?.props['contentFit']).toBe('cover');
  });
});
