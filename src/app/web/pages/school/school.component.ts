import { Component, OnInit, AfterViewInit, OnDestroy } from "@angular/core";
import { METADATA, toSeoPage } from "../../web-pages-metadata";
import { SeoService, ORGANIZATION_SCHEMA, SITE_URL } from "src/app/services/seo.service";
import { GlobalService } from "src/app/services/global.service";
import { Store } from "@ngxs/store";
import { Router } from "@angular/router";
import { SetIsLoadingPage } from "src/app/store/actions/web/web.actions";

@Component({
    selector: "app-school",
    templateUrl: "./school.component.html",
    styleUrls: ["./school.component.scss"],
    standalone: false
})
export class SchoolComponent implements OnInit, AfterViewInit, OnDestroy {
  constructor(public globalService: GlobalService, private seo: SeoService, private store: Store, private router: Router) {
    this.seo.setPage(toSeoPage(METADATA.schoolsPage));
    if (!this.isDetail) {
      this.injectSchema();
    }
  }

  // /escuelas/:schoolSlug renderiza la ficha dentro de este componente
  get isDetail(): boolean {
    return this.router.url.split(/[?#]/)[0].split("/").filter(Boolean).length > 1;
  }

  ngOnInit() {}

  ngAfterViewInit() {
    if (this.globalService.isBrowser) {
      setTimeout(() => {
        this.store.dispatch([new SetIsLoadingPage(false)]);
      });
    }
  }

  injectSchema() {
    this.seo.setJsonLd("json-ld-schools-schema", {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      url: `${SITE_URL}/escuelas`,
      inLanguage: "es-VE",
      name: "Escuelas de la red AmbLeMa en Venezuela",
      description:
        "Explora las escuelas de la red AmbLeMa en Venezuela y conoce cómo postular tu plantel para aplicar nuestra herramienta socio-educativa.",
      publisher: ORGANIZATION_SCHEMA,
    });
  }

  ngOnDestroy() {
    this.seo.setJsonLd("json-ld-schools-schema", null);
  }
}
