import { Component, ViewEncapsulation } from '@angular/core';

/**
 * Carga los estilos globales de Syncfusion y Quill únicamente cuando se entra a PecaModule,
 * evitando que se incluyan en el bundle CSS inicial del portal público.
 */
@Component({
  selector: 'app-peca-vendor-styles',
  template: '',
  encapsulation: ViewEncapsulation.None,
  styleUrls: [
    '../../../node_modules/@syncfusion/ej2-base/styles/material.css',
    '../../../node_modules/@syncfusion/ej2-buttons/styles/material.css',
    '../../../node_modules/@syncfusion/ej2-calendars/styles/material.css',
    '../../../node_modules/@syncfusion/ej2-dropdowns/styles/material.css',
    '../../../node_modules/@syncfusion/ej2-inputs/styles/material.css',
    '../../../node_modules/@syncfusion/ej2-lists/styles/material.css',
    '../../../node_modules/@syncfusion/ej2-popups/styles/material.css',
    '../../../node_modules/@syncfusion/ej2-navigations/styles/material.css',
    '../../../node_modules/@syncfusion/ej2-angular-schedule/styles/material.css',
    '../../../node_modules/quill/dist/quill.core.css',
    '../../../node_modules/quill/dist/quill.snow.css',
    './peca-vendor-styles.component.scss',
  ],
})
export class PecaVendorStylesComponent {}
