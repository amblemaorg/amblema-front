import { Component, OnInit, OnChanges } from '@angular/core';
import { OwlOptions } from 'ngx-owl-carousel-o';
import { Input } from '@angular/core';
import { DomSanitizer, SafeStyle } from '@angular/platform-browser';

interface Slide {
  image: string;
  title: string;
  description: string;
}
@Component({
    selector: 'web-cover',
    templateUrl: './cover.component.html',
    styleUrls: ['./cover.component.scss'],
    standalone: false
})
export class CoverComponent implements OnInit, OnChanges {
  @Input() overlayImage;
  @Input() slides: Slide[];
  @Input() titleAsHeading: boolean = false;
  @Input() options: {
    titleBold: boolean;
    sponsorPage: boolean;
    coordinatorPage: boolean;
  };

  sponsorPage: boolean = false;
  coordinatorPage: boolean = false;
  titleBold: boolean = false;
  signosUrl: SafeStyle | null = null;

  customOptions: OwlOptions = {
    autoplay: true,
    loop: true,
    lazyLoad: true,
    mouseDrag: false,
    touchDrag: false,
    pullDrag: false,
    dots: false,
    nav: false,
    navSpeed: 3000,
    responsive: {
      0: {
        items: 1,
      },
    },
  };

  constructor(private sanitizer: DomSanitizer) {}

  private updateSignosUrl(): void {
    this.signosUrl = this.overlayImage
      ? this.sanitizer.bypassSecurityTrustStyle(`url("${this.overlayImage}")`)
      : null;
  }

  ngOnChanges() {
    this.updateSignosUrl();
  }

  ngOnInit() {
    this.updateSignosUrl();
    if (this.options) {
      Object.keys(this.options).map((option) => {
        this[option] = this.options[option];
      });
    }
  }
}
