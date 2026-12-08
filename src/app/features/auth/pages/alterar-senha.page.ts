import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormField, form, minLength, required, submit, validate } from '@angular/forms/signals';
import { AuthService } from '../../../core/auth/auth.service';
import { extractProblemDetail } from '../../../shared/models/api.models';
import { ToastService } from '../../../shared/services/toast.service';

@Component({
  selector: 'app-alterar-senha-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField, RouterLink],
  template: `
    <div class="mx-auto max-w-xl">
      <div class="mb-6">
        <h1 class="text-2xl font-bold tracking-tight text-slate-900">Alterar Senha</h1>
        <p class="mt-1 text-sm text-slate-600">
          Por segurança, ao redefinir sua senha todas as sessões anteriores serão encerradas e será
          necessário autenticar novamente.
        </p>
      </div>

      <div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <form class="space-y-5" (submit)="onSubmit($event)" novalidate>
          @if (errorMessage()) {
            <div
              class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
              role="alert"
            >
              {{ errorMessage() }}
            </div>
          }

          <div>
            <label for="senhaAtual" class="block text-sm font-medium text-slate-700">
              Senha atual
            </label>
            <input
              id="senhaAtual"
              type="password"
              autocomplete="current-password"
              class="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
              [formField]="passwordForm.senhaAtual"
            />
            @if (passwordForm.senhaAtual().touched() && passwordForm.senhaAtual().errors().length) {
              <p class="mt-1.5 text-xs font-medium text-rose-700">
                {{ passwordForm.senhaAtual().errors()[0].message }}
              </p>
            }
          </div>

          <div>
            <label for="novaSenha" class="block text-sm font-medium text-slate-700">
              Nova senha (mínimo 8 caracteres)
            </label>
            <input
              id="novaSenha"
              type="password"
              autocomplete="new-password"
              class="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
              [formField]="passwordForm.novaSenha"
            />
            @if (passwordForm.novaSenha().touched() && passwordForm.novaSenha().errors().length) {
              <p class="mt-1.5 text-xs font-medium text-rose-700">
                {{ passwordForm.novaSenha().errors()[0].message }}
              </p>
            }
          </div>

          <div>
            <label for="confirmarNovaSenha" class="block text-sm font-medium text-slate-700">
              Confirmar nova senha
            </label>
            <input
              id="confirmarNovaSenha"
              type="password"
              autocomplete="new-password"
              class="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
              [formField]="passwordForm.confirmarNovaSenha"
            />
            @if (
              passwordForm.confirmarNovaSenha().touched() &&
              passwordForm.confirmarNovaSenha().errors().length
            ) {
              <p class="mt-1.5 text-xs font-medium text-rose-700">
                {{ passwordForm.confirmarNovaSenha().errors()[0].message }}
              </p>
            }
          </div>

          <div class="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <a
              routerLink="/inicio"
              class="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Cancelar
            </a>
            <button
              type="submit"
              class="inline-flex items-center justify-center rounded-lg bg-ifce-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-ifce-800 disabled:opacity-60"
              [disabled]="submitting()"
            >
              @if (submitting()) {
                Salvando...
              } @else {
                Atualizar Senha
              }
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class AlterarSenhaPage {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toastService = inject(ToastService);

  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly model = signal({
    senhaAtual: '',
    novaSenha: '',
    confirmarNovaSenha: '',
  });

  protected readonly passwordForm = form(this.model, (schema) => {
    required(schema.senhaAtual, { message: 'Informe sua senha atual.' });
    required(schema.novaSenha, { message: 'Informe a nova senha.' });
    minLength(schema.novaSenha, 8, { message: 'A nova senha deve ter no mínimo 8 caracteres.' });
    required(schema.confirmarNovaSenha, { message: 'Confirme a nova senha.' });
    validate(schema.confirmarNovaSenha, ({ value, valueOf }) => {
      if (value() && value() !== valueOf(schema.novaSenha)) {
        return { kind: 'mismatch', message: 'A confirmação de senha não confere.' };
      }
      return undefined;
    });
  });

  protected onSubmit(event: Event): void {
    event.preventDefault();
    this.errorMessage.set(null);

    void submit(this.passwordForm, async () => {
      const { senhaAtual, novaSenha } = this.model();
      this.submitting.set(true);

      this.authService.alterarSenha({ senhaAtual, novaSenha }).subscribe({
        next: () => {
          this.submitting.set(false);
          this.authService.clearSession();
          this.toastService.success(
            'Senha alterada com sucesso. Entre novamente com sua nova senha.',
          );
          void this.router.navigate(['/login']);
        },
        error: (error: unknown) => {
          this.submitting.set(false);
          const problem = extractProblemDetail(error);
          this.errorMessage.set(problem.detail || 'Não foi possível alterar a senha.');
        },
      });
    });
  }
}
