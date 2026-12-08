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
import {
  FormField,
  form,
  hidden,
  maxLength,
  min,
  minLength,
  required,
  submit,
} from '@angular/forms/signals';
import { ProblemViolation } from '../../../shared/models/api.models';
import { Laboratorio, StatusLaboratorio } from '../laboratorio.models';

export interface LaboratorioFormValue {
  nomeIdentificacao: string;
  bloco: string;
  sala: string;
  curso: string | null;
  capacidadeAlunos: number | null;
  statusLaboratorio?: StatusLaboratorio;
  previsaoRetorno?: string | null;
}

@Component({
  selector: 'app-laboratorio-form-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField],
  template: `
    @if (open()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px] animate-fade-in"
        role="dialog"
        aria-modal="true"
        aria-labelledby="lab-modal-title"
      >
        <div
          class="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl animate-slide-up"
        >
          <div class="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <h2 id="lab-modal-title" class="text-lg font-semibold text-slate-900">
              {{ isEdit() ? 'Editar Laboratório' : 'Novo Laboratório' }}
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

            <div>
              <label for="lab-nome" class="block text-sm font-medium text-slate-700">
                Nome / Identificação do Laboratório
              </label>
              <input
                id="lab-nome"
                type="text"
                placeholder="Ex.: Laboratório de Redes e Segurança"
                class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                [formField]="labForm.nomeIdentificacao"
              />
              @if (
                labForm.nomeIdentificacao().touched() &&
                labForm.nomeIdentificacao().errors().length
              ) {
                <p class="mt-1 text-xs font-medium text-rose-700">
                  {{ labForm.nomeIdentificacao().errors()[0].message }}
                </p>
              }
            </div>

            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label for="lab-bloco" class="block text-sm font-medium text-slate-700">
                  Bloco
                </label>
                <input
                  id="lab-bloco"
                  type="text"
                  placeholder="Ex.: Bloco A"
                  class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                  [formField]="labForm.bloco"
                />
                @if (labForm.bloco().touched() && labForm.bloco().errors().length) {
                  <p class="mt-1 text-xs font-medium text-rose-700">
                    {{ labForm.bloco().errors()[0].message }}
                  </p>
                }
              </div>

              <div>
                <label for="lab-sala" class="block text-sm font-medium text-slate-700">
                  Sala
                </label>
                <input
                  id="lab-sala"
                  type="text"
                  placeholder="Ex.: 104"
                  class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                  [formField]="labForm.sala"
                />
                @if (labForm.sala().touched() && labForm.sala().errors().length) {
                  <p class="mt-1 text-xs font-medium text-rose-700">
                    {{ labForm.sala().errors()[0].message }}
                  </p>
                }
              </div>
            </div>

            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label for="lab-curso" class="block text-sm font-medium text-slate-700">
                  Curso vinculado (opcional)
                </label>
                <input
                  id="lab-curso"
                  type="text"
                  placeholder="Ex.: Ciência da Computação"
                  class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                  [formField]="labForm.curso"
                />
              </div>

              <div>
                <label for="lab-capacidade" class="block text-sm font-medium text-slate-700">
                  Capacidade (alunos)
                </label>
                <input
                  id="lab-capacidade"
                  type="number"
                  class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                  [formField]="labForm.capacidadeAlunos"
                />
                @if (
                  labForm.capacidadeAlunos().touched() &&
                  labForm.capacidadeAlunos().errors().length
                ) {
                  <p class="mt-1 text-xs font-medium text-rose-700">
                    {{ labForm.capacidadeAlunos().errors()[0].message }}
                  </p>
                }
              </div>
            </div>

            @if (!labForm.statusLaboratorio().hidden()) {
              <div class="grid gap-4 sm:grid-cols-2">
                <div>
                  <label for="lab-status" class="block text-sm font-medium text-slate-700">
                    Status inicial
                  </label>
                  <select
                    id="lab-status"
                    class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                    [formField]="labForm.statusLaboratorio"
                  >
                    <option value="ATIVO">Ativo</option>
                    <option value="INATIVO">Inativo</option>
                  </select>
                </div>

                @if (!labForm.previsaoRetorno().hidden()) {
                  <div>
                    <label for="lab-retorno" class="block text-sm font-medium text-slate-700">
                      Previsão de retorno
                    </label>
                    <input
                      id="lab-retorno"
                      type="date"
                      class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                      [formField]="labForm.previsaoRetorno"
                    />
                  </div>
                }
              </div>
            }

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
                  Salvando...
                } @else if (isEdit()) {
                  Salvar Alterações
                } @else {
                  Cadastrar Laboratório
                }
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
})
export class LaboratorioFormModalComponent {
  readonly open = input.required<boolean>();
  readonly laboratorio = input<Laboratorio | null>(null);
  readonly saving = input(false);
  readonly serverError = input<string | null>(null);
  readonly fieldErrors = input<readonly ProblemViolation[]>([]);

  readonly save = output<LaboratorioFormValue>();
  readonly close = output<void>();

  protected readonly isEdit = computed(() => this.laboratorio() !== null);

  protected readonly model = signal<{
    nomeIdentificacao: string;
    bloco: string;
    sala: string;
    curso: string;
    capacidadeAlunos: number;
    statusLaboratorio: StatusLaboratorio;
    previsaoRetorno: string;
  }>({
    nomeIdentificacao: '',
    bloco: '',
    sala: '',
    curso: '',
    capacidadeAlunos: 20,
    statusLaboratorio: 'ATIVO',
    previsaoRetorno: '',
  });

  protected readonly labForm = form(this.model, (schema) => {
    required(schema.nomeIdentificacao, { message: 'Nome do laboratório é obrigatório.' });
    minLength(schema.nomeIdentificacao, 2, {
      message: 'Nome deve ter ao menos 2 caracteres.',
    });
    maxLength(schema.nomeIdentificacao, 80, {
      message: 'Nome deve ter no máximo 80 caracteres.',
    });

    required(schema.bloco, { message: 'Bloco é obrigatório.' });
    maxLength(schema.bloco, 20, { message: 'Bloco deve ter no máximo 20 caracteres.' });

    required(schema.sala, { message: 'Sala é obrigatória.' });
    maxLength(schema.sala, 20, { message: 'Sala deve ter no máximo 20 caracteres.' });

    maxLength(schema.curso, 80, { message: 'Curso deve ter no máximo 80 caracteres.' });
    min(schema.capacidadeAlunos, 0, { message: 'Capacidade não pode ser negativa.' });

    hidden(schema.statusLaboratorio, { when: () => this.laboratorio() !== null });
    hidden(schema.previsaoRetorno, {
      when: ({ valueOf }) =>
        this.laboratorio() !== null || valueOf(schema.statusLaboratorio) !== 'INATIVO',
    });
  });

  constructor() {
    effect(() => {
      const isOpen = this.open();
      const target = this.laboratorio();

      if (!isOpen) {
        return;
      }

      untracked(() => {
        if (target) {
          this.labForm().reset({
            nomeIdentificacao: target.nomeIdentificacao,
            bloco: target.bloco,
            sala: target.sala,
            curso: target.curso ?? '',
            capacidadeAlunos: target.capacidadeAlunos ?? 0,
            statusLaboratorio: target.statusLaboratorio,
            previsaoRetorno: target.previsaoRetorno ?? '',
          });
        } else {
          this.labForm().reset({
            nomeIdentificacao: '',
            bloco: '',
            sala: '',
            curso: '',
            capacidadeAlunos: 20,
            statusLaboratorio: 'ATIVO',
            previsaoRetorno: '',
          });
        }
      });
    });
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();

    void submit(this.labForm, async () => {
      const current = this.model();
      const payload: LaboratorioFormValue = {
        nomeIdentificacao: current.nomeIdentificacao.trim(),
        bloco: current.bloco.trim(),
        sala: current.sala.trim(),
        curso: current.curso.trim() || null,
        capacidadeAlunos: Number(current.capacidadeAlunos) || 0,
        ...(this.isEdit()
          ? {}
          : {
              statusLaboratorio: current.statusLaboratorio,
              previsaoRetorno:
                current.statusLaboratorio === 'INATIVO' && current.previsaoRetorno
                  ? current.previsaoRetorno
                  : null,
            }),
      };

      this.save.emit(payload);
    });
  }
}
