/**
 * Adjusts the 1-based page index array used by JwPaginationComponent to match
 * the total number of blog posts reported by the API.
 */
export function updatePostsIndex(postsIndex: number[], totalNewPosts: number): number[] {
  const totalCurrentPosts = postsIndex.length;
  if (totalCurrentPosts !== totalNewPosts) {
    const postDiff = totalNewPosts - totalCurrentPosts;
    const factor = postDiff / Math.abs(postDiff);
    // Positive factor appends indices; negative factor trims from the end.
    for (let i = totalCurrentPosts * factor; i < totalNewPosts * factor; i++) {
      if (factor > 0) {
        postsIndex.push(i + 1);
      } else {
        postsIndex.splice(i * factor - 1, 1);
      }
    }
  }
  return postsIndex;
}
