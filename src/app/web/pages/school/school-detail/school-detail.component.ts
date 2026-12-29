import {
  Component,
  OnInit,
  ViewChild,
  ElementRef,
  AfterViewInit,
  HostListener,
  NgZone,
  OnDestroy,
  Inject,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { SchoolService } from 'src/app/services/web/school.service';
import { ActivatedRoute, Router, NavigationEnd } from '@angular/router';
import { CarouselComponent, OwlOptions } from 'ngx-owl-carousel-o';
import { ChartService } from 'src/app/services/web/chart.service';
import { GlobalService } from 'src/app/services/global.service';
import { SeoService, ORGANIZATION_SCHEMA, SITE_URL } from "src/app/services/seo.service";
import { METADATA, toSeoPage } from "src/app/web/web-pages-metadata";
import { ApiWebContentService } from 'src/app/services/web/api-web-content.service';
import { WebContentService } from 'src/app/services/web/web-content.service';
import { environment } from 'src/environments/environment';
import { HttpClient } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { Subscription, fromEvent } from 'rxjs';
import { Store } from '@ngxs/store';
import { SetIsLoadingPage } from 'src/app/store/actions/web/web.actions';
import { ChartsSwitcherComponent } from 'src/app/web/shared/charts-switcher/charts-switcher.component';
import {
  faTwitter as twitterIcon,
  faInstagram as instagramIcon,
  faFacebook as facebookIcon,
} from '@fortawesome/free-brands-svg-icons';

@Component({
    selector: 'app-school-detail',
    templateUrl: './school-detail.component.html',
    styleUrls: ['./school-detail.component.scss'],
    standalone: false
})
export class SchoolDetailComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('schoolDetails', { static: false }) schoolSection: ElementRef;
  @ViewChild('symbols', { static: true }) symbols: ElementRef;
  // static: false porque la sección de actividades solo se renderiza si hay actividades.
  @ViewChild('activitiesIndexCarousel', { static: false })
  activitiesIndexCarousel: CarouselComponent;
  @ViewChild('activityImageCarousel', { static: false })
  activityImageCarousel: CarouselComponent;
  @ViewChild('activitiesCarousel', { static: true })
  activitiesCarousel: CarouselComponent;
  @ViewChild('otherSchoolsCarousel', { static: true })
  otherSchoolsCarousel: CarouselComponent;
  @ViewChild('charts', { static: false }) charts: ElementRef;
  @ViewChild('chartTestimonial', { static: false })
  chartTestimonial: ElementRef;
  @ViewChild('chartSwitcher', { static: false })
  chartSwitcher: ChartsSwitcherComponent;
  instagramIcon = instagramIcon;
  twitterIcon = twitterIcon;
  facebookIcon = facebookIcon;

  scrollSubscription: Subscription;
  routerSubscription: Subscription;
  landscape = typeof window !== 'undefined' ? window.innerWidth > window.innerHeight : true;

  ACTIVITIES = {
    WITH_TEACHERS: 'withTeachers',
    SPECIALS: 'specials',
  };
  OLYMPICS = {
    MATH: 'math',
    READING: 'reading',
  };
  selectedActivitiesType = this.ACTIVITIES.SPECIALS;
  selectedOlympics = this.OLYMPICS.MATH;
  activeActivityIndex = 0;

  chartSwitcherOptions = {
    direction: 'column',
    buttonsDescription: 'Medimos el impacto de la aplicación de la Herramienta Educativa en cada escuela',
    charts: [],
  };

  carouselOptions: OwlOptions = {
    autoplay: false,
    loop: true,
    mouseDrag: true,
    touchDrag: true,
    pullDrag: false,
    dots: false,
    nav: true,
    navText: ['', ''],
    navSpeed: 1000,
  };

  schoolImagesOptions: OwlOptions = {
    ...this.carouselOptions,
    responsive: {
      0: {
        items: 1,
      },
    },
  };

  activitiesIndexOptions: OwlOptions = {
    ...this.carouselOptions,
    loop: true,
    skip_validateItems: true,
    responsive: {
      0: {
        items: 1,
      },
      [768]: {
        items: 3,
      },
    },
  };

  activityImagesOptions: OwlOptions = {
    ...this.carouselOptions,
    center: true,
    loop: true,
    nav: false,
    //autoWidth:true,
    responsive: {
      0: {
        items: 3,
      },
      [768]: {
        items: 5,
      },
    },
  };

  teachersOptions: OwlOptions = this.buildTeachersOptions(0);

  activitiesOptions: OwlOptions = {
    ...this.carouselOptions,
    loop: false,
    skip_validateItems: true,
    responsive: {
      0: {
        items: this.landscape ? 3 : 1,
      },
      [768]: {
        items: 3,
      },
      [1024]: {
        items: 4,
      },
    },
  };

  otherSchoolsOptions: OwlOptions = {
    ...this.carouselOptions,
    loop: false,
    skip_validateItems: true,
    mouseDrag: false,
    touchDrag: false,
    nav: false,
    responsive: {
      0: {
        nav: !this.landscape,
        items: this.landscape ? 3 : 1,
      },
      [768]: {
        items: 3,
      },
    },
  };

  school: any = {
    name: '',
    sponsor: '',
    direction: '',
    staff: '',
    coordinator: '',
    enrollment: '',
    images: [],
    mathOlympics: {
      participant: 0,
      enrolled: 0,
      classified: 0,
      goldMedal: 0,
      silverMedal: 0,
      bronzeMedal: 0,
      enrolledNational: 0,
      classifiedNational: 0,
      goldMedalNational: 0,
      silverMedalNational: 0,
      bronzeMedalNational: 0,
    },
    readingOlympics: {
      participant: 0,
      enrolled: 0,
      classified: 0,
      goldMedal: 0,
      silverMedal: 0,
      bronzeMedal: 0,
      enrolledNational: 0,
      classifiedNational: 0,
      goldMedalNational: 0,
      silverMedalNational: 0,
      bronzeMedalNational: 0,
    },
    activities: {
      [this.ACTIVITIES.WITH_TEACHERS]: [],
      [this.ACTIVITIES.SPECIALS]: [],
    },
    activitiesSlider: [],
    testimonials: [],
    nextActivities: [],
    otherSchools: [],
    charts: [],
  };

  SCHOOLS_PATH = 'schoolspage';
  schoolService: WebContentService;
  activeChartIndex: number = 0;
  isBrowser: boolean;
  slug: string;
  pipe = new DatePipe('en-US');
  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private globalService: GlobalService,
    private seo: SeoService,
    private staticSchoolService: SchoolService,
    private chartService: ChartService,
    private zone: NgZone,
    private store: Store,
    private http: HttpClient,
    @Inject(DOCUMENT) private document: any
  ) { }

  ngOnInit() {
    this.isBrowser = this.globalService.isBrowser;
    this.route.paramMap.subscribe((params) => {
      this.slug = params.get('schoolSlug');
      if (this.school && this.school.charts) this.school.charts = [];
      this.setApiService(params.get('schoolSlug'));
      this.getSchoolDetail();
    });

    this.routerSubscription = this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        this.renavigateToTop();
        this.reinitCarousels();
        this.chartSwitcher.switchChart(1);
      }
    });
  }

  ngAfterViewInit() {
    if (this.isBrowser) {
      this.scrollToPage();
      this.subscribeScrollEvent();
    }
  }

  ngOnDestroy() {
    if (this.scrollSubscription) {
      this.scrollSubscription.unsubscribe();
    }

    if (this.routerSubscription) {
      this.routerSubscription.unsubscribe();
    }

    this.seo.setJsonLd("json-ld-school-detail-schema", null);

    // El componente padre (/escuelas) no se vuelve a construir al salir de la ficha
    this.seo.setPage(toSeoPage(METADATA.schoolsPage));
  }

  getSchoolDetail() {
    this.schoolService.getWebContent().subscribe((data) => {
      this.school = {
        name: data.name,
        sponsor: data.sponsor,
        direction: data.address,
        staff: (data.nTeachers ? data.nTeachers : 0) + (data.nAdministrativeStaff ? data.nAdministrativeStaff : 0) + (data.nLaborStaff ? data.nLaborStaff : 0),
        coordinator: data.coordinator,
        enrollment: data.nStudents,
        images: /* data.slider */ null,
        mathOlympics: {
          participant: data.olympicsSummary.participant,
          enrolled: data.olympicsSummary.inscribed,
          classified: data.olympicsSummary.classified,
          goldMedal: data.olympicsSummary.medalsGold,
          silverMedal: data.olympicsSummary.medalsSilver,
          bronzeMedal: data.olympicsSummary.medalsBronze,
          participantRegional: data.olympicsSummary.participantRegional,
          classifiedRegional: data.olympicsSummary.classifiedRegional,
          enrolledNational: data.olympicsSummary.inscribedNational,
          classifiedNational: data.olympicsSummary.classifiedNational,
          goldMedalNational: data.olympicsSummary.medalsGoldNational,
          silverMedalNational: data.olympicsSummary.medalsSilverNational,
          bronzeMedalNational: data.olympicsSummary.medalsBronzeNational,
          description: data.olympicsSummary.description,
        },
        readingOlympics: {
          participant: data.olympicsReadingSummary.participant,
          enrolled: data.olympicsReadingSummary.inscribed,
          classified: data.olympicsReadingSummary.classified,
          goldMedal: data.olympicsReadingSummary.medalsGold,
          silverMedal: data.olympicsReadingSummary.medalsSilver,
          bronzeMedal: data.olympicsReadingSummary.medalsBronze,
          participantRegional: data.olympicsReadingSummary.participantRegional,
          classifiedRegional: data.olympicsReadingSummary.classifiedRegional,
          enrolledNational: data.olympicsReadingSummary.inscribedNational,
          classifiedNational: data.olympicsReadingSummary.classifiedNational,
          goldMedalNational: data.olympicsReadingSummary.medalsGoldNational,
          silverMedalNational: data.olympicsReadingSummary.medalsSilverNational,
          bronzeMedalNational: data.olympicsReadingSummary.medalsBronzeNational,
          description: data.olympicsReadingSummary.description,
        },
        activities: {
          [this.ACTIVITIES.WITH_TEACHERS]: [],
          [this.ACTIVITIES.SPECIALS]: data.activities,
        },
        activitiesSlider: data.activitiesSlider,
        testimonials: data.teachersTestimonials.testimonials.map((testimonial) => {
          testimonial.function = testimonial.position;
          return testimonial;
        }),
        nextActivities: data.nextActivities.reduce((activities, activity) => {
          const [now, actDate] = [new Date(), new Date(activity.date)].map(
            (date_) => date_.toISOString().toLowerCase().split('t')[0],
          );
          const canPush = new Date(actDate) >= new Date(now);
          if (canPush) {
            const theActivity = {
              ...activity,
              title: activity.name,
              date: this.pipe.transform(Date.parse(activity.date), 'd/M/y'),
            };
            activities.push(theActivity);
          }
          return activities;
        }, []),
        otherSchools: data.nearbySchools.map((school) => {
          school.image = school.image ? school.image : './assets/images/profile2.png';
          return school;
        }),
        facebook: data.facebook,
        twitter: data.twitter,
        instagram: data.instagram,
      };
      this.teachersOptions = this.buildTeachersOptions(this.school.testimonials.length);

      // console.log('school', data);

      this.staticSchoolService.getChartsTemplateJSON().subscribe((charts) => {
        this.school.charts = charts.map((chart) => {
          chart.data = data.diagnostics[chart.id];
          return chart;
        });
        this.chartSwitcherOptions.charts = this.chartService.formatChartDataToDrawComponent(this.school.charts);
      });
      setTimeout(() => {
        this.school.images = data.slider;
      });
      this.chartSwitcher && this.chartSwitcher.switchChart(0);
      this.setActiveChart(0);
      const schoolImages = (data.slider || []).map((slide) => slide.image);
      this.preloadImages(schoolImages).then(() => {
        this.store.dispatch([new SetIsLoadingPage(false)]);
      });
      this.setSeo(data);
      this.injectSchema();
    });
  }

  /**
   * Opciones del carrusel de testimonios de docentes.
   * - skip_validateItems: con menos testimonios que `items`, ngx-owl-carousel-o
   *   reduce `items` al número de slides y la card se estira a todo el ancho.
   * - loop solo si hay más testimonios que los visibles; si no, owl clona la
   *   misma card para rellenar huecos.
   */
  private buildTeachersOptions(testimonialsCount: number): OwlOptions {
    const MAX_VISIBLE = 3;
    return {
      ...this.carouselOptions,
      loop: testimonialsCount > MAX_VISIBLE,
      skip_validateItems: true,
      responsive: {
        0: {
          items: 2,
        },
        [768 * 1.3]: {
          items: MAX_VISIBLE,
        },
      },
    };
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

  scrollToPage() {
    if (this.isBrowser) {
      const schoolTopPos = this.schoolSection.nativeElement.offsetTop;
      window.scrollTo(0, schoolTopPos);
    }
  }

  renavigateToTop() {
    this.symbols.nativeElement.classList.remove('animation-finish');
    this.chartTestimonial.nativeElement.classList.remove('animation-finish');
    this.symbols.nativeElement.classList.add('animation-init');
    this.chartTestimonial.nativeElement.classList.add('animation-init');
    this.scrollToPage();
    if (this.isBrowser) {
      setTimeout(() => {
        this.subscribeScrollEvent();
      }, 2100);
    }
  }

  subscribeScrollEvent() {
    if (typeof window !== 'undefined') {
      this.zone.runOutsideAngular(() => {
        this.scrollSubscription = fromEvent(window, 'scroll').subscribe((event) => {
          this.onScroll(event);
        });
      });
    }
  }

  onScroll($event) {
    let scrollPosition = $event.srcElement.children[0].scrollTop + window.innerHeight;
    let symbolsPosition = this.symbols.nativeElement.offsetTop;
    let chartsPosition = this.charts.nativeElement.offsetTop;

    if (symbolsPosition / scrollPosition <= 1) {
      this.symbols.nativeElement.classList.add('animation-finish');
      this.symbols.nativeElement.classList.remove('animation-init');
    }

    if (chartsPosition / scrollPosition <= 0.8) {
      if (this.scrollSubscription) {
        if (this.chartTestimonial) this.scrollSubscription.unsubscribe();
      }
      if (this.chartTestimonial) {
        this.chartTestimonial.nativeElement.classList.add('animation-finish');
        this.chartTestimonial.nativeElement.classList.remove('animation-init');
      }
    }
  }

  setActiveChart(index: number) {
    this.activeChartIndex = index;
  }

  setActivitiesType(type: string) {
    if (this.selectedActivitiesType !== type) {
      this.selectedActivitiesType = type;
      this.setActiveActivity(0);
      this.activitiesIndexOptions = { ...this.activitiesIndexOptions };
    }
  }

  setActiveActivity(index: number) {
    try {
      this.activeActivityIndex = index;
      this.activityImagesOptions = { ...this.activityImagesOptions };
    } catch (error) {
      console.error(error);
    }
  }

  setApiService(slug) {
    const service = new ApiWebContentService(this.http);
    service.setBaseUrl(environment.baseUrl);
    service.setResourcePath(`${this.SCHOOLS_PATH}/${slug}`);
    this.schoolService = service;
  }

  @HostListener('window:resize', [''])
  onResize() {
    this.landscape = window.innerWidth > window.innerHeight;
    if (window.innerWidth >= 768) {
      return;
    }
    const activitiesIndexItems = this.landscape ? 5 : 2;
    if (this.activitiesIndexOptions.responsive[0].items !== activitiesIndexItems) {
      this.activitiesIndexOptions = {
        ...this.activitiesIndexOptions,
        responsive: {
          ...this.activitiesIndexOptions.responsive,
          0: { items: activitiesIndexItems },
        },
      };
    }
    const activityImagesItems = this.landscape ? 5 : 3;
    if (this.activityImagesOptions.responsive[0].items !== activityImagesItems) {
      this.activityImagesOptions = {
        ...this.activityImagesOptions,
        responsive: {
          ...this.activityImagesOptions.responsive,
          0: { items: activityImagesItems },
        },
      };
    }
    const activitiesItems = this.landscape ? 3 : 1;
    if (this.activitiesOptions.responsive[0].items !== activitiesItems) {
      this.activitiesOptions = {
        ...this.activitiesOptions,
        responsive: {
          ...this.activitiesOptions.responsive,
          0: { items: activitiesItems },
        },
      };
    }
    const otherSchoolsItems = this.landscape ? 3 : 1;
    const otherSchoolsNav = !this.landscape;
    if (
      this.otherSchoolsOptions.responsive[0].items !== otherSchoolsItems ||
      this.otherSchoolsOptions.responsive[0].nav !== otherSchoolsNav
    ) {
      this.otherSchoolsOptions = {
        ...this.otherSchoolsOptions,
        responsive: {
          ...this.otherSchoolsOptions.responsive,
          0: { nav: otherSchoolsNav, items: otherSchoolsItems },
        },
      };
    }
  }

  reinitCarousels() {
    this.activitiesIndexOptions = { ...this.activitiesIndexOptions };
    this.activityImagesOptions = { ...this.activityImagesOptions };
    this.activitiesOptions = { ...this.activitiesOptions };
    this.otherSchoolsOptions = { ...this.otherSchoolsOptions };
  }

  refreshCarousels() {
    this.reinitCarousels();
  }

  setSeo(data: any) {
    if (!data || !data.name) {
      return;
    }
    const cleanName = String(data.name).trim();
    const parts = [`${cleanName}: escuela de la red AmbLeMa`];
    if (data.address) {
      parts[0] += ` en ${String(data.address).trim()}`;
    }
    if (data.nStudents) {
      parts.push(`${data.nStudents} estudiantes`);
    }
    parts.push('Proyectos de Ambiente, Lectura y Matemática, diagnósticos y olimpíadas.');
    const firstImage = (data.slider || []).map((slide) => slide.image).find((image) => !!image);
    this.seo.setPage({
      title: `${cleanName} | Escuelas AmbLeMa`,
      description: parts.join('. '),
      path: `/escuelas/${this.slug}`,
      image: firstImage,
      imageAlt: cleanName,
    });
  }

  injectSchema() {
    if (!this.school || !this.school.name) return;

    const cleanName = String(this.school.name).trim();
    const encodedSlug = encodeURI(decodeURI(this.slug || ""));
    const schema: Record<string, any> = {
      "@context": "https://schema.org",
      "@type": "School",
      name: cleanName,
      url: `${SITE_URL}/escuelas/${encodedSlug}`,
      inLanguage: "es-VE",
      address: {
        "@type": "PostalAddress",
        addressLocality: this.school.direction ? String(this.school.direction).trim() : undefined,
        addressCountry: "VE",
      },
      parentOrganization: {
        "@type": "EducationalOrganization",
        "@id": ORGANIZATION_SCHEMA["@id"],
        name: ORGANIZATION_SCHEMA.name,
        url: ORGANIZATION_SCHEMA.url,
      },
    };
    if (this.school.sponsor) {
      schema.sponsor = {
        "@type": "Organization",
        name: String(this.school.sponsor).trim(),
      };
    }

    this.seo.setJsonLd("json-ld-school-detail-schema", schema);
  }
}
