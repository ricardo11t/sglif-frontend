import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { FormField, form, maxLength, required, submit } from '@angular/forms/signals';
import { Equipamento, LaboratorioOption, SolicitarMovimentacaoPayload } from '../inventario.models';

@Component({
  selector: 'app-movimentacao-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField],
  template: `
    @if (open() && equipamento(); as eq) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px] animate-fade-in"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mov-modal-title"
      >
        <div
          class="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl animate-slide-up"
        >
          <div class="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <h2 id="mov-modal-title" class="text-lg font-semibold text-slate-900">
              Solicitar Movimentação de Ativo (UC06)
            </h2>
            <button
              type="button"
              class="rounded-md px-2 py-1 text-sm text-slate-500 hover:bg-slate-100 hover:text-slate-700"
              [disabled]="saving()"
              (click)="close.emit()"
              aria-label="Fechar janela"
            >
              ✕
            </button>
          </div>

          <form class="space-y-4 p-6" (submit)="onSubmit($event)" novalidate>
            <div class="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm">
              <p class="font-semibold text-slate-900">
                {{ eq.categoria }} —
                <span class="font-mono text-ifce-800">
                  {{ eq.numeroPatrimonio || eq.tagInterna }}
                </span>
              </p>
              <p class="mt-1 text-xs text-slate-600">
                Origem atual: <strong>{{ eq.laboratorioNome }}</strong> ({{ eq.laboratorioBloco }} •
                Sala {{ eq.laboratorioSala }})
              </p>
            </div>

            @if (serverError()) {
              <div
                class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
                role="alert"
              >
                {{ serverError() }}
              </div>
            }

            <div>
              <label for="mov-destino" class="block text-sm font-medium text-slate-700">
                Laboratório de Destino
              </label>
              <select
                id="mov-destino"
                class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                [formField]="movForm.idLaboratorioDestino"
              >
                <option value="">Selecione o laboratório de destino...</option>
                @for (lab of destinosDisponiveis(); track lab.id) {
                  <option [value]="lab.id">
                    {{ lab.nomeIdentificacao }} ({{ lab.bloco }} • Sala {{ lab.sala }})
                    @if (lab.statusLaboratorio === 'INATIVO') {
                      [INATIVO]
                    }
                  </option>
                }
              </select>
              @if (
                movForm.idLaboratorioDestino().touched() &&
                movForm.idLaboratorioDestino().errors().length
              ) {
                <p class="mt-1 text-xs font-medium text-rose-700">
                  {{ movForm.idLaboratorioDestino().errors()[0].message }}
                </p>
              }
              @if (destinoSelecionadoInativo()) {
                <p class="mt-1 text-xs font-medium text-amber-700">
                  Atenção: este laboratório encontra-se inativo; o backend bloqueará a transferência
                  (UC06-E1).
                </p>
              }
            </div>

            <div>
              <label for="mov-justificativa" class="block text-sm font-medium text-slate-700">
                Justificativa Operacional
              </label>
              <textarea
                id="mov-justificativa"
                rows="3"
                placeholder="Descreva o motivo do remanejamento entre laboratórios..."
                class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                [formField]="movForm.justificativa"
              ></textarea>
              @if (movForm.justificativa().touched() && movForm.justificativa().errors().length) {
                <p class="mt-1 text-xs font-medium text-rose-700">
                  {{ movForm.justificativa().errors()[0].message }}
                </p>
              }
            </div>

            <div class="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                [disabled]="saving()"
                (click)="close.emit()"
              >
                Cancelar
              </button>
              <button
                type="submit"
                class="rounded-lg bg-ifce-700 px-5 py-2 text-sm font-semibold text-white transition hover:bg-ifce-800 disabled:opacity-50"
                [disabled]="saving()"
              >
                @if (saving()) {
                  Solicitando...
                } @else {
                  Registrar Movimentação
                }
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
})
export class MovimentacaoModalComponent {
  readonly open = input.required<boolean>();
  readonly equipamento = input<Equipamento | null>(null);
  readonly laboratorios = input<readonly LaboratorioOption[]>([]);
  readonly saving = input(false);
  readonly serverError = input<string | null>(null);

  readonly confirm = output<SolicitarMovimentacaoPayload>();
  readonly close = output<void>();

  protected readonly model = signal({
    idLaboratorioDestino: '',
    justificativa: '',
  });

  protected readonly destinosDisponiveis = computed(() => {
    const origemId = this.equipamento()?.idLaboratorio;
    return this.laboratorios().filter((lab) => lab.id !== origemId);
  });

  protected readonly destinoSelecionadoInativo = computed(() => {
    const destinoId = Number(this.model().idLaboratorioDestino);
    if (!destinoId) {
      return false;
    }
    return (
      this.destinosDisponiveis().find((lab) => lab.id === destinoId)?.statusLaboratorio ===
      'INATIVO'
    );
  });

  protected readonly movForm = form(this.model, (schema) => {
    required(schema.idLaboratorioDestino, {
      message: 'Selecione o laboratório de destino.',
    });
    required(schema.justificativa, {
      message: 'A justificativa da movimentação é obrigatória.',
    });
    maxLength(schema.justificativa, 2000, {
      message: 'Justificativa deve ter no máximo 2000 caracteres.',
    });
  });

  constructor() {
    effect(() => {
      if (!this.open()) {
        return;
      }
      untracked(() => {
        this.movForm().reset({
          idLaboratorioDestino: '',
          justificativa: '',
        });
      });
    });
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    const eq = this.equipamento();
    if (!eq) {
      return;
    }

    void submit(this.movForm, async () => {
      const current = this.model();
      this.confirm.emit({
        idEquipamento: eq.id,
        idLaboratorioDestino: Number(current.idLaboratorioDestino),
        justificativa: current.justificativa.trim(),
      });
    });
  }
}
