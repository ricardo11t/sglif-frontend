import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-confirm-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px] animate-fade-in"
        role="dialog"
        aria-modal="true"
        [attr.aria-labelledby]="'confirm-modal-title'"
      >
        <div
          class="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl animate-slide-up"
        >
          <h3 id="confirm-modal-title" class="text-lg font-semibold text-slate-900">
            {{ title() }}
          </h3>
          <p class="mt-2 text-sm leading-relaxed text-slate-600">
            {{ message() }}
          </p>

          <div class="mt-4">
            <ng-content />
          </div>

          @if (errorMessage()) {
            <div
              class="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
              role="alert"
            >
              {{ errorMessage() }}
            </div>
          }

          <div class="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              class="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              [disabled]="loading()"
              (click)="cancel.emit()"
            >
              {{ cancelLabel() }}
            </button>
            <button
              type="button"
              class="inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold text-white transition disabled:opacity-50"
              [class]="
                variant() === 'danger'
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-ifce-700 hover:bg-ifce-800'
              "
              [disabled]="loading()"
              (click)="confirm.emit()"
            >
              @if (loading()) {
                Processando...
              } @else {
                {{ confirmLabel() }}
              }
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ConfirmModalComponent {
  readonly open = input.required<boolean>();
  readonly title = input.required<string>();
  readonly message = input.required<string>();
  readonly confirmLabel = input('Confirmar');
  readonly cancelLabel = input('Cancelar');
  readonly variant = input<'danger' | 'primary'>('primary');
  readonly loading = input(false);
  readonly errorMessage = input<string | null>(null);

  readonly confirm = output<void>();
  readonly cancel = output<void>();
}
