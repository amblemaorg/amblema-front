import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";

import { ModulesListRoutingModule } from "./modules-list-routing.module";
import { ModulesListComponent } from "./modules-list.component";

import { FontAwesomeModule } from "@fortawesome/angular-fontawesome";
import { JwPaginationComponent } from "../../../../shared/jw-angular-pagination"; //! SOLVENTANDO PROBLEMA DE COMPILADO AOT

import { SharedModule } from "../../../../shared/shared.module";

@NgModule({
  declarations: [ModulesListComponent],
  imports: [
    CommonModule,
    ModulesListRoutingModule,
    FontAwesomeModule,
    SharedModule,
  ],
})
export class ModulesListModule {}
