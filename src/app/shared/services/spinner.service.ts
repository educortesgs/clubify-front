import { Injectable, computed, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class SpinnerService {
  private readonly count = signal(0);

  readonly visible = computed(() => this.count() > 0);

  show(): void {
    this.count.update(n => n + 1);
  }

  hide(): void {
    this.count.update(n => Math.max(0, n - 1));
  }
}
