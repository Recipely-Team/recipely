import { campaignInk } from '@presentation/base/utils/campaign-ink';
import { uploadFileMeta } from '@presentation/base/utils/upload-file-meta';
import { formatLabel } from '@presentation/app/recipes/model/format-label';

describe('campaignInk', () => {
  it('picks the darker end of the gradient so text on it keeps its contrast', () => {
    expect(campaignInk('#101010', '#f0f0f0')).toBe('#101010');
    expect(campaignInk('#f0f0f0', '#101010')).toBe('#101010');
  });

  it('keeps the first colour when both are equally dark', () => {
    expect(campaignInk('#222222', '#222222')).toBe('#222222');
  });
});

describe('formatLabel', () => {
  it('turns a snake_case key into capitalised words', () => {
    expect(formatLabel('main_course')).toBe('Main Course');
    expect(formatLabel('dessert')).toBe('Dessert');
  });
});

describe('uploadFileMeta', () => {
  it('names the file from the prefix and suffix and takes the type from the extension', () => {
    expect(uploadFileMeta('file:///a/photo.PNG', 'recipe', '123')).toEqual({ fileName: 'recipe-123.png', mimeType: 'image/png' });
  });

  it('falls back to jpg for an extension too long to trust', () => {
    expect(uploadFileMeta('file:///a/photo.verylongext', 'recipe', '1').fileName).toBe('recipe-1.jpg');
  });

  it('falls back to jpg for a uri that ends in a dot', () => {
    expect(uploadFileMeta('file:///a/photo.', 'recipe', '1').fileName).toBe('recipe-1.jpg');
  });

  it('gives an unknown short extension the default image type', () => {
    const meta = uploadFileMeta('file:///a/photo.xyz', 'recipe', '1');
    expect(meta.fileName).toBe('recipe-1.xyz');
    expect(meta.mimeType).toMatch(/^image\//);
  });
});
