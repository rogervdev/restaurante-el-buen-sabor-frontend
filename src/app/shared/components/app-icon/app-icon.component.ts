import { Component, Input } from '@angular/core';

export type AppIconName =
  | 'box'
  | 'drumstick'
  | 'bowl'
  | 'plate'
  | 'calendar'
  | 'money'
  | 'plus'
  | 'pencil'
  | 'ban'
  | 'check'
  | 'search'
  | 'salad'
  | 'cup'
  | 'chart'
  | 'rocket'
  | 'clock'
  | 'lightbulb'
  | 'trash'
  | 'users'
  | 'sliders'
  | 'note'
  | 'cart'
  | 'hash'
  | 'bag'
  | 'cash'
  | 'phone'
  | 'card'
  | 'bank'
  | 'history'
  | 'refresh'
  | 'eye'
  | 'arrow-right'
  | 'x'
  | 'clipboard'
  | 'utensils'
  | 'bell';

@Component({
  selector: 'app-icon',
  standalone: true,
  template: `
    <svg
      [attr.width]="size"
      [attr.height]="size"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      [attr.stroke-width]="strokeWidth"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true">
      @switch (name) {
        @case ('box') {
          <path d="m21 8-9-5-9 5 9 5 9-5Z" />
          <path d="M3 8v8l9 5 9-5V8" />
          <path d="M12 13v8" />
        }
        @case ('drumstick') {
          <path d="M15.5 4.5a4 4 0 0 1 4 4c0 4-4 7-7 7H8l-2 2-2-2 2-2v-4.5c0-3 3-7 7-7Z" />
          <path d="M8 16l-4 4" />
        }
        @case ('bowl') {
          <path d="M4 11h16a8 8 0 0 1-16 0Z" />
          <path d="M8 7c0-1.5 1.5-2.5 3-2.5" />
          <path d="M3 20h18" />
        }
        @case ('plate') {
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="5" />
        }
        @case ('calendar') {
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M16 3v4M8 3v4M3 11h18" />
        }
        @case ('money') {
          <rect x="2" y="6" width="20" height="12" rx="2" />
          <circle cx="12" cy="12" r="3" />
          <path d="M6 12h.01M18 12h.01" />
        }
        @case ('plus') {
          <path d="M12 5v14M5 12h14" />
        }
        @case ('pencil') {
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
        }
        @case ('ban') {
          <circle cx="12" cy="12" r="9" />
          <path d="m5.6 5.6 12.8 12.8" />
        }
        @case ('check') {
          <path d="M20 6 9 17l-5-5" />
        }
        @case ('search') {
          <circle cx="11" cy="11" r="7" />
          <path d="m21 21-4.3-4.3" />
        }
        @case ('salad') {
          <path d="M4 12h16" />
          <path d="M6 12a6 6 0 0 0 12 0" />
          <path d="M9 8c0-2 2-3 3-3s3 1 3 3" />
        }
        @case ('cup') {
          <path d="M6 8h12l-1 10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L6 8Z" />
          <path d="M5 8h14" />
        }
        @case ('chart') {
          <path d="M3 3v18h18" />
          <path d="M7 16v-4M12 16V8M17 16v-7" />
        }
        @case ('rocket') {
          <path d="M4.5 16.5c-1.5 1.5-2 5-2 5s3.5-.5 5-2c.8-.8.8-2.2 0-3-.8-.8-2.2-.8-3 0Z" />
          <path d="m12 15 3 3" />
          <path d="M9 12l-3-3" />
          <path d="M14.5 4.5c2-2 5-2 5-2s0 3-2 5L9 16l-4-4 9.5-7.5Z" />
        }
        @case ('clock') {
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        }
        @case ('lightbulb') {
          <path d="M9 18h6" />
          <path d="M10 22h4" />
          <path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2Z" />
        }
        @case ('trash') {
          <path d="M3 6h18" />
          <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
          <path d="M10 11v6M14 11v6" />
        }
        @case ('users') {
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        }
        @case ('sliders') {
          <path d="M4 6h16M4 12h16M4 18h16" />
          <circle cx="9" cy="6" r="2" />
          <circle cx="15" cy="12" r="2" />
          <circle cx="7" cy="18" r="2" />
        }
        @case ('note') {
          <path d="M4 4h16v12l-4 4H4Z" />
          <path d="M16 20v-4h4M8 8h8M8 12h5" />
        }
        @case ('cart') {
          <circle cx="9" cy="20" r="1" />
          <circle cx="19" cy="20" r="1" />
          <path d="M3 4h2l2.4 10.4a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 2-1.6L21 8H6" />
        }
        @case ('hash') {
          <path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18" />
        }
        @case ('bag') {
          <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
          <path d="M3 6h18" />
          <path d="M16 10a4 4 0 0 1-8 0" />
        }
        @case ('cash') {
          <rect x="2" y="6" width="20" height="12" rx="2" />
          <circle cx="12" cy="12" r="3" />
          <path d="M6 12h.01M18 12h.01" />
        }
        @case ('phone') {
          <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.6a2 2 0 0 1-.5 2.1L8 9.6a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c.8.3 1.7.5 2.6.6a2 2 0 0 1 1.7 2Z" />
        }
        @case ('card') {
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <path d="M2 10h20" />
        }
        @case ('bank') {
          <path d="m3 10 9-6 9 6" />
          <path d="M5 10v8M9 10v8M15 10v8M19 10v8" />
          <path d="M3 20h18" />
        }
        @case ('history') {
          <path d="M3 12a9 9 0 1 0 3-6.7" />
          <path d="M3 4v5h5" />
          <path d="M12 7v5l3 2" />
        }
        @case ('refresh') {
          <path d="M21 12a9 9 0 0 1-9 9 9 9 0 0 1-8.5-6" />
          <path d="M3 12a9 9 0 0 1 9-9 9 9 0 0 1 8.5 6" />
          <path d="M21 3v6h-6" />
          <path d="M3 21v-6h6" />
        }
        @case ('eye') {
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
        }
        @case ('arrow-right') {
          <path d="M5 12h14" />
          <path d="m13 6 6 6-6 6" />
        }
        @case ('x') {
          <path d="M18 6 6 18M6 6l12 12" />
        }
        @case ('clipboard') {
          <rect x="5" y="4" width="14" height="18" rx="2" />
          <path d="M9 4V2h6v2" />
          <path d="M9 10h6M9 14h6M9 18h4" />
        }
        @case ('utensils') {
          <path d="M7 3v7a3 3 0 0 0 3 3v8" />
          <path d="M4 3v5a3 3 0 0 0 3 3" />
          <path d="M10 3v5a3 3 0 0 1-3 3" />
          <path d="M17 3v18" />
          <path d="M17 3a3 3 0 0 1 3 3v4a3 3 0 0 1-3 3" />
        }
        @case ('bell') {
          <path d="M4 20h16" />
          <path d="M5 20a7 7 0 0 1 14 0" />
          <path d="M12 4v3" />
          <path d="M10 4h4" />
        }
        @default {
          <circle cx="12" cy="12" r="8" />
        }
      }
    </svg>
  `,
  styles: [`
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      line-height: 0;
      flex-shrink: 0;
    }
  `]
})
export class AppIconComponent {
  @Input() name: AppIconName | string = 'box';
  @Input() size = 18;
  @Input() strokeWidth = 1.8;
}
