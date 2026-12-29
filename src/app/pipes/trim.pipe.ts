import { Pipe, PipeTransform } from '@angular/core'

@Pipe({
    name: 'trim',
    standalone: false
})
export class Trim implements PipeTransform {
  transform(value: string): string {
    return value.toString().trim()
  }
}
