import { Component, ViewEncapsulation } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
declare let gtag: Function;

@Component({
    selector: 'app-root',
    template: ` <router-outlet></router-outlet> `,
    styleUrls: ['./app.component.scss'],
    encapsulation: ViewEncapsulation.None,
    standalone: false
})
export class AppComponent {
  title = 'amblema-web';
  constructor(private router: Router) {
    router.events.subscribe((event) => {
      if (event instanceof NavigationEnd && typeof gtag === 'function') {
        gtag('config', 'UA-159331906-1', {
          // El token del enlace de coevaluación es una credencial: no enviarlo a Analytics
          page_path: event.urlAfterRedirects.replace(/^\/coevaluacion\/[^/?#]+/, '/coevaluacion/:token'),
        });
      }
    });
  }
}
