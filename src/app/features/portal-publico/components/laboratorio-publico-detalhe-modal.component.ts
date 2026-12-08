import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import {
  LaboratorioPublicoDetalhe,
  calcularPercentualOperacional,
  formatEstadoOperacionalLabel,
} from '../portal-publico.models';

@Component({
  selector: 'app-laboratorio-publico-detalhe-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StatusBadgeComponent],
  host: {
    '(document:keydown.escape)': 'onEscapeKey()',
  },
  template: `
    @if (open()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px] animate-fade-in"
        role="dialog"
        aria-modal="true"
        aria-labelledby="lab-publico-detalhe-title"
        (click)="onBackdropClick($event)"
      >
        <div
          class="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl animate-slide-up"
        >
          <div class="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
            <div class="min-w-0">
              <h2 id="lab-publico-detalhe-title" class="text-lg font-bold text-slate-900">
                {{ laboratorio()?.nomeIdentificacao ?? 'Equipamentos do Laboratório' }}
              </h2>
              @if (laboratorio(); as lab) {
                <p class="mt-1 text-sm text-slate-600">
                  {{ lab.bloco }} • Sala {{ lab.sala }} • {{ lab.curso || 'Uso Geral' }}
                  @if (lab.capacidadeAlunos !== null) {
                    •
                    <span class="tabular-nums">{{ lab.capacidadeAlunos }} lugares</span>
                  }
                </p>
              }
            </div>

            <div class="flex shrink-0 items-center gap-3">
              @if (laboratorio(); as lab) {
                <app-status-badge [status]="lab.estadoOperacional" [label]="estadoLabel()" />
              }

              <button
                type="button"
                aria-label="Fechar janela"
                class="rounded-lg border border-slate-200 p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                (click)="close.emit()"
              >
                <span aria-hidden="true">✕</span>
              </button>
            </div>
          </div>

          <div class="space-y-5 p-6">
            @if (loading()) {
              <div
                role="status"
                class="rounded-xl border border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-600"
              >
                Carregando equipamentos do laboratório...
              </div>
            } @else if (errorMessage()) {
              <div
                role="alert"
                class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
              >
                {{ errorMessage() }}
              </div>
            } @else if (laboratorio(); as lab) {
              @if (lab.estadoOperacional === 'INTERDITADO') {
                <div
                  role="alert"
                  class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium leading-relaxed text-rose-900"
                >
                  {{
                    lab.mensagemIndisponibilidade ||
                      'Este laboratório encontra-se temporariamente fechado para reformas/manutenção geral. Previsão de retorno: A definir'
                  }}
                </div>
              }

              <section class="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div class="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span class="font-semibold text-slate-800">Disponibilidade Operacional</span>
                  <span class="font-semibold text-slate-900 tabular-nums">
                    {{ lab.equipamentosOperacionais }} / {{ lab.equipamentosTotais }} operacionais
                    ({{ percentualOperacional() }}%)
                  </span>
                </div>

                <div
                  class="mt-2.5 h-2 w-full overflow-hidden rounded-full border border-slate-200 bg-slate-200/70"
                >
                  <div
                    class="h-full rounded-full transition-all"
                    [class]="progressBarClass()"
                    [style.width.%]="percentualOperacional()"
                  ></div>
                </div>

                <dl
                  class="mt-4 grid grid-cols-2 gap-3 border-t border-slate-200 pt-3 text-xs sm:grid-cols-4"
                >
                  <div>
                    <dt class="font-medium text-slate-500">Operacionais</dt>
                    <dd class="mt-0.5 text-sm font-bold text-slate-900 tabular-nums">
                      {{ lab.equipamentosOperacionais }}
                    </dd>
                  </div>
                  <div>
                    <dt class="font-medium text-slate-500">Com Defeito</dt>
                    <dd class="mt-0.5 text-sm font-bold text-slate-900 tabular-nums">
                      {{ lab.equipamentosComDefeito }}
                    </dd>
                  </div>
                  <div>
                    <dt class="font-medium text-slate-500">Em Manutenção</dt>
                    <dd class="mt-0.5 text-sm font-bold text-slate-900 tabular-nums">
                      {{ lab.equipamentosEmManutencao }}
                    </dd>
                  </div>
                  <div>
                    <dt class="font-medium text-slate-500">Chamados Abertos</dt>
                    <dd class="mt-0.5 text-sm font-bold text-slate-900 tabular-nums">
                      {{ lab.chamadosManutencaoAbertos }}
                    </dd>
                  </div>
                </dl>
              </section>

              <section class="space-y-2.5">
                <h3 class="text-sm font-semibold text-slate-900">Equipamentos por Categoria</h3>

                @if (lab.categoriasEquipamentos.length === 0) {
                  <div
                    role="status"
                    class="rounded-xl border border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-600"
                  >
                    Nenhum equipamento ativo cadastrado neste laboratório.
                  </div>
                } @else {
                  <div class="overflow-x-auto rounded-xl border border-slate-200">
                    <table class="min-w-full divide-y divide-slate-200 text-left text-sm">
                      <thead
                        class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600"
                      >
                        <tr>
                          <th class="px-4 py-2.5">Categoria</th>
                          <th class="px-4 py-2.5 text-right">Total</th>
                          <th class="px-4 py-2.5 text-right">Operacionais</th>
                          <th class="px-4 py-2.5 text-right">Com Defeito</th>
                          <th class="px-4 py-2.5 text-right">Em Manutenção</th>
                        </tr>
                      </thead>
                      <tbody class="divide-y divide-slate-200 bg-white">
                        @for (item of lab.categoriasEquipamentos; track item.categoria) {
                          <tr>
                            <td class="px-4 py-2.5 font-medium text-slate-900">
                              {{ item.categoria }}
                            </td>
                            <td
                              class="px-4 py-2.5 text-right font-semibold text-slate-800 tabular-nums"
                            >
                              {{ item.quantidadeTotal }}
                            </td>
                            <td
                              class="px-4 py-2.5 text-right text-ifce-700 font-semibold tabular-nums"
                            >
                              {{ item.quantidadeOperacional }}
                            </td>
                            <td class="px-4 py-2.5 text-right text-slate-700 tabular-nums">
                              {{ item.quantidadeComDefeito }}
                            </td>
                            <td class="px-4 py-2.5 text-right text-slate-700 tabular-nums">
                              {{ item.quantidadeEmManutencao }}
                            </td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                }
              </section>
            }
          </div>

          <div class="flex justify-end border-t border-slate-200 px-6 py-4">
            <button
              type="button"
              class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              (click)="close.emit()"
            >
              Fechar
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class LaboratorioPublicoDetalheModalComponent {
  readonly open = input.required<boolean>();
  readonly laboratorio = input<LaboratorioPublicoDetalhe | null>(null);
  readonly loading = input(false);
  readonly errorMessage = input<string | null>(null);

  readonly close = output<void>();

  protected readonly estadoLabel = computed(() => {
    const lab = this.laboratorio();
    return lab ? formatEstadoOperacionalLabel(lab.estadoOperacional) : '';
  });

  protected readonly percentualOperacional = computed(() => {
    const lab = this.laboratorio();
    if (!lab) {
      return 0;
    }
    return calcularPercentualOperacional(lab.equipamentosOperacionais, lab.equipamentosTotais);
  });

  protected readonly progressBarClass = computed(() => {
    switch (this.laboratorio()?.estadoOperacional) {
      case 'INTERDITADO':
        return 'bg-rose-500';
      case 'MANUTENCAO_PARCIAL':
        return 'bg-amber-500';
      default:
        return 'bg-ifce-700';
    }
  });

  protected onEscapeKey(): void {
    if (this.open()) {
      this.close.emit();
    }
  }

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.close.emit();
    }
  }
}
