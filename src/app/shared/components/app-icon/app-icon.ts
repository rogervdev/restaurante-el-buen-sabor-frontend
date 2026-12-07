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
  templateUrl: './app-icon.html',
  styleUrl: './app-icon.css'
})
export class AppIconComponent {
  @Input() name: AppIconName | string = 'box';
  @Input() size = 18;
  @Input() strokeWidth = 1.8;
}
