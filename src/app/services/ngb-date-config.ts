import { Injectable } from "@angular/core";
import {
  NgbDateAdapter,
  NgbDateParserFormatter,
  NgbDateStruct,
} from "@ng-bootstrap/ng-bootstrap";

/**
 * Date adapter that keeps native local-midnight Date values in ngModel / FormControl
 * (matching ng2-datepicker semantics) while also accepting ISO/YYYY-MM-DD strings.
 */
@Injectable()
export class FlexibleNgbDateNativeAdapter extends NgbDateAdapter<Date | string> {
  /**
   * Convert a Date or date string into an NgbDateStruct.
   * :param value: Date instance or ISO/YYYY-MM-DD string from the model.
   */
  fromModel(value: Date | string | null): NgbDateStruct | null {
    if (!value) {
      return null;
    }
    if (value instanceof Date && !isNaN(value.getTime())) {
      return {
        year: value.getFullYear(),
        month: value.getMonth() + 1,
        day: value.getDate(),
      };
    }
    if (typeof value === "string") {
      const isoMatch = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (isoMatch) {
        return {
          year: parseInt(isoMatch[1], 10),
          month: parseInt(isoMatch[2], 10),
          day: parseInt(isoMatch[3], 10),
        };
      }
      const parsed = new Date(value);
      if (!isNaN(parsed.getTime())) {
        return {
          year: parsed.getFullYear(),
          month: parsed.getMonth() + 1,
          day: parsed.getDate(),
        };
      }
    }
    return null;
  }

  /**
   * Convert an NgbDateStruct into a local-midnight Date.
   * :param date: Selected date struct from NgbDatepicker.
   */
  toModel(date: NgbDateStruct | null): Date | null {
    return date && date.year && date.month && date.day
      ? new Date(date.year, date.month - 1, date.day)
      : null;
  }
}

/**
 * Parser/formatter for DD/MM/YYYY display format (matching ng2-datepicker displayFormat).
 */
@Injectable()
export class NgbDateDdMmYyyyParserFormatter extends NgbDateParserFormatter {
  /**
   * Parse DD/MM/YYYY or YYYY-MM-DD input text into an NgbDateStruct.
   * :param value: Raw text from the input element.
   */
  parse(value: string): NgbDateStruct | null {
    if (!value) {
      return null;
    }
    const trimmed = value.trim();
    const dmy = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (dmy) {
      return {
        day: parseInt(dmy[1], 10),
        month: parseInt(dmy[2], 10),
        year: parseInt(dmy[3], 10),
      };
    }
    const ymd = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (ymd) {
      return {
        year: parseInt(ymd[1], 10),
        month: parseInt(ymd[2], 10),
        day: parseInt(ymd[3], 10),
      };
    }
    return null;
  }

  /**
   * Format an NgbDateStruct as DD/MM/YYYY.
   * :param date: Date struct to display.
   */
  format(date: NgbDateStruct | null): string {
    if (!date) {
      return "";
    }
    const dd = String(date.day).padStart(2, "0");
    const mm = String(date.month).padStart(2, "0");
    return `${dd}/${mm}/${date.year}`;
  }
}

/**
 * Convert a Date into an NgbDateStruct for [minDate]/[maxDate] bindings.
 * :param date: Boundary date.
 */
export function toNgbDateStruct(date: Date | null | undefined): NgbDateStruct | null {
  if (!date || !(date instanceof Date) || isNaN(date.getTime())) {
    return null;
  }
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
  };
}
