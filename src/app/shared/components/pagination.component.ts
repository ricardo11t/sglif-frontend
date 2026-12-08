import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

@Component({
  selector: 'app-pagination',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (totalElements() > 0) {
      <div
        class="flex flex-col gap-3 border-t border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <p class="text-sm text-slate-600">
          Mostrando
          <span class="font-semibold text-slate-900">{{ startItem() }}</span>
          a
          <span class="font-semibold text-slate-900">{{ endItem() }}</span>
          de
          <span class="font-semibold text-slate-900">{{ totalElements() }}</span>
          registros
        </p>

        @if (totalPages() > 1) {
          <nav class="flex items-center gap-1" aria-label="Paginação">
            <button
              type="button"
              class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              [disabled]="page() <= 0"
              (click)="goTo(page() - 1)"
            >
              Anterior
            </button>

            @for (item of visiblePages(); track item) {
              <button
                type="button"
                class="min-w-9 rounded-lg border px-3 py-1.5 text-sm font-medium transition"
                [class]="
                  item === page()
                    ? 'border-ifce-700 bg-ifce-700 text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                "
                [attr.aria-current]="item === page() ? 'page' : null"
                (click)="goTo(item)"
              >
                {{ item + 1 }}
              </button>
            }

            <button
              type="button"
              class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              [disabled]="page() >= totalPages() - 1"
              (click)="goTo(page() + 1)"
            >
              Próxima
            </button>
          </nav>
        }
      </div>
    }
  `,
})
export class PaginationComponent {
  readonly page = input.required<number>();
  readonly size = input.required<number>();
  readonly totalElements = input.required<number>();
  readonly totalPages = input.required<number>();

  readonly pageChange = output<number>();

  protected readonly startItem = computed(() => {
    if (this.totalElements() === 0) {
      return 0;
    }
    return this.page() * this.size() + 1;
  });

  protected readonly endItem = computed(() => {
    return Math.min((this.page() + 1) * this.size(), this.totalElements());
  });

  protected readonly visiblePages = computed<number[]>(() => {
    const total = this.totalPages();
    const current = this.page();
    if (total <= 0) {
      return [];
    }

    const maxButtons = 5;
    let start = Math.max(0, current - Math.floor(maxButtons / 2));
    const end = Math.min(total - 1, start + maxButtons - 1);
    start = Math.max(0, end - maxButtons + 1);

    const pages: number[] = [];
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  });

  protected goTo(targetPage: number): void {
    if (targetPage >= 0 && targetPage < this.totalPages() && targetPage !== this.page()) {
      this.pageChange.emit(targetPage);
    }
  }
}
