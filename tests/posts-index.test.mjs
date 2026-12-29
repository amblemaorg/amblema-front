import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { updatePostsIndex } from '../src/app/web/pages/blog/blog-archive/posts-index.helper.ts';

function createNumericArray(count) {
  return Array.from({ length: count }, (_, i) => i + 1);
}

describe('updatePostsIndex', () => {
  it('increases indices when new posts are added (200 -> 220)', () => {
    const index = createNumericArray(200);
    updatePostsIndex(index, 220);
    assert.equal(index.length, 220);
    assert.equal(index[index.length - 1], 220);
  });

  it('decreases indices when old posts are removed (200 -> 180)', () => {
    const index = createNumericArray(200);
    updatePostsIndex(index, 180);
    assert.equal(index.length, 180);
    assert.equal(index[index.length - 1], 180);
  });

  it('empties indices when there are no posts (200 -> 0)', () => {
    const index = createNumericArray(200);
    updatePostsIndex(index, 0);
    assert.equal(index.length, 0);
    assert.equal(index[index.length - 1], undefined);
  });
});
