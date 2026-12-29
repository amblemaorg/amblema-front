import {
  Component,
  OnDestroy,
  OnInit,
  QueryList,
  ViewChildren,
  ViewContainerRef,
} from "@angular/core";
import { PresentationalBlockComponent } from "../page-block.component";
import { PageBlockFactory } from "../page-block-factory";
import { Observable, Subscription } from "rxjs";
import { PecaState } from "../../../../store/states/peca/peca.state";
import { Select } from "@ngxs/store";

export interface ScheduleEventItem {
  Id?: string | number;
  Subject: string;
  StartTime: Date;
  EndTime: Date;
  Description?: string;
  IsAllDay?: boolean;
}

export interface CalendarDayCell {
  date: Date;
  dayLabel: string;
  isCurrentMonth: boolean;
  isToday: boolean;
  events: ScheduleEventItem[];
}

export interface AgendaDayGroup {
  date: Date;
  dateLabel: string;
  events: ScheduleEventItem[];
}

const SPANISH_MONTHS = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

const SPANISH_MONTHS_SHORT = [
  "Ene.",
  "Feb.",
  "Mar.",
  "Abr.",
  "May.",
  "Jun.",
  "Jul.",
  "Ago.",
  "Sep.",
  "Oct.",
  "Nov.",
  "Dic.",
];

const SPANISH_WEEKDAYS = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
];

@Component({
    selector: "app-schedule-block",
    templateUrl: "./schedule-block.component.html",
    styleUrls: ["./schedule-block.component.scss"],
    standalone: false
})
export class ScheduleBlockComponent
  implements PresentationalBlockComponent, OnInit, OnDestroy {
  @ViewChildren("agendaContainer", { read: ViewContainerRef })
  agendaContainer: QueryList<ViewContainerRef>;
  factory: PageBlockFactory;

  type: "presentational";
  component: string;
  settings: {
    items: any[];
  };

  @Select(PecaState.getActivePecaContent) infoData$: Observable<any>;

  infoDataSubscription: Subscription;

  isInstanciated: boolean;
  loadedData: boolean;

  readonly weekDays = SPANISH_WEEKDAYS;
  currentView: "Month" | "Agenda" = "Month";
  schedules: ScheduleEventItem[] = [];
  monthWeeks: CalendarDayCell[][] = [];
  agendaGroups: AgendaDayGroup[] = [];
  selectedEvent: ScheduleEventItem | null = null;

  viewYear: number;
  viewMonth: number;
  private today: Date;

  private readonly longDateFormatter = new Intl.DateTimeFormat("es", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  constructor() {
    this.type = "presentational";
    this.component = "agendas";
    const now = new Date();
    this.today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    this.viewYear = this.today.getFullYear();
    this.viewMonth = this.today.getMonth();
    this.buildViews();
  }

  get monthTitle(): string {
    return `${SPANISH_MONTHS[this.viewMonth]} ${this.viewYear}`;
  }

  isCurrentWeekdayHeader(weekdayIndex: number): boolean {
    return (
      this.viewYear === this.today.getFullYear() &&
      this.viewMonth === this.today.getMonth() &&
      weekdayIndex === this.today.getDay()
    );
  }

  getTimeString(value: Date): string {
    if (!(value instanceof Date) || isNaN(value.getTime())) {
      return "";
    }
    const hours = value.getHours();
    const minutes = value.getMinutes().toString().padStart(2, "0");
    return `${hours}:${minutes}`;
  }

  formatEventAriaLabel(event: ScheduleEventItem): string {
    const datePart = this.longDateFormatter.format(event.StartTime);
    const timePart = this.getTimeString(event.StartTime);
    return `${event.Subject}, ${datePart}${timePart ? `, ${timePart}` : ""}`;
  }

  formatLongDate(value: Date): string {
    const formatted = this.longDateFormatter.format(value);
    return formatted.charAt(0).toUpperCase() + formatted.slice(1);
  }

  prevMonth(): void {
    this.selectedEvent = null;
    if (this.viewMonth === 0) {
      this.viewMonth = 11;
      this.viewYear -= 1;
    } else {
      this.viewMonth -= 1;
    }
    this.buildViews();
  }

  nextMonth(): void {
    this.selectedEvent = null;
    if (this.viewMonth === 11) {
      this.viewMonth = 0;
      this.viewYear += 1;
    } else {
      this.viewMonth += 1;
    }
    this.buildViews();
  }

  goToToday(): void {
    this.selectedEvent = null;
    const now = new Date();
    this.today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    this.viewYear = this.today.getFullYear();
    this.viewMonth = this.today.getMonth();
    this.buildViews();
  }

  setView(view: "Month" | "Agenda"): void {
    this.selectedEvent = null;
    this.currentView = view;
  }

  selectEvent(event: ScheduleEventItem, domEvent: Event): void {
    domEvent.stopPropagation();
    this.selectedEvent = this.selectedEvent === event ? null : event;
  }

  closeEventDetail(): void {
    this.selectedEvent = null;
  }

  ngOnInit(): void {
    this.infoDataSubscription = this.infoData$.subscribe(
      (data) => {
        if (data && data.activePecaContent) {
          const rawList = Array.isArray(data.activePecaContent.schedule)
            ? data.activePecaContent.schedule
            : [];
          this.schedules = rawList
            .map((schedule) => {
              const start = this.parseDate(schedule.StartTime);
              const end = this.parseDate(schedule.EndTime) || start;
              if (!start) {
                return null;
              }
              return {
                ...schedule,
                Subject: schedule.Subject || "",
                StartTime: start,
                EndTime: end,
              } as ScheduleEventItem;
            })
            .filter((item): item is ScheduleEventItem => item !== null)
            .sort((a, b) => a.StartTime.getTime() - b.StartTime.getTime());

          this.buildViews();
          this.loadedData = true;
          if (this.isInstanciated) this.updateMethods();
        }
      },
      (er) => {
        console.error(er);
      }
    );
  }

  ngOnDestroy(): void {
    if (this.infoDataSubscription) {
      this.infoDataSubscription.unsubscribe();
    }
  }

  updateMethods(): void {
    // Kept for PresentationalBlockComponent compatibility.
  }

  setSettings(settings: any): void {
    this.settings = { ...settings };
  }

  private parseDate(value: any): Date | null {
    if (!value) {
      return null;
    }
    const parsed = new Date(
      typeof value === "string" ? value.replace(/-/g, "/") : value
    );
    return isNaN(parsed.getTime()) ? null : parsed;
  }

  private dayStartMs(date: Date): number {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  }

  private buildViews(): void {
    this.monthWeeks = this.buildMonthGrid(this.viewYear, this.viewMonth);
    this.agendaGroups = this.buildAgendaGroups(this.viewYear, this.viewMonth);
  }

  private buildMonthGrid(year: number, month: number): CalendarDayCell[][] {
    const firstOfMonth = new Date(year, month, 1);
    const lastOfMonth = new Date(year, month + 1, 0);
    const gridStart = new Date(year, month, 1 - firstOfMonth.getDay());
    const gridEnd = new Date(
      year,
      month,
      lastOfMonth.getDate() + (6 - lastOfMonth.getDay())
    );

    const todayMs = this.dayStartMs(this.today);
    const weeks: CalendarDayCell[][] = [];
    const cursor = new Date(gridStart);

    while (cursor.getTime() <= gridEnd.getTime()) {
      const week: CalendarDayCell[] = [];
      for (let day = 0; day < 7; day++) {
        const cellDate = new Date(
          cursor.getFullYear(),
          cursor.getMonth(),
          cursor.getDate()
        );
        const cellMs = cellDate.getTime();
        const isCurrentMonth = cellDate.getMonth() === month;
        const dayNum = cellDate.getDate();
        const dayLabel =
          !isCurrentMonth && dayNum === 1
            ? `${SPANISH_MONTHS_SHORT[cellDate.getMonth()]} ${dayNum}`
            : String(dayNum);

        const events = this.schedules.filter((ev) => {
          const startMs = this.dayStartMs(ev.StartTime);
          const endMs = this.dayStartMs(ev.EndTime);
          return cellMs >= startMs && cellMs <= endMs;
        });

        week.push({
          date: cellDate,
          dayLabel,
          isCurrentMonth,
          isToday: cellMs === todayMs,
          events,
        });
        cursor.setDate(cursor.getDate() + 1);
      }
      weeks.push(week);
    }

    return weeks;
  }

  private buildAgendaGroups(year: number, month: number): AgendaDayGroup[] {
    const monthStartMs = new Date(year, month, 1).getTime();
    const monthEndMs = new Date(year, month + 1, 0).getTime();

    const groups = new Map<number, AgendaDayGroup>();
    for (const ev of this.schedules) {
      const startMs = this.dayStartMs(ev.StartTime);
      const endMs = this.dayStartMs(ev.EndTime);
      if (endMs < monthStartMs || startMs > monthEndMs) {
        continue;
      }
      const key = Math.max(startMs, monthStartMs);
      let group = groups.get(key);
      if (!group) {
        const groupDate = new Date(key);
        group = {
          date: groupDate,
          dateLabel: this.formatLongDate(groupDate),
          events: [],
        };
        groups.set(key, group);
      }
      group.events.push(ev);
    }

    return Array.from(groups.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([, group]) => group);
  }
}
