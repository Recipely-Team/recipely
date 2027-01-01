/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockFolder = { exists: true, entries: [] as unknown[] };
jest.mock('expo-file-system', () => ({
  File: class {
    constructor(...[uri, size, modificationTime]: unknown[]) {
      Object.assign(this, { uri, size, modificationTime });
    }
  },
  Paths: { cache: 'cache' },
  Directory: class {
    get exists(): boolean {
      return mockFolder.exists;
    }
    list(): unknown[] {
      return mockFolder.entries;
    }
  },
}));

import * as FileSystem from 'expo-file-system';
import { newestCameraFile } from '@presentation/base/photo-pick/newest-camera-file';

const MockFile = FileSystem.File as unknown as new (uri: string, size: number, writtenAt: number | null) => unknown;

beforeEach(() => {
  mockFolder.exists = true;
  mockFolder.entries = [];
});

describe('newestCameraFile', () => {
  it('gives the picture written after the camera opened, the newest first', () => {
    mockFolder.entries = [new MockFile('a', 9, 120), new MockFile('b', 9, 150), new MockFile('c', 9, 130)];
    expect(newestCameraFile(100)).toBe('b');
  });

  it('never gives the picture of an earlier pick', () => {
    mockFolder.entries = [new MockFile('old', 9, 99), new MockFile('undated', 9, null)];
    expect(newestCameraFile(100)).toBeNull();
  });

  it('reads an empty file as a cancelled shot, and skips folders', () => {
    mockFolder.entries = [new MockFile('empty', 0, 120), { uri: 'folder' }];
    expect(newestCameraFile(100)).toBeNull();
  });

  it('finds nothing before the first picture was ever taken', () => {
    mockFolder.exists = false;
    expect(newestCameraFile(100)).toBeNull();
  });
});
