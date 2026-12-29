import { Injectable, NgModule, provideZoneChangeDetection } from '@angular/core';
import { ServerModule } from '@angular/platform-server';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { NbAuthToken, NbAuthTokenParceler, NbTokenStorage } from '@nebular/auth';
import { AppModule } from './app.module';
import { AppComponent } from './app.component';
import { ToastrModule } from 'ngx-toastr';
import { SvgLoader } from 'angular-svg-icon';
import { Observable, of } from 'rxjs';
import * as fs from 'fs';
import { join } from 'path';

@Injectable()
export class NbServerTokenStorage extends NbTokenStorage {
  constructor(private parceler: NbAuthTokenParceler) {
    super();
  }

  get(): NbAuthToken {
    return this.parceler.unwrap(null);
  }

  set(_token: NbAuthToken): void {}

  clear(): void {}
}

export class SvgServerLoader implements SvgLoader {
  getSvg(url: string): Observable<string> {
    try {
      let cleanUrl = url || '';
      if (cleanUrl.startsWith('http')) {
        const match = cleanUrl.match(/https?:\/\/[^\/]+(\/.*)/);
        if (match) {
          cleanUrl = match[1];
        }
      }

      const assetsIndex = cleanUrl.indexOf('assets/');
      if (assetsIndex !== -1) {
        cleanUrl = cleanUrl.substring(assetsIndex);
      } else {
        cleanUrl = cleanUrl.replace(/^(\.+)?\//, '');
      }

      const candidates = [
        join(process.cwd(), 'src', cleanUrl),
        join(process.cwd(), 'dist/browser', cleanUrl),
      ];
      const filePath = candidates.find((candidate) => fs.existsSync(candidate));

      if (filePath) {
        const svgData = fs.readFileSync(filePath, 'utf8');
        return of(svgData);
      } else {
        console.warn(`[SvgServerLoader] File not found: ${candidates[0]}`);
        return of('');
      }
    } catch (err) {
      console.error(`[SvgServerLoader] Error reading SVG: ${url}`, err);
      return of('');
    }
  }
}

export function svgServerLoaderFactory(): SvgLoader {
  return new SvgServerLoader();
}

@NgModule({
  imports: [
    AppModule,
    ServerModule,
    NoopAnimationsModule,
    ToastrModule.forRoot(),
  ],
  providers: [
    provideZoneChangeDetection(),
    {
      provide: SvgLoader,
      useFactory: svgServerLoaderFactory,
    },
    {
      provide: NbTokenStorage,
      useClass: NbServerTokenStorage,
    },
  ],
  bootstrap: [AppComponent],
})
export class AppServerModule {}
