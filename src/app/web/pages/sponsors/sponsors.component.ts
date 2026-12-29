import { Component, OnInit, OnDestroy, HostListener, ViewChild, NgZone, ElementRef, Inject } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { DOCUMENT } from "@angular/common";
import { CarouselComponent, OwlOptions } from "ngx-owl-carousel-o";
import { WebContentService } from "src/app/services/web/web-content.service";
import { ApiWebContentService } from "src/app/services/web/api-web-content.service";
import { StaticWebContentService } from "src/app/services/web/static-web-content.service";
import { SponsorPage } from "../../../models/web/web-sponsor.model";
import { environment } from "src/environments/environment";
import { SPONSOR_CONTENT } from "./sponsor-static-content";
import { Subscription, fromEvent } from "rxjs";
import { GlobalService } from "src/app/services/global.service";
import { METADATA, toSeoPage } from "../../web-pages-metadata";
import { SeoService, ORGANIZATION_SCHEMA, SITE_URL } from "src/app/services/seo.service";
import { SetIsLoadingPage } from "src/app/store/actions/web/web.actions";
import { Store } from "@ngxs/store";


@Component({
    selector: "app-sponsors",
    templateUrl: "./sponsors.component.html",
    styleUrls: ["./sponsors.component.scss"],
    standalone: false
})
export class SponsorsComponent implements OnInit, OnDestroy {
  @ViewChild("sponsorsCarousel", { static: false }) sponsorsCarousel: CarouselComponent;
  @ViewChild("listSteps", { static: true }) listSteps: ElementRef;
  scrollSubscription: Subscription;
  landscape = typeof window !== "undefined" ? window.innerWidth > window.innerHeight : true;

  coverCarouselOptions: OwlOptions = {
    autoplay: true,
    autoplayTimeout: 5000,
    autoplayHoverPause: true,
    autoplaySpeed: 800,
    loop: true,
    mouseDrag: true,
    touchDrag: true,
    pullDrag: false,
    dots: true,
    nav: true,
    navSpeed: 800,
    navText: ["", ""],
    responsive: {
      0: {
        items: 1,
      },
    },
  };

  sponsorsOptions: OwlOptions = {
    autoplay: false,
    loop: false,
    skip_validateItems: true,
    mouseDrag: false,
    touchDrag: false,
    pullDrag: false,
    dots: false,
    nav: true,
    navText: ["", ""],
    navSpeed: 1000,
    responsive: {
      0: {
        items: 2,
      },
      768: {
        items: 3,
      },
      1024: {
        items: 4,
      },
    },
  };

  coverData = {
    options: {
      titleBold: true,
      sponsorPage: true,
    },
    slides: [],
  };
  sponsorsPageData: SponsorPage = {
    backgroundImage: "",
    title: "",
    description: "",
    testimonials: [],
    steps: [],
    sponsors: [],
  };
  stepsList1 = [];
  stepsList2 = [];
  sponsorService: WebContentService;
  SPONSOR_PATH = "webcontent?page=sponsorPage";

  constructor(
    private http: HttpClient,
    private globalService: GlobalService,
    private seo: SeoService,
    private zone: NgZone,
    private store: Store,
    @Inject(DOCUMENT) private document: any
  ) {
    this.seo.setPage(toSeoPage(METADATA.sponsorsPage));
  }

  ngOnInit() {
    //this.setStaticService();
    this.setApiService();
    this.getSponsorsData();
    this.injectSchema();
    if (typeof window !== "undefined") {
      this.zone.runOutsideAngular(() => {
        this.scrollSubscription = fromEvent(window, "scroll").subscribe((event) => {
          this.onScroll(event);
        });
      });
    }
  }

  setStaticService() {
    this.sponsorService = new StaticWebContentService();
    this.sponsorService.setWebContent(SPONSOR_CONTENT);
  }

  setApiService() {
    const service = new ApiWebContentService(this.http);
    service.setBaseUrl(environment.baseUrl);
    service.setResourcePath(this.SPONSOR_PATH);
    this.sponsorService = service;
  }

  getSponsorsData() {
    this.sponsorService.getWebContent().subscribe((data) => {
      const stepsLength = data.sponsorPage.steps.length;
      this.stepsList1 = data.sponsorPage.steps.slice(0, (stepsLength + 1) / 2);
      this.stepsList2 = data.sponsorPage.steps.slice((stepsLength + 1) / 2, stepsLength);
      this.sponsorsPageData = data.sponsorPage;
      this.coverData.slides.push({
        image: this.sponsorsPageData.backgroundImage,
        title: this.sponsorsPageData.title,
        description: this.sponsorsPageData.description,
      });
      const bgImages = [this.sponsorsPageData.backgroundImage];
      this.preloadImages(bgImages).then(() => {
        this.store.dispatch([new SetIsLoadingPage(false)]);
      });
    }, (error) => {
      this.store.dispatch([new SetIsLoadingPage(false)]);
    });
  }

  preloadImages(images: any, timeoutMs: number = 3000): Promise<any> {
    if (typeof window === 'undefined' || typeof Image === 'undefined') {
      return Promise.resolve();
    }
    const flatList: string[] = Array.isArray(images) ? images.reduce((acc, val) => acc.concat(val), []) : [images];
    const validImages = flatList.filter((src) => typeof src === 'string' && !!src);
    if (validImages.length === 0) {
      return Promise.resolve();
    }
    const loadPromise = Promise.all(
      validImages.map((src: string) => {
        return new Promise((resolve) => {
          const img = new Image();
          img.onload = () => resolve(true);
          img.onerror = () => resolve(true);
          img.src = src;
        });
      })
    );
    const timeoutPromise = new Promise((resolve) => setTimeout(resolve, timeoutMs));
    return Promise.race([loadPromise, timeoutPromise]);
  }

  onSponsorClick(url) {
    window.open(url);
  }

  onScroll($event) {
    let scrollPosition = $event.srcElement.children[0].scrollTop; // ScrollTop of HTML element
    let listElementPosition = this.listSteps.nativeElement.offsetTop;
    if (listElementPosition / scrollPosition <= 1.5) {
      if (this.scrollSubscription) {
        this.scrollSubscription.unsubscribe();
      }
      this.listSteps.nativeElement.classList.add("animation-finish");
      this.listSteps.nativeElement.classList.remove("animation-init");
    }
  }

  @HostListener("window:resize", [""])
  onResize() {
    this.landscape = window.innerWidth > window.innerHeight;
    if (window.innerWidth < 768) {
      const nextItems = this.landscape ? 3 : 2;
      if (this.sponsorsOptions.responsive[0].items !== nextItems) {
        this.sponsorsOptions = {
          ...this.sponsorsOptions,
          responsive: {
            ...this.sponsorsOptions.responsive,
            0: {
              items: nextItems,
            },
          },
        };
      }
    }
  }

  injectSchema() {
    const schema = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebPage",
          url: `${SITE_URL}/padrinos`,
          inLanguage: "es-VE",
          name: "Padrinos | AmbLeMa",
          description:
            "Apadrina una escuela pública en Venezuela con AmbLeMa. Empresas, fincas y familias generan inversión social medible en su comunidad.",
          publisher: ORGANIZATION_SCHEMA,
        },
        {
          "@type": "FAQPage",
          mainEntity: [
            {
              "@type": "Question",
              name: "¿Qué es un padrino AmbLeMa?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Un padrino AmbLeMa es una empresa, finca o familia que patrocina la implementación de la herramienta socio-educativa AmbLeMa en una escuela pública de su comunidad en Venezuela.",
              },
            },
            {
              "@type": "Question",
              name: "¿Cómo se apadrina una escuela con AmbLeMa?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Los interesados se postulan a través del portal amblema.org/padrinos, acuerdan con Fundación AmbLeMa la escuela pública a patrocinar y realizan un seguimiento medible de los indicadores de Ambiente, Lectura y Matemática durante el año escolar.",
              },
            },
          ],
        },
      ],
    };

    this.seo.setJsonLd("json-ld-sponsors-schema", schema);
  }

  ngOnDestroy() {
    if (this.scrollSubscription) {
      this.scrollSubscription.unsubscribe();
    }
    this.seo.setJsonLd("json-ld-sponsors-schema", null);
  }
}
