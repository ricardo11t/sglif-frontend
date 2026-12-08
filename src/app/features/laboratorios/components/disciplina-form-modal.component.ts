import {
  ChangeDetectionStrategy,
  Component,
  effect,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { FormField, form, maxLength, required, submit } from '@angular/forms/signals';
import { ProblemViolation } from '../../../shared/models/api.models';
import { DocenteOption } from '../laboratorio.models';

export interface DisciplinaFormValue {
  codigo: string;
  nome: string;
  periodoLetivo: string;
  idDocente: number;
}

@Component({
  selector: 'app-disciplina-form-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField],
  template: `
    @if (open()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px] animate-fade-in"
        role="dialog"
        aria-modal="true"
        aria-labelledby="disciplina-modal-title"
      >
        <div
          class="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl animate-slide-up"
        >
          <div class="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div>
              <h2 id="disciplina-modal-title" class="text-lg font-semibold text-slate-900">
                Cadastrar Disciplina (RF-03)
              </h2>
              @if (laboratorioNome()) {
                <p class="text-xs text-slate-500">Laboratório: {{ laboratorioNome() }}</p>
              }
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
            <div class="rounded-xl border border-ifce-200 bg-ifce-50/70 px-3.5 py-2.5 text-xs text-ifce-900">
              Ao cadastrar a disciplina, o docente selecionado recebe automaticamente um vínculo
              <strong>DISCIPLINA</strong> para este laboratório.
            </div>

            @if (serverError()) {
              <div
                class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                role="alert"
              >
                <p class="font-semibold">{{ serverError() }}</p>
                @if (fieldErrors().length > 0) {
                  <ul class="mt-1.5 list-disc pl-5 text-xs">
                    @for (err of fieldErrors(); track err.field + err.message) {
                      <li>
                        <strong>{{ err.field }}:</strong> {{ err.message }}
                      </li>
                    }
                  </ul>
                }
              </div>
            }

            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label for="disc-codigo" class="block text-sm font-medium text-slate-700">
                  Código
                </label>
                <input
                  id="disc-codigo"
                  type="text"
                  placeholder="Ex.: INF042"
                  class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                  [formField]="disciplinaForm.codigo"
                />
                @if (
                  disciplinaForm.codigo().touched() && disciplinaForm.codigo().errors().length
                ) {
                  <p class="mt-1 text-xs font-medium text-rose-700">
                    {{ disciplinaForm.codigo().errors()[0].message }}
                  </p>
                }
              </div>

              <div>
                <label for="disc-periodo" class="block text-sm font-medium text-slate-700">
                  Período letivo
                </label>
                <input
                  id="disc-periodo"
                  type="text"
                  placeholder="Ex.: 2026.1"
                  class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                  [formField]="disciplinaForm.periodoLetivo"
                />
                @if (
                  disciplinaForm.periodoLetivo().touched() &&
                  disciplinaForm.periodoLetivo().errors().length
                ) {
                  <p class="mt-1 text-xs font-medium text-rose-700">
                    {{ disciplinaForm.periodoLetivo().errors()[0].message }}
                  </p>
                }
              </div>
            </div>

            <div>
              <label for="disc-nome" class="block text-sm font-medium text-slate-700">
                Nome da disciplina
              </label>
              <input
                id="disc-nome"
                type="text"
                placeholder="Ex.: Redes de Computadores I"
                class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                [formField]="disciplinaForm.nome"
              />
              @if (disciplinaForm.nome().touched() && disciplinaForm.nome().errors().length) {
                <p class="mt-1 text-xs font-medium text-rose-700">
                  {{ disciplinaForm.nome().errors()[0].message }}
                </p>
              }
            </div>

            <div>
              <label for="disc-docente" class="block text-sm font-medium text-slate-700">
                Docente responsável
              </label>
              <select
                id="disc-docente"
                class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                [formField]="disciplinaForm.idDocente"
              >
                <option value="">Selecione um docente ativo...</option>
                @for (docente of docentes(); track docente.id) {
                  <option [value]="'' + docente.id">
                    {{ docente.nomeCompleto }} ({{ docente.matriculaSiape }})
                  </option>
                }
              </select>
              @if (
                disciplinaForm.idDocente().touched() &&
                disciplinaForm.idDocente().errors().length
              ) {
                <p class="mt-1 text-xs font-medium text-rose-700">
                  {{ disciplinaForm.idDocente().errors()[0].message }}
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
                  Cadastrando...
                } @else {
                  Salvar Disciplina
                }
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
})
export class DisciplinaFormModalComponent {
  readonly open = input.required<boolean>();
  readonly docentes = input<readonly DocenteOption[]>([]);
  readonly laboratorioNome = input('');
  readonly saving = input(false);
  readonly serverError = input<string | null>(null);
  readonly fieldErrors = input<readonly ProblemViolation[]>([]);

  readonly save = output<DisciplinaFormValue>();
  readonly close = output<void>();

  protected readonly model = signal({
    codigo: '',
    nome: '',
    periodoLetivo: '',
    idDocente: '',
  });

  protected readonly disciplinaForm = form(this.model, (schema) => {
    required(schema.codigo, { message: 'Código da disciplina é obrigatório.' });
    maxLength(schema.codigo, 20, { message: 'Código deve ter no máximo 20 caracteres.' });

    required(schema.nome, { message: 'Nome da disciplina é obrigatório.' });
    maxLength(schema.nome, 120, { message: 'Nome deve ter no máximo 120 caracteres.' });

    required(schema.periodoLetivo, { message: 'Período letivo é obrigatório.' });
    maxLength(schema.periodoLetivo, 15, {
      message: 'Período letivo deve ter no máximo 15 caracteres.',
    });

    required(schema.idDocente, { message: 'Selecione um docente ativo.' });
  });

  constructor() {
    effect(() => {
      if (!this.open()) {
        return;
      }

      untracked(() => {
        this.disciplinaForm().reset({
          codigo: '',
          nome: '',
          periodoLetivo: '',
          idDocente: '',
        });
      });
    });
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();

    void submit(this.disciplinaForm, async () => {
      const current = this.model();
      this.save.emit({
        codigo: current.codigo.trim().toUpperCase(),
        nome: current.nome.trim(),
        periodoLetivo: current.periodoLetivo.trim(),
        idDocente: Number(current.idDocente),
      });
    });
  }
}
