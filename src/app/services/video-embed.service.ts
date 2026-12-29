import { Injectable } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

const YOUTUBE_ID = /^[\w-]{11}$/;
const VIMEO_ID = /^\d+$/;

/**
 * Generates sanitized YouTube and Vimeo embed iframes without ngx-embed-video.
 * Matches the iframe markup of ngx-embed-video 1.0.4 and returns null for any other host.
 */
@Injectable({ providedIn: 'root' })
export class VideoEmbedService {
  constructor(private sanitizer: DomSanitizer) {}

  embed(url: string): SafeHtml | null {
    if (!url) {
      return null;
    }
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      return null;
    }

    const youtubeId = this.detectYoutube(parsed);
    if (youtubeId) {
      return this.sanitizer.bypassSecurityTrustHtml(
        `<iframe src="https://www.youtube.com/embed/${youtubeId}" frameborder="0" allowfullscreen></iframe>`,
      );
    }

    const vimeoId = this.detectVimeo(parsed);
    if (vimeoId) {
      return this.sanitizer.bypassSecurityTrustHtml(
        `<iframe src="https://player.vimeo.com/video/${vimeoId}" frameborder="0" webkitallowfullscreen mozallowfullscreen allowfullscreen></iframe>`,
      );
    }

    return null;
  }

  private detectYoutube(url: URL): string | null {
    const host = url.hostname.toLowerCase();
    let candidate: string | null = null;

    if (host === 'youtube.com' || host.endsWith('.youtube.com')) {
      if (url.pathname.startsWith('/embed/')) {
        candidate = url.pathname.split('/')[2] || null;
      } else {
        candidate = url.searchParams.get('v');
      }
    } else if (host === 'youtu.be') {
      candidate = url.pathname.split('/')[1] || null;
    }

    return candidate && YOUTUBE_ID.test(candidate) ? candidate : null;
  }

  private detectVimeo(url: URL): string | null {
    const host = url.hostname.toLowerCase();
    if (host !== 'vimeo.com' && host !== 'www.vimeo.com') {
      return null;
    }
    const candidate = url.pathname.split('/')[1] || null;
    return candidate && VIMEO_ID.test(candidate) ? candidate : null;
  }
}
