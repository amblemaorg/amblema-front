import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { SharedModule } from "../../shared/shared.module";
import { CarouselModule } from "ngx-owl-carousel-o";
import { HomeRoutingModule } from "./home-routing.module";
import { HomeComponent } from "./home.component";
import { ChartsSwitcherModule } from "../../shared/charts-switcher/charts-switcher.module";
import { CountUpDirective } from "../../shared/count-up/count-up.directive";
import { AngularSvgIconModule } from "angular-svg-icon";

@NgModule({
  declarations: [HomeComponent, CountUpDirective],
  imports: [
    CommonModule,
    HomeRoutingModule,
    SharedModule,
    CarouselModule,
    ChartsSwitcherModule,
    AngularSvgIconModule,
  ],
})
export class HomeModule {}
