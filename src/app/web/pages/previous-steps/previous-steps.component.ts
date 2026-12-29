import { Component, OnInit, Inject, DOCUMENT } from '@angular/core';


@Component({
    selector: 'app-previous-steps',
    templateUrl: './previous-steps.component.html',
    styleUrls: ['./previous-steps.component.scss'],
    standalone: false
})
export class PreviousStepsComponent implements OnInit {
  documentt;
  constructor(@Inject(DOCUMENT) private document: Document) {
    this.documentt = document;
  }

  ngOnInit() {
  }

}
