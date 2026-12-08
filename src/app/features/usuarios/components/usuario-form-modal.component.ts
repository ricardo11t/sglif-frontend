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
  email,
  form,
  hidden,
  maxLength,
  minLength,
  required,
  submit,
} from '@angular/forms/signals';
import { PerfilAcesso } from '../../../core/auth/auth.models';
import { ProblemViolation } from '../../../shared/models/api.models';
import { Usuario } from '../usuario.models';

export interface UsuarioFormValue {
  nomeCompleto: string;
  matriculaSiape: string;
  emailInstitucional: string;
  perfilAcesso: PerfilAcesso;
  senha?: string;
}

@Component({
  selector: 'app-usuario-form-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField],
  template: `
    @if (open()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px] animate-fade-in"
        role="dialog"
        aria-modal="true"
        aria-labelledby="usuario-modal-title"
      >
        <div
          class="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl animate-slide-up"
        >
          <div class="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <h2 id="usuario-modal-title" class="text-lg font-semibold text-slate-900">
              {{ isEdit() ? 'Editar Usuário' : 'Novo Usuário' }}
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
              <label for="usr-nome" class="block text-sm font-medium text-slate-700">
                Nome completo
              </label>
              <input
                id="usr-nome"
                type="text"
                placeholder="Ex.: Maria Silva Santos"
                class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                [formField]="usuarioForm.nomeCompleto"
              />
              @if (
                usuarioForm.nomeCompleto().touched() &&
                usuarioForm.nomeCompleto().errors().length
              ) {
                <p class="mt-1 text-xs font-medium text-rose-700">
                  {{ usuarioForm.nomeCompleto().errors()[0].message }}
                </p>
              }
            </div>

            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label for="usr-matricula" class="block text-sm font-medium text-slate-700">
                  Matrícula / SIAPE
                </label>
                <input
                  id="usr-matricula"
                  type="text"
                  placeholder="Ex.: 20261010"
                  class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                  [formField]="usuarioForm.matriculaSiape"
                />
                @if (
                  usuarioForm.matriculaSiape().touched() &&
                  usuarioForm.matriculaSiape().errors().length
                ) {
                  <p class="mt-1 text-xs font-medium text-rose-700">
                    {{ usuarioForm.matriculaSiape().errors()[0].message }}
                  </p>
                }
              </div>

              <div>
                <label for="usr-perfil" class="block text-sm font-medium text-slate-700">
                  Perfil de acesso
                </label>
                <select
                  id="usr-perfil"
                  class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                  [formField]="usuarioForm.perfilAcesso"
                >
                  <option value="ADMINISTRADOR">Administrador</option>
                  <option value="DOCENTE">Docente</option>
                  <option value="TECNICO">Técnico</option>
                  <option value="ALUNO">Aluno</option>
                </select>
                @if (
                  usuarioForm.perfilAcesso().touched() &&
                  usuarioForm.perfilAcesso().errors().length
                ) {
                  <p class="mt-1 text-xs font-medium text-rose-700">
                    {{ usuarioForm.perfilAcesso().errors()[0].message }}
                  </p>
                }
              </div>
            </div>

            <div>
              <label for="usr-email" class="block text-sm font-medium text-slate-700">
                E-mail institucional
              </label>
              <input
                id="usr-email"
                type="email"
                placeholder="nome@ifce.edu.br ou nome@aluno.ifce.edu.br"
                class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                [formField]="usuarioForm.emailInstitucional"
              />
              @if (
                usuarioForm.emailInstitucional().touched() &&
                usuarioForm.emailInstitucional().errors().length
              ) {
                <p class="mt-1 text-xs font-medium text-rose-700">
                  {{ usuarioForm.emailInstitucional().errors()[0].message }}
                </p>
              }
            </div>

            @if (!usuarioForm.senha().hidden()) {
              <div>
                <label for="usr-senha" class="block text-sm font-medium text-slate-700">
                  Senha inicial (mínimo 8 caracteres)
                </label>
                <input
                  id="usr-senha"
                  type="password"
                  autocomplete="new-password"
                  class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                  [formField]="usuarioForm.senha"
                />
                @if (usuarioForm.senha().touched() && usuarioForm.senha().errors().length) {
                  <p class="mt-1 text-xs font-medium text-rose-700">
                    {{ usuarioForm.senha().errors()[0].message }}
                  </p>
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
                  Cadastrar Usuário
                }
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
})
export class UsuarioFormModalComponent {
  readonly open = input.required<boolean>();
  readonly usuario = input<Usuario | null>(null);
  readonly saving = input(false);
  readonly serverError = input<string | null>(null);
  readonly fieldErrors = input<readonly ProblemViolation[]>([]);

  readonly save = output<UsuarioFormValue>();
  readonly close = output<void>();

  protected readonly isEdit = computed(() => this.usuario() !== null);

  protected readonly model = signal<{
    nomeCompleto: string;
    matriculaSiape: string;
    emailInstitucional: string;
    perfilAcesso: PerfilAcesso;
    senha: string;
  }>({
    nomeCompleto: '',
    matriculaSiape: '',
    emailInstitucional: '',
    perfilAcesso: 'DOCENTE',
    senha: '',
  });

  protected readonly usuarioForm = form(this.model, (schema) => {
    required(schema.nomeCompleto, { message: 'Nome completo é obrigatório.' });
    minLength(schema.nomeCompleto, 2, {
      message: 'Nome completo deve ter ao menos 2 caracteres.',
    });
    maxLength(schema.nomeCompleto, 100, {
      message: 'Nome completo deve ter no máximo 100 caracteres.',
    });

    required(schema.matriculaSiape, { message: 'Matrícula ou SIAPE é obrigatório.' });
    minLength(schema.matriculaSiape, 3, {
      message: 'Matrícula ou SIAPE deve ter ao menos 3 caracteres.',
    });
    maxLength(schema.matriculaSiape, 20, {
      message: 'Matrícula ou SIAPE deve ter no máximo 20 caracteres.',
    });

    required(schema.emailInstitucional, { message: 'E-mail institucional é obrigatório.' });
    email(schema.emailInstitucional, { message: 'Informe um e-mail institucional válido.' });
    maxLength(schema.emailInstitucional, 100, {
      message: 'E-mail institucional deve ter no máximo 100 caracteres.',
    });

    required(schema.perfilAcesso, { message: 'Perfil de acesso é obrigatório.' });

    hidden(schema.senha, { when: () => this.usuario() !== null });
    required(schema.senha, {
      message: 'Senha inicial é obrigatória.',
      when: () => this.usuario() === null,
    });
    minLength(schema.senha, 8, {
      message: 'A senha deve possuir no mínimo 8 caracteres.',
      when: () => this.usuario() === null,
    });
  });

  constructor() {
    effect(() => {
      const isOpen = this.open();
      const target = this.usuario();

      if (!isOpen) {
        return;
      }

      untracked(() => {
        if (target) {
          this.usuarioForm().reset({
            nomeCompleto: target.nomeCompleto,
            matriculaSiape: target.matriculaSiape,
            emailInstitucional: target.emailInstitucional,
            perfilAcesso: target.perfilAcesso,
            senha: '',
          });
        } else {
          this.usuarioForm().reset({
            nomeCompleto: '',
            matriculaSiape: '',
            emailInstitucional: '',
            perfilAcesso: 'DOCENTE',
            senha: '',
          });
        }
      });
    });
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();

    void submit(this.usuarioForm, async () => {
      const current = this.model();
      const payload: UsuarioFormValue = {
        nomeCompleto: current.nomeCompleto.trim(),
        matriculaSiape: current.matriculaSiape.trim(),
        emailInstitucional: current.emailInstitucional.trim().toLowerCase(),
        perfilAcesso: current.perfilAcesso,
        ...(this.isEdit() ? {} : { senha: current.senha }),
      };

      this.save.emit(payload);
    });
  }
}
