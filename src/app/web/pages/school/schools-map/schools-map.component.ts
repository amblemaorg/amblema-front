import {
  Component,
  OnInit,
  AfterViewInit,
  ViewChild,
  ElementRef,
  TemplateRef,
} from "@angular/core";
import { Router } from "@angular/router";
import { GlobalService } from "src/app/services/global.service";
import { isNullOrUndefined } from "src/app/services/type-guards";
import { ModalService } from "src/app/services/modal.service";
import { ApiWebContentService } from "src/app/services/web/api-web-content.service";
import { WebContentService } from "src/app/services/web/web-content.service";
import { environment } from "src/environments/environment";
import { Store, Select } from "@ngxs/store";
import { HttpClient } from "@angular/common/http";
import { SetIsLoadingPage } from "src/app/store/actions/web/web.actions";
import { WebState } from "../../../../store/states/web/web.state";
import { Observable } from "rxjs";
import { GoogleMapsLoaderService } from "src/app/services/web/google-maps-loader.service";
const DISMISS = "0";
const ACCEPT = "1";

@Component({
    selector: "web-schools-map",
    templateUrl: "./schools-map.component.html",
    styleUrls: ["./schools-map.component.scss"],
    standalone: false
})
export class SchoolsMapComponent implements AfterViewInit, OnInit {
  @ViewChild("content", { read: TemplateRef, static: false })
  modal: TemplateRef<any>;
  @ViewChild("mapWrapper", { read: ElementRef, static: false })
  gmap: ElementRef;

  @Select(WebState.getIsLoadingSchoolMarkers) isItLoading$: Observable<any>;

  map: google.maps.Map;
  lat = 8.14893; // Venezuela's middle latitude
  lng = -66.831185; // Venezuela's middle longitude
  // google.maps se carga bajo demanda: coordenadas y opciones se crean al resolver mapsReady
  coordinates: google.maps.LatLng;
  mapOptions: google.maps.MapOptions;
  private mapsReady: Promise<void>;

  schoolsList;
  SCHOOLS_PATH = "schoolspage";
  schoolService: WebContentService;

  searchInputValue = "";

  constructor(
    private router: Router,
    private globalService: GlobalService,
    private modalService: ModalService,
    private http: HttpClient,
    private store: Store,
    private mapsLoader: GoogleMapsLoaderService
  ) {
    this.mapsReady = this.mapsLoader.load().then(() => {
      this.coordinates = new google.maps.LatLng(this.lat, this.lng);
      this.mapOptions = { center: this.coordinates, zoom: 7 };
    });
  }

  ngAfterViewInit() {
    this.mapsReady.then(() => this.mapInitializer());
    if (this.hadNotAcceptedModal()) {
      this.open(this.modal);
    }
  }

  ngOnInit() {
    this.setApiService();
    this.getSchoolsPageData();
  }

  hadNotAcceptedModal(): boolean {
    if (this.globalService.isBrowser) {
      const acceptedModal = sessionStorage.getItem("accepted-school-modal");
      return isNullOrUndefined(acceptedModal) || acceptedModal == DISMISS;
    }
    return true;
  }

  open(content: TemplateRef<any>) {
    this.modalService.openModal(content).result.then(
      (result) => {
        if (this.globalService.isBrowser) {
          sessionStorage.setItem("accepted-school-modal", ACCEPT);
        }
      },
      (reason) => {
        if (this.globalService.isBrowser) {
          sessionStorage.setItem("accepted-school-modal", DISMISS);
        }
      }
    );
  }

  mapInitializer(mapOptions = this.mapOptions) {
    this.map = new google.maps.Map(this.gmap.nativeElement, mapOptions);
  }

  loadAllMarkers(coordinates?: google.maps.LatLng) {
    this.schoolsList.map((schoolData) => {
      const position = new google.maps.LatLng(schoolData.lat, schoolData.lng);
      const isSelected = coordinates && coordinates.equals(position);
      const size = isSelected ? 60 : 40;
      const r = size / 2;
      const h = size * 1.4; // Height of the whole pin

      // Pin shape: circle at the top and a triangle tip at the bottom
      const pinPath = `M ${r} ${h} L ${r - r * 0.4} ${r + r * 0.8} A ${r} ${r} 0 1 1 ${r + r * 0.4} ${r + r * 0.8} Z`;

      // 1. Background Marker (The pin shape)
      new google.maps.Marker({
        map: this.map,
        position: position,
        icon: {
          path: pinPath,
          fillColor: isSelected ? "#00809a" : "white",
          fillOpacity: 1,
          strokeColor: "#81b03e",
          strokeWeight: 1.5,
          scale: 1,
          anchor: new google.maps.Point(r, h),
        },
        clickable: false,
        zIndex: isSelected ? 99 : 1,
      });

      // 2. Foreground Marker (The school logo icon)
      const marker = new google.maps.Marker({
        map: this.map,
        position: position,
        icon: {
          url: "assets/images/markup.webp",
          scaledSize: new google.maps.Size(size * 0.7, size * 0.7),
          anchor: new google.maps.Point(size * 0.35, size * 1.3), // Perfectly centered in the circle
        },
        title: schoolData.name, // Hover tooltip
        zIndex: isSelected ? 100 : 2,
      });

      marker.addListener("click", () => {
        this.router.navigate(["escuelas/" + schoolData.slug]);
      });

      marker.setMap(this.map);
    });
  }

  setApiService() {
    const service = new ApiWebContentService(this.http);
    service.setBaseUrl(environment.baseUrl);
    service.setResourcePath(this.SCHOOLS_PATH);
    this.schoolService = service;
  }

  getSchoolsPageData() {
    this.store.dispatch([new SetIsLoadingPage("true")]);
    this.schoolService.getWebContent().subscribe((data) => {
      this.schoolsList = data.records.map((school) => {
        return {
          slug: school.slug,
          name: school.name,
          lat: school.coordinate.latitude,
          lng: school.coordinate.longitude,
          state: school.addressState.name,
        };
      });
      // Se encola después de mapInitializer (registrado antes en ngAfterViewInit)
      this.mapsReady.then(() => this.loadAllMarkers());
      this.store.dispatch([new SetIsLoadingPage("false")]);
    });
  }

  zoomTo(lat: number, lng: number) {
    if (!this.map) {
      return;
    }
    const coordinates = new google.maps.LatLng(lat, lng);
    const mapOptions: google.maps.MapOptions = {
      center: coordinates,
      zoom: 12,
    };

    this.mapInitializer(mapOptions);
    this.loadAllMarkers(coordinates);
  }

  isZoomIt(school) {
    if (!this.map) {
      return false;
    }
    const { lat, lng } = school;
    const coordinates = new google.maps.LatLng(lat, lng);

    return coordinates.equals(this.map.getCenter());
  }
}
