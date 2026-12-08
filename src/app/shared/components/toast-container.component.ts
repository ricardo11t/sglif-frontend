import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastService, ToastVariant } from '../services/toast.service';

@Component({
  selector: 'app-toast-container',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="pointer-events-none fixed right-4 top-4 z-50 flex w-full max-w-sm flex-col gap-2.5"
      aria-live="polite"
      aria-atomic="true"
    >
      @for (toast of toastService.toasts(); track toast.id) {
        <div
          class="pointer-events-auto flex items-start justify-between gap-3 rounded-xl border p-3.5 shadow-lg transition-all animate-slide-up"
          [class]="variantClass(toast.variant)"
          role="status"
        >
          <div class="min-w-0 flex-1">
            @if (toast.title) {
              <p class="text-sm font-semibold leading-tight">{{ toast.title }}</p>
            }
            <p class="mt-0.5 text-sm leading-snug opacity-95">{{ toast.message }}</p>
          </div>
          <button
            type="button"
            class="shrink-0 rounded-md px-1.5 py-0.5 text-xs font-medium opacity-75 transition hover:opacity-100"
            (click)="toastService.dismiss(toast.id)"
            aria-label="Fechar notificação"
          >
            ✕
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastContainerComponent {
  protected readonly toastService = inject(ToastService);

  protected variantClass(variant: ToastVariant): string {
    switch (variant) {
      case 'success':
        return 'border-ifce-200 bg-ifce-50 text-ifce-900';
      case 'error':
        return 'border-rose-200 bg-rose-50 text-rose-900';
      case 'warning':
        return 'border-amber-200 bg-amber-50 text-amber-900';
      case 'info':
        return 'border-sky-200 bg-sky-50 text-sky-900';
    }
  }
}
