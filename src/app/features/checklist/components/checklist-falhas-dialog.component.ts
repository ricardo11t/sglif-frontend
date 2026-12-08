import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { GeracaoChamadosChecklistResponse } from '../checklist.models';

@Component({
  selector: 'app-checklist-falhas-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px] animate-fade-in"
        role="dialog"
        aria-modal="true"
        aria-labelledby="falhas-dialog-title"
      >
        <div
          class="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl animate-slide-up"
        >
          @if (!resultadoGeracao(); as ignored) {
            <h2 id="falhas-dialog-title" class="text-lg font-bold text-slate-900">
              Falhas Identificadas no Checklist (UC05-E1)
            </h2>

            <p class="mt-3 text-sm leading-relaxed text-slate-700">
              {{ mensagemPopUp() }}
            </p>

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
                class="min-h-11 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                [disabled]="loading()"
                (click)="recusar.emit()"
              >
                Concluir sem Abrir Chamados
              </button>

              <button
                type="button"
                class="min-h-11 rounded-lg bg-ifce-700 px-5 py-2 text-sm font-semibold text-white transition hover:bg-ifce-800 disabled:opacity-50"
                [disabled]="loading()"
                (click)="confirmar.emit()"
              >
                @if (loading()) {
                  Gerando Chamados...
                } @else {
                  Gerar Chamados Agora
                }
              </button>
            </div>
          } @else {
            @if (resultadoGeracao(); as resultado) {
              <h2 id="falhas-dialog-title" class="text-lg font-bold text-slate-900">
                Resumo da Abertura Automática de Chamados
              </h2>

              @if (resultado.chamadosCriados.length > 0) {
                <div class="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm">
                  <p class="font-semibold text-emerald-900">
                    Chamados de manutenção gerados ({{ resultado.chamadosCriados.length }}):
                  </p>
                  <ul class="mt-2 space-y-1 text-xs text-emerald-900">
                    @for (ch of resultado.chamadosCriados; track ch.idChamado) {
                      <li>
                        <strong class="font-mono">{{ ch.protocolo }}</strong> —
                        {{ ch.identificacaoEquipamento }}
                      </li>
                    }
                  </ul>
                </div>
              }

              @if (resultado.equipamentosIgnoradosJaAbertos.length > 0) {
                <div class="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                  {{ resultado.equipamentosIgnoradosJaAbertos.length }} equipamento(s) já
                  possuía(m) chamado de manutenção em aberto e não teve(tiveram) demanda duplicada.
                </div>
              }

              <div class="mt-6 flex justify-end">
                <button
                  type="button"
                  class="min-h-11 rounded-lg bg-ifce-700 px-5 py-2 text-sm font-semibold text-white transition hover:bg-ifce-800"
                  (click)="fecharResumo.emit()"
                >
                  Concluir
                </button>
              </div>
            }
          }
        </div>
      </div>
    }
  `,
})
export class ChecklistFalhasDialogComponent {
  readonly open = input.required<boolean>();
  readonly mensagemPopUp = input<string | null>(null);
  readonly loading = input(false);
  readonly errorMessage = input<string | null>(null);
  readonly resultadoGeracao = input<GeracaoChamadosChecklistResponse | null>(null);

  readonly confirmar = output<void>();
  readonly recusar = output<void>();
  readonly fecharResumo = output<void>();
}
