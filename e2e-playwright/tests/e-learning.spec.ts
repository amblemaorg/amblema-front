import { expect, test } from './fixtures';
import { capture, openPrivate } from './private';

// Logged-in coordinator (storage state of the `setup` project): read-only navigation. The first
// learning module of the seed carries a two-slide gallery (one local image and one YouTube video,
// added by `seed_qa.py --with-webcontent`), so this page exercises both the jQuery carousel and
// the iframe built by `EmbedVideoService`/`getEmbedVideo`.

/** YouTube id of the video seeded in the first module (11 chars, as the component's regex needs). */
const VIDEO_ID = 'QAvideo0001';
const VIDEO_SRC = `https://www.youtube.com/embed/${VIDEO_ID}?enablejsapi=1&rel=0&modestbranding=1&iv_load_policy=3&playsinline=1`;

test.describe('private area: e-learning', () => {
  test('module detail: image and video gallery', async ({ page }) => {
    // The steps page dispatches `UpdateModulesTotal`, which fills the NGXS `moduleinfo` state
    // persisted in localStorage. A direct load of `module-detail` then fetches the module by id
    // with `getMod()` because `getSelectedModule()` is empty on a fresh page.
    await openPrivate(page, '/previous-steps', 'Pasos para formar parte de AmbLeMa');
    const moduleId = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem('moduleinfo') ?? '{}');
      return (state.modules ?? [])[0]?.id as string | undefined;
    });
    expect(moduleId, 'first learning module of the seed in the NGXS state').toBeTruthy();

    await openPrivate(page, `/previous-steps/module-detail/${moduleId}`, 'Método AmbLeMa');
    await expect(page).toHaveURL(/\/previous-steps\/module-detail\//);

    // `imgvid` comes from `moduleInfo.slider`; the local image is slide 1, the video is slide 2.
    // The jQuery carousel clones the slides, so assert presence and the exact embed URL rather
    // than an exact count. Only the active slide's description is displayed (the others are
    // `display:none`), so check the video's caption in the DOM instead of its visibility.
    const image = page.locator('.gallery .slide-wrapper img[src*="olimpiadas.webp"]');
    await expect(image).not.toHaveCount(0);
    const iframe = page.locator('.gallery .video-container iframe');
    await expect(iframe).not.toHaveCount(0);
    await expect(iframe.first()).toHaveAttribute('src', VIDEO_SRC);
    await expect(page.locator('.image-desc', { hasText: 'Presentación del método AmbLeMa' })).not.toHaveCount(0);

    await capture(page, 'module-detail.png');
  });
});
