import { Component, OnInit, ViewChild, Inject } from '@angular/core';
import { PageBlockComponent, PresentationalBlockComponent } from '../page-block.component';
import { CarouselComponent, OwlOptions } from 'ngx-owl-carousel-o';
import { DOCUMENT } from "@angular/common";
import { GlobalService } from '../../../../services/global.service';
import { NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';
import { toNgbDateStruct } from '../../../../services/ngb-date-config';

@Component({
    selector: 'slider-block',
    templateUrl: './slider-block.component.html',
    styleUrls: ['./slider-block.component.scss'],
    standalone: false
})

export class SliderBlockComponent implements PresentationalBlockComponent, OnInit {
  @ViewChild('owlElement1', { static: false }) owlEl1: CarouselComponent;
  @ViewChild('owlElement2', { static: false }) owlEl2: CarouselComponent;
  @ViewChild('owlElement3', { static: false }) owlEl3: CarouselComponent;
  type: 'presentational';
  component: string;
  settings: {
    sliderImage: {
      text: string;
      image: string;
      description: string;
      fields: string[];
    }[];
  };

  showSlider: boolean = true;
  sliderName: string = "1";

  glbls: any;
  constructor(@Inject(DOCUMENT) private document: Document, private globals: GlobalService) {
    this.type = 'presentational';
    this.component = 'slider';
    this.glbls = globals;
  }

  ngOnInit() {
  }

  title = 'OwlCarousel2 in Angular7 with Custom Navigation Arrows';


  mySlideOptions: OwlOptions = { items: 1, dots: false, mouseDrag: false, touchDrag: false, animateOut: 'fadeOut' };
  myCarouselOptions: OwlOptions = { items: 5, dots: false, mouseDrag: false, touchDrag: false };

  OwlOptions: OwlOptions = {
    items: 1,
    loop: true,
    mouseDrag: true,
    touchDrag: true,
    pullDrag: true,
    dots: false,
    navSpeed: 700,
    navText: ['', ''],
    nav: true,
  }

  datePickerMinDate: NgbDateStruct = toNgbDateStruct(new Date(Date.now()));
  datePickerMaxDate: NgbDateStruct = { year: 2050, month: 12, day: 31 };

  shown = 0;

  goToImg(i) {
    if (this.sliderName) {
      const target: CarouselComponent = this[`owlEl${this.sliderName}`];
      if (target) {
        target.to(`slider-${this.sliderName}-${i}`);
      }
      const items = this.document.querySelectorAll(`.images${this.sliderName} .owl-carousel .owl-stage .owl-item`);
      if (items.item(this.shown)) items.item(this.shown).setAttribute('style', 'display:block');
      if (items.item(i)) items.item(i).setAttribute('style', 'display:none');
      this.shown = i;
    }
  }

  setSettings(settings: any) {
    this.settings = { ...settings };
  }

  prueba:any;
  flags= false;
  setData(data: any) {
    if (data.sliderName) this.sliderName = data.sliderName;
    //this.prueba= data.sliderImage.description;
    this.flags = true;
    if (data["sliderImage"]) {
      this.settings.sliderImage = [];
      for (let i = 0; i < data.sliderImage.length; i++) {
        this.settings.sliderImage.push(data.sliderImage[i]);
        //this.settings.sliderImage[i].description = data.sliderImage[i].description;
        //this.settings.sliderImage[i].image = data.sliderImage[i].image;
      }
      this.showSlider = false;
      setTimeout(() => {
        this.showSlider = true; 
      });
    }
  }

  focusDatePicker(e) {
    e.focus();
  }
}
