/**
 * The symptom: on the Mac and on tablets the loading blocks looked flat, and on
 * a phone the right side of every card never shimmered. The band travelled a
 * fixed −120 → +120 px whatever the block's width.
 */
import { shimmerBand } from '@presentation/base/widgets/loading/shimmer-band';

describe('the shimmer crosses the whole block at every width', () => {
  it.each([[360], [800], [1200]])('starts fully left and ends fully right of a %i px block', (width) => {
    const start = shimmerBand(0, width);
    const end = shimmerBand(1, width);
    expect(start.left + start.band).toBeLessThanOrEqual(0);
    expect(end.left).toBeGreaterThanOrEqual(width);
  });

  it('widens the band on a wide block so it still reads as a sweep', () => {
    expect(shimmerBand(0, 1200).band).toBeGreaterThan(shimmerBand(0, 200).band);
  });
});
