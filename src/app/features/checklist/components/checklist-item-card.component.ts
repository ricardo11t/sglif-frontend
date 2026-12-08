import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import {
  ItemAfericaoLaboratorio,
  ItemAvaliacaoState,
  StatusItemChecklist,
} from '../checklist.models';

@Component({
  selector: 'app-checklist-item-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StatusBadgeComponent],
  template: `
    <article
      class="rounded-2xl border bg-white p-3.5 shadow-xs transition sm:p-4"
      [class]="
        !item().avaliavel
          ? 'border-slate-200 bg-slate-50/70'
          : statusAtual() === 'COM_DEFEITO'
            ? 'border-rose-300 ring-1 ring-rose-200'
            : statusAtual() === 'AUSENTE'
              ? 'border-amber-300 ring-1 ring-amber-200'
              : statusAtual() === 'OPERACIONAL'
                ? 'border-emerald-300 ring-1 ring-emerald-200'
                : 'border-slate-200'
      "
    >
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <p class="truncate text-sm font-bold text-slate-900">
            {{ item().categoria }}
            <span class="font-mono text-xs font-semibold text-ifce-800">
              • {{ item().numeroPatrimonio || item().tagInterna }}
            </span>
          </p>
          <p class="truncate text-xs text-slate-500">
            {{ item().fabricanteModelo || 'Modelo não informado' }}
          </p>
        </div>

        <div class="shrink-0">
          <app-status-badge [status]="item().statusOperacional" />
        </div>
      </div>

      @if (!item().avaliavel) {
        <p class="mt-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600">
          {{ item().motivoBloqueio || 'Equipamento indisponível para aferição.' }}
        </p>
      } @else {
        <!-- 3 botões segmentados sempre visíveis: 1 toque = avaliação direta (RNF-03) -->
        <div class="mt-3 grid grid-cols-3 gap-1.5 sm:gap-2" role="group" [attr.aria-label]="'Avaliar ' + (item().numeroPatrimonio || item().tagInterna)">
          <button
            type="button"
            class="min-h-11 rounded-xl border px-2 py-2 text-xs font-semibold transition"
            [class]="
              statusAtual() === 'OPERACIONAL'
                ? 'border-emerald-700 bg-emerald-600 text-white shadow-xs'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-emerald-50'
            "
            [attr.aria-pressed]="statusAtual() === 'OPERACIONAL'"
            (click)="selectStatus('OPERACIONAL')"
          >
            Operacional
          </button>

          <button
            type="button"
            class="min-h-11 rounded-xl border px-2 py-2 text-xs font-semibold transition"
            [class]="
              statusAtual() === 'COM_DEFEITO'
                ? 'border-rose-700 bg-rose-600 text-white shadow-xs'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-rose-50'
            "
            [attr.aria-pressed]="statusAtual() === 'COM_DEFEITO'"
            (click)="selectStatus('COM_DEFEITO')"
          >
            Com Defeito
          </button>

          <button
            type="button"
            class="min-h-11 rounded-xl border px-2 py-2 text-xs font-semibold transition"
            [class]="
              statusAtual() === 'AUSENTE'
                ? 'border-amber-700 bg-amber-500 text-white shadow-xs'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-amber-50'
            "
            [attr.aria-pressed]="statusAtual() === 'AUSENTE'"
            (click)="selectStatus('AUSENTE')"
          >
            Ausente
          </button>
        </div>

        @if (showObservacaoInput()) {
          <div class="mt-2.5">
            <label
              [attr.for]="'obs-item-' + item().idEquipamento"
              class="sr-only"
            >
              Observação técnica (opcional)
            </label>
            <input
              [id]="'obs-item-' + item().idEquipamento"
              type="text"
              maxlength="255"
              [value]="observacaoAtual()"
              (input)="onObservacaoInput($event)"
              placeholder="Observação técnica opcional (máx. 255 caracteres)..."
              class="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-ifce-700 focus:outline-none sm:text-sm"
            />
          </div>
        } @else if (statusAtual() === 'OPERACIONAL') {
          <div class="mt-2 flex justify-end">
            <button
              type="button"
              class="text-xs font-medium text-ifce-700 underline-offset-2 hover:underline"
              (click)="observacaoExpandidaManual.set(true)"
            >
              + Obs. técnica
            </button>
          </div>
        }
      }
    </article>
  `,
})
export class ChecklistItemCardComponent {
  readonly item = input.required<ItemAfericaoLaboratorio>();
  readonly avaliacao = input<ItemAvaliacaoState | null>(null);

  readonly avaliacaoChange = output<ItemAvaliacaoState>();

  protected readonly observacaoExpandidaManual = signal(false);

  protected readonly statusAtual = computed<StatusItemChecklist | null>(
    () => this.avaliacao()?.statusAvaliado ?? null,
  );

  protected readonly observacaoAtual = computed(
    () => this.avaliacao()?.observacaoTecnica ?? '',
  );

  protected readonly showObservacaoInput = computed(() => {
    const status = this.statusAtual();
    return (
      status === 'COM_DEFEITO' ||
      status === 'AUSENTE' ||
      this.observacaoExpandidaManual() ||
      this.observacaoAtual().length > 0
    );
  });

  protected selectStatus(status: StatusItemChecklist): void {
    this.avaliacaoChange.emit({
      idEquipamento: this.item().idEquipamento,
      statusAvaliado: status,
      observacaoTecnica: this.observacaoAtual(),
    });
  }

  protected onObservacaoInput(event: Event): void {
    const status = this.statusAtual();
    if (!status) {
      return;
    }
    this.avaliacaoChange.emit({
      idEquipamento: this.item().idEquipamento,
      statusAvaliado: status,
      observacaoTecnica: (event.target as HTMLInputElement).value,
    });
  }
}
