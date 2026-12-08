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
import { FormField, form, maxLength, required, submit, validate } from '@angular/forms/signals';
import { CriarSolicitacaoAcessoRequest, LaboratorioOpcao } from '../solicitacao-acesso.models';

interface NovaSolicitacaoModel {
  idLaboratorio: string;
  periodoAcessoInicio: string;
  periodoAcessoFim: string;
  justificativa: string;
}

@Component({
  selector: 'app-nova-solicitacao-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField],
  template: `
    @if (open()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px] animate-fade-in"
        role="dialog"
        aria-modal="true"
        aria-labelledby="nova-solicitacao-title"
      >
        <div
          class="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl animate-slide-up"
        >
          <div class="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div>
              <h2 id="nova-solicitacao-title" class="text-lg font-semibold text-slate-900">
                Nova Solicitação de Acesso Extra
              </h2>
              <p class="text-xs text-slate-500">
                Informe o laboratório, o período pretendido e a justificativa acadêmica para
                análise.
              </p>
            </div>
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
            @if (serverError()) {
              <div
                class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
                role="alert"
              >
                {{ serverError() }}
              </div>
            }

            <div>
              <label for="sol-lab" class="block text-sm font-medium text-slate-700">
                Laboratório *
              </label>
              <select
                id="sol-lab"
                class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                [formField]="solicitacaoForm.idLaboratorio"
                (change)="onLaboratorioChange($event)"
              >
                <option value="">Selecione o laboratório...</option>
                @for (lab of laboratorios(); track lab.id) {
                  <option [value]="lab.id">
                    {{ lab.nomeIdentificacao }} ({{ lab.bloco }} • Sala {{ lab.sala }})
                    @if (lab.vinculadoAoDocente) {
                      (Vínculo ativo)
                    }
                  </option>
                }
              </select>
              @if (
                solicitacaoForm.idLaboratorio().touched() &&
                solicitacaoForm.idLaboratorio().errors().length
              ) {
                <p class="mt-1 text-xs font-medium text-rose-700">
                  {{ solicitacaoForm.idLaboratorio().errors()[0].message }}
                </p>
              }
              @if (laboratorioSelecionadoVinculado()) {
                <p class="mt-1.5 text-xs font-medium text-amber-800">
                  Este laboratório já consta com vínculo ativo para o seu usuário.
                </p>
              }
            </div>

            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label for="sol-inicio" class="block text-sm font-medium text-slate-700">
                  Data de Início *
                </label>
                <input
                  id="sol-inicio"
                  type="date"
                  class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-ifce-700 focus:outline-none"
                  [formField]="solicitacaoForm.periodoAcessoInicio"
                />
                @if (
                  solicitacaoForm.periodoAcessoInicio().touched() &&
                  solicitacaoForm.periodoAcessoInicio().errors().length
                ) {
                  <p class="mt-1 text-xs font-medium text-rose-700">
                    {{ solicitacaoForm.periodoAcessoInicio().errors()[0].message }}
                  </p>
                }
              </div>

              <div>
                <label for="sol-fim" class="block text-sm font-medium text-slate-700">
                  Data de Término *
                </label>
                <input
                  id="sol-fim"
                  type="date"
                  class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-ifce-700 focus:outline-none"
                  [formField]="solicitacaoForm.periodoAcessoFim"
                />
                @if (
                  solicitacaoForm.periodoAcessoFim().touched() &&
                  solicitacaoForm.periodoAcessoFim().errors().length
                ) {
                  <p class="mt-1 text-xs font-medium text-rose-700">
                    {{ solicitacaoForm.periodoAcessoFim().errors()[0].message }}
                  </p>
                }
              </div>
            </div>

            <div>
              <label for="sol-justificativa" class="block text-sm font-medium text-slate-700">
                Justificativa *
              </label>
              <textarea
                id="sol-justificativa"
                rows="4"
                placeholder="Descreva a atividade acadêmica, reposição de aula, pesquisa ou extensão..."
                class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                [formField]="solicitacaoForm.justificativa"
              ></textarea>
              @if (
                solicitacaoForm.justificativa().touched() &&
                solicitacaoForm.justificativa().errors().length
              ) {
                <p class="mt-1 text-xs font-medium text-rose-700">
                  {{ solicitacaoForm.justificativa().errors()[0].message }}
                </p>
              }
            </div>

            <div class="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
              <button
                type="button"
                class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                [disabled]="saving()"
                (click)="close.emit()"
              >
                Cancelar
              </button>
              <button
                type="submit"
                class="rounded-lg bg-ifce-700 px-4 py-2 text-sm font-semibold text-white hover:bg-ifce-800 disabled:opacity-60"
                [disabled]="saving()"
              >
                @if (saving()) {
                  Enviando...
                } @else {
                  Enviar Solicitação
                }
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
})
export class NovaSolicitacaoModalComponent {
  readonly open = input.required<boolean>();
  readonly laboratorios = input.required<LaboratorioOpcao[]>();
  readonly saving = input(false);
  readonly serverError = input<string | null>(null);

  readonly close = output<void>();
  readonly submitForm = output<CriarSolicitacaoAcessoRequest>();

  protected readonly model = signal<NovaSolicitacaoModel>({
    idLaboratorio: '',
    periodoAcessoInicio: '',
    periodoAcessoFim: '',
    justificativa: '',
  });

  protected readonly solicitacaoForm = form(this.model, (f) => {
    required(f.idLaboratorio, { message: 'Selecione o laboratório desejado.' });
    required(f.periodoAcessoInicio, { message: 'Informe a data inicial do período de acesso.' });
    required(f.periodoAcessoFim, { message: 'Informe a data final do período de acesso.' });
    validate(f.periodoAcessoFim, ({ value, valueOf }) => {
      const fim = value();
      const inicio = valueOf(f.periodoAcessoInicio);
      if (fim && inicio && fim < inicio) {
        return {
          kind: 'invalidPeriod',
          message: 'Data final de acesso deve ser igual ou posterior à data inicial.',
        };
      }
      return undefined;
    });
    required(f.justificativa, { message: 'Informe a justificativa da solicitação.' });
    validate(f.justificativa, ({ value }) => {
      if (value() && !value().trim()) {
        return {
          kind: 'blankJustificativa',
          message: 'Informe a justificativa da solicitação.',
        };
      }
      return undefined;
    });
    maxLength(f.justificativa, 2000, {
      message: 'A justificativa deve ter no máximo 2000 caracteres.',
    });
  });

  protected readonly laboratorioSelecionadoVinculado = computed(() => {
    const selectedId = Number(this.model().idLaboratorio);
    if (!selectedId) {
      return false;
    }
    return this.laboratorios().some((lab) => lab.id === selectedId && lab.vinculadoAoDocente);
  });

  constructor() {
    effect(() => {
      if (this.open()) {
        untracked(() => {
          this.model.set({
            idLaboratorio: '',
            periodoAcessoInicio: '',
            periodoAcessoFim: '',
            justificativa: '',
          });
          this.solicitacaoForm().reset();
        });
      }
    });
  }

  protected onLaboratorioChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.model.update((prev) => ({
      ...prev,
      idLaboratorio: value,
    }));
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    await submit(this.solicitacaoForm, async () => {
      const value = this.model();
      this.submitForm.emit({
        idLaboratorio: Number(value.idLaboratorio),
        periodoAcessoInicio: value.periodoAcessoInicio,
        periodoAcessoFim: value.periodoAcessoFim,
        justificativa: value.justificativa.trim(),
      });
    });
  }
}
