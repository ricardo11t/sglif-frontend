import {
  ChangeDetectionStrategy,
  Component,
  effect,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { FormField, form, required, submit } from '@angular/forms/signals';
import {
  CATEGORIA_PROBLEMA_OPTIONS,
  CategoriaProblema,
  ChamadoDetalhe,
  PRIORIDADE_OPTIONS,
  PrioridadeChamado,
  TecnicoChamadoOption,
  TriarChamadoPayload,
} from '../chamado.models';

interface TriagemModel {
  categoriaProblema: CategoriaProblema;
  prioridade: PrioridadeChamado;
  idTecnicoAtribuido: string;
}

@Component({
  selector: 'app-triagem-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField],
  template: `
    @if (open() && chamado(); as ch) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px] animate-fade-in"
        role="dialog"
        aria-modal="true"
        aria-labelledby="triagem-title"
      >
        <div
          class="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl animate-slide-up"
        >
          <div class="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div>
              <h2 id="triagem-title" class="text-lg font-semibold text-slate-900">
                Triagem e Priorização (UC07)
              </h2>
              <p class="text-xs font-mono text-ifce-800">{{ ch.protocolo }}</p>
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
              <label for="tri-cat" class="block text-sm font-medium text-slate-700">
                Categoria do Problema *
              </label>
              <select
                id="tri-cat"
                class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                [formField]="triagemForm.categoriaProblema"
              >
                @for (opt of categoriaOptions; track opt.value) {
                  <option [value]="opt.value">{{ opt.label }}</option>
                }
              </select>
            </div>

            <div>
              <label for="tri-prio" class="block text-sm font-medium text-slate-700">
                Prioridade (RF-18) *
              </label>
              <select
                id="tri-prio"
                class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                [formField]="triagemForm.prioridade"
              >
                @for (opt of prioridadeOptions; track opt.value) {
                  <option [value]="opt.value">{{ opt.label }}</option>
                }
              </select>
            </div>

            <div>
              <label for="tri-tec" class="block text-sm font-medium text-slate-700">
                Técnico Responsável *
              </label>
              <select
                id="tri-tec"
                class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                [formField]="triagemForm.idTecnicoAtribuido"
              >
                <option value="">Selecione o técnico...</option>
                @for (tec of tecnicos(); track tec.id) {
                  <option [value]="tec.id">
                    {{ tec.nomeCompleto }} ({{ tec.perfilAcesso }})
                  </option>
                }
              </select>
              @if (
                triagemForm.idTecnicoAtribuido().touched() &&
                triagemForm.idTecnicoAtribuido().errors().length
              ) {
                <p class="mt-1 text-xs font-medium text-rose-700">
                  {{ triagemForm.idTecnicoAtribuido().errors()[0].message }}
                </p>
              }
            </div>

            <div class="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
              <button
                type="button"
                class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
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
                  Salvando...
                } @else {
                  Confirmar Triagem
                }
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
})
export class TriagemModalComponent {
  readonly open = input.required<boolean>();
  readonly chamado = input<ChamadoDetalhe | null>(null);
  readonly tecnicos = input.required<TecnicoChamadoOption[]>();
  readonly saving = input(false);
  readonly serverError = input<string | null>(null);

  readonly close = output<void>();
  readonly submitForm = output<TriarChamadoPayload>();

  protected readonly categoriaOptions = CATEGORIA_PROBLEMA_OPTIONS;
  protected readonly prioridadeOptions = PRIORIDADE_OPTIONS;

  protected readonly triagemModel = signal<TriagemModel>({
    categoriaProblema: 'HARDWARE',
    prioridade: 'MEDIA',
    idTecnicoAtribuido: '',
  });

  protected readonly triagemForm = form(this.triagemModel, (f) => {
    required(f.idTecnicoAtribuido, { message: 'Selecione o técnico responsável.' });
  });

  constructor() {
    effect(() => {
      const ch = this.chamado();
      if (this.open() && ch) {
        untracked(() => {
          this.triagemModel.set({
            categoriaProblema: ch.categoriaProblema,
            prioridade: ch.prioridade,
            idTecnicoAtribuido: ch.idTecnicoAtribuido ? String(ch.idTecnicoAtribuido) : '',
          });
          this.triagemForm().reset();
        });
      }
    });
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    await submit(this.triagemForm, async () => {
      const value = this.triagemModel();
      this.submitForm.emit({
        categoriaProblema: value.categoriaProblema,
        prioridade: value.prioridade,
        idTecnicoAtribuido: Number(value.idTecnicoAtribuido),
      });
    });
  }
}
