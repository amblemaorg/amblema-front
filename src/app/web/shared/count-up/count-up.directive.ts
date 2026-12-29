import { Directive, EventEmitter, Input, OnDestroy, Output } from '@angular/core';

/**
 * Own replacement for angular2-counto with the same selector, inputs, outputs and cadence.
 */
@Directive({
    selector: '[counto]',
    standalone: false
})
export class CountUpDirective implements OnDestroy {
  @Output() countoChange = new EventEmitter<number>();
  @Output() countoEnd = new EventEmitter<void>();

  private _timer: any;
  private _duration: number;
  private _countTo: number;
  private _countFrom: number;
  private _step: number;

  @Input()
  set duration(duration: string | number) {
    this._duration = parseFloat(String(duration));
    this.run();
  }

  @Input()
  set countTo(countTo: string | number) {
    this._countTo = parseFloat(String(countTo));
    this.run();
  }

  @Input()
  set countFrom(countFrom: string | number) {
    this._countFrom = parseFloat(String(countFrom));
    this.run();
  }

  @Input()
  set step(step: string | number) {
    this._step = parseFloat(String(step));
    this.run();
  }

  ngOnDestroy(): void {
    clearInterval(this._timer);
  }

  private run(): void {
    clearInterval(this._timer);
    if (isNaN(this._duration) || isNaN(this._step) || isNaN(this._countFrom) || isNaN(this._countTo)) {
      return;
    }
    if (this._step <= 0 || this._duration <= 0 || this._step > this._duration * 1000) {
      return;
    }

    let intermediate = this._countFrom;
    const increment = Math.abs(this._countTo - this._countFrom) / ((this._duration * 1000) / this._step);
    this.countoChange.emit(intermediate);

    this._timer = setInterval(() => {
      if (this._countTo < this._countFrom) {
        if (intermediate <= this._countTo) {
          clearInterval(this._timer);
          this.countoChange.emit(this._countTo);
          this.countoEnd.emit();
        } else {
          this.countoChange.emit(intermediate);
          intermediate -= increment;
        }
      } else {
        if (intermediate >= this._countTo) {
          clearInterval(this._timer);
          this.countoChange.emit(this._countTo);
          this.countoEnd.emit();
        } else {
          this.countoChange.emit(intermediate);
          intermediate += increment;
        }
      }
    }, this._step);
  }
}
