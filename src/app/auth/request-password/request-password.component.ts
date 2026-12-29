import { Component, OnInit } from '@angular/core';
import { NbRequestPasswordComponent } from '@nebular/auth';

@Component({
    selector: 'app-request-password',
    templateUrl: './request-password.component.html',
    standalone: false
})
export class RequestPasswordComponent extends NbRequestPasswordComponent {
  redirectDelay = 3000;
}
