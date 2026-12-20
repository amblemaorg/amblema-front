import { NgModule } from '@angular/core';
// Modules
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { CarouselModule } from 'ngx-owl-carousel-o';
import { NgSelectModule } from '@ng-select/ng-select';
import { AngularSvgIconModule } from 'angular-svg-icon';
// Components
import { BgHeadingComponent } from './bg-heading/bg-heading.component';
import { CoverComponent } from './cover/cover.component';
import { CoverSlideContentComponent } from './cover/cover-slide-content.component';
import { TestimonialCardComponent } from './testimonial-card/testimonial-card.component';
import { OffcanvasComponent } from './offcanvas/offcanvas.component';
import { FormConfirmationComponent } from './forms/elements/form-confirmation.component';
import { FormValidationComponent } from './forms/elements/form-validation.component';
import { OwlModule } from 'ngx-owl-carousel';
import { FormWizardComponent } from './forms/form-wizard/form-wizard.component';
import { ImplementedFormsComponent } from './forms/implemented-forms.component';
import { JwPaginationComponent } from './jw-angular-pagination/lib/jw-pagination.component';
import { AulaActivaComponent } from './aula-activa/aula-activa.component';

const sharedComponents = [
  BgHeadingComponent,
  CoverComponent,
  CoverSlideContentComponent,
  TestimonialCardComponent,
  OffcanvasComponent,
  FormConfirmationComponent,
  FormValidationComponent,
  FormWizardComponent,
  ImplementedFormsComponent,
  JwPaginationComponent,
  AulaActivaComponent,
];

@NgModule({
  declarations: sharedComponents,
  imports: [CommonModule, ReactiveFormsModule, NgSelectModule, FormsModule, OwlModule, CarouselModule, AngularSvgIconModule],
  exports: sharedComponents,
})
export class SharedModule {}
