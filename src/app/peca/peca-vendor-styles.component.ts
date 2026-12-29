import { Component, ViewEncapsulation } from '@angular/core';

/**
 * Carga los estilos globales de Syncfusion y Quill únicamente cuando se entra a PecaModule,
 * evitando que se incluyan en el bundle CSS inicial del portal público.
 */
@Component({
    selector: 'app-peca-vendor-styles',
    template: '',
    encapsulation: ViewEncapsulation.None,
    // Syncfusion and Quill CSS are loaded globally from angular.json (styles) in Angular 12 / webpack 5.
    styleUrls: ['./peca-vendor-styles.component.scss'],
    standalone: false
})
export class PecaVendorStylesComponent {}
