import { Component, Input } from '@angular/core';

@Component({
    selector: 'web-cover-slide-content',
    template: `
    <div
      class="web-cover__stripe"
      [ngClass]="{
        'web-cover__stripe--sponsor-page': sponsorPage,
        'web-cover__stripe--coordinator-page': coordinatorPage
      }"
      *ngIf="title || description"
    >
      <div
        class="web-cover__content-wrapper"
        [ngClass]="{
          'web-cover__content-wrapper--sponsor-page': sponsorPage,
          'web-cover__content-wrapper--coordinator-page': coordinatorPage
        }"
      >
        <h1
          class="web-cover__content-title"
          [ngClass]="{ 'web-cover__content-title--bold': titleBold }"
          *ngIf="title && titleAsHeading"
        >
          {{ title }}
        </h1>
        <p
          class="web-cover__content-title"
          [ngClass]="{ 'web-cover__content-title--bold': titleBold }"
          *ngIf="title && !titleAsHeading"
        >
          {{ title }}
        </p>
        <p class="web-cover__content-description" *ngIf="description">
          {{ description }}
        </p>
      </div>
    </div>
  `,
    standalone: false
})
export class CoverSlideContentComponent {
  @Input() title: string;
  @Input() description: string;
  @Input() titleAsHeading = false;
  @Input() titleBold = false;
  @Input() sponsorPage = false;
  @Input() coordinatorPage = false;
}
