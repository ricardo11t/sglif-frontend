import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { Movimentacao, StatusChamadoMovimentacao } from '../inventario.models';

export interface CancelarMovimentacaoEvent {
  idChamado: number;
  motivoCancelamento: string;
}

@Component({
  selector: 'app-movimentacoes-pendentes-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StatusBadgeComponent, DatePipe],
  template: `
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div>
          <h2 class="text-base font-semibold text-slate-900">
            Solicitações de Movimentação Rastreadas (RF-09 / RF-10)
          </h2>
          <p class="text-xs text-slate-600">
            O ativo muda oficialmente de laboratório apenas após a confirmação do recebimento no
            destino.
          </p>
        </div>

        <div class="flex items-center gap-2">
          <label for="mov-status-filtro" class="text-xs font-semibold uppercase text-slate-500">
            Status:
          </label>
          <select
            id="mov-status-filtro"
            [value]="statusFiltro()"
            (change)="onStatusChange($event)"
            class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
          >
            <option value="ABERTO">Em Trânsito (Aberto)</option>
            <option value="CONCLUIDO">Concluídas</option>
            <option value="CANCELADO">Canceladas</option>
            <option value="">Todas</option>
          </select>
        </div>
      </div>

      @if (loading()) {
        <div class="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Carregando movimentações...
        </div>
      } @else if (movimentacoes().length === 0) {
        <div class="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          Nenhuma movimentação encontrada para o filtro selecionado.
        </div>
      } @else {
        <div class="space-y-3">
          @for (mov of movimentacoes(); track mov.idChamado) {
            <article class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
              <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div class="space-y-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="font-mono text-xs font-bold text-ifce-800">
                      {{ mov.protocolo }}
                    </span>
                    <app-status-badge [status]="mov.statusChamado" />
                    <span class="text-xs text-slate-500">
                      Aberta em {{ mov.dataAbertura | date: 'dd/MM/yyyy HH:mm' }}
                    </span>
                  </div>

                  <p class="text-sm font-semibold text-slate-900">
                    {{ mov.categoriaEquipamento }} —
                    <span class="font-mono">
                      {{ mov.numeroPatrimonio || mov.tagInterna }}
                    </span>
                  </p>

                  <p class="text-xs text-slate-600">
                    <strong>Origem:</strong> {{ mov.labOrigemNome }} ({{ mov.labOrigemBloco }} •
                    Sala {{ mov.labOrigemSala }})
                    <span class="mx-1.5 text-slate-400">→</span>
                    <strong>Destino:</strong> {{ mov.labDestinoNome }} ({{ mov.labDestinoBloco }} •
                    Sala {{ mov.labDestinoSala }})
                  </p>

                  <p class="text-xs text-slate-600">
                    <strong>Solicitante:</strong> {{ mov.solicitanteNome }}
                  </p>

                  <p class="text-xs text-slate-700">
                    <strong>Justificativa:</strong> {{ mov.justificativa }}
                  </p>

                  @if (mov.motivoCancelamento) {
                    <p class="text-xs text-rose-700">
                      <strong>Motivo do cancelamento:</strong> {{ mov.motivoCancelamento }}
                    </p>
                  }
                </div>

                @if (mov.statusChamado === 'ABERTO') {
                  <div class="flex shrink-0 flex-wrap gap-2">
                    <button
                      type="button"
                      class="rounded-lg bg-ifce-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-ifce-800 disabled:opacity-50"
                      [disabled]="processingId() === mov.idChamado"
                      (click)="confirmarRecebimento.emit(mov.idChamado)"
                    >
                      @if (processingId() === mov.idChamado) {
                        Processando...
                      } @else {
                        Confirmar Recebimento
                      }
                    </button>

                    <button
                      type="button"
                      class="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                      [disabled]="processingId() === mov.idChamado"
                      (click)="abrirCancelamento(mov.idChamado)"
                    >
                      Cancelar
                    </button>
                  </div>
                }
              </div>

              @if (cancelingId() === mov.idChamado) {
                <div class="mt-4 rounded-xl border border-rose-200 bg-rose-50/70 p-3">
                  <label
                    [attr.for]="'motivo-cancel-' + mov.idChamado"
                    class="block text-xs font-semibold text-rose-900"
                  >
                    Motivo do Cancelamento (obrigatório)
                  </label>
                  <div class="mt-1.5 flex flex-col gap-2 sm:flex-row">
                    <input
                      [id]="'motivo-cancel-' + mov.idChamado"
                      type="text"
                      [value]="motivoCancelamento()"
                      (input)="motivoCancelamento.set(asInputValue($event))"
                      placeholder="Informe por que a transferência será cancelada..."
                      class="flex-1 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-rose-600 focus:outline-none"
                    />
                    <div class="flex gap-2">
                      <button
                        type="button"
                        class="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                        [disabled]="
                          !motivoCancelamento().trim() || processingId() === mov.idChamado
                        "
                        (click)="submitCancelamento(mov.idChamado)"
                      >
                        Confirmar Cancelamento
                      </button>
                      <button
                        type="button"
                        class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        (click)="fecharCancelamento()"
                      >
                        Voltar
                      </button>
                    </div>
                  </div>
                </div>
              }
            </article>
          }
        </div>
      }
    </div>
  `,
})
export class MovimentacoesPendentesPanelComponent {
  readonly movimentacoes = input.required<readonly Movimentacao[]>();
  readonly loading = input(false);
  readonly processingId = input<number | null>(null);
  readonly statusFiltro = input<StatusChamadoMovimentacao | ''>('ABERTO');

  readonly statusFiltroChange = output<StatusChamadoMovimentacao | ''>();
  readonly confirmarRecebimento = output<number>();
  readonly cancelarMovimentacao = output<CancelarMovimentacaoEvent>();

  protected readonly cancelingId = signal<number | null>(null);
  protected readonly motivoCancelamento = signal('');

  protected onStatusChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as StatusChamadoMovimentacao | '';
    this.statusFiltroChange.emit(value);
  }

  protected abrirCancelamento(idChamado: number): void {
    this.cancelingId.set(idChamado);
    this.motivoCancelamento.set('');
  }

  protected fecharCancelamento(): void {
    this.cancelingId.set(null);
    this.motivoCancelamento.set('');
  }

  protected submitCancelamento(idChamado: number): void {
    const motivo = this.motivoCancelamento().trim();
    if (!motivo) {
      return;
    }
    this.cancelarMovimentacao.emit({ idChamado, motivoCancelamento: motivo });
    this.fecharCancelamento();
  }

  protected asInputValue(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }
}
