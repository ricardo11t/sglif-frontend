import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormField, form, required, submit } from '@angular/forms/signals';
import { AuthService } from '../../../core/auth/auth.service';
import { extractProblemDetail } from '../../../shared/models/api.models';

@Component({
  selector: 'app-login-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField, RouterLink],
  template: `
    <div
      class="flex min-h-screen items-center justify-center bg-gradient-to-br from-ifce-950 via-ifce-800 to-slate-900 px-4 py-10"
    >
      <div class="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div class="bg-ifce-700 px-6 py-7 text-white sm:px-8">
          <div class="flex items-center gap-3">
            <div
              class="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 text-base font-bold tracking-tight"
            >
              IFCE
            </div>
            <div>
              <h1 class="text-xl font-bold tracking-tight">SGLIF</h1>
              <p class="text-xs text-ifce-100">Sistema de Gestão de Laboratórios do IFCE</p>
            </div>
          </div>
          <p class="mt-4 text-sm text-ifce-50/90">
            Acesse com sua matrícula/SIAPE ou e-mail institucional.
          </p>
        </div>

        <form class="space-y-5 px-6 py-7 sm:px-8" (submit)="onSubmit($event)" novalidate>
          @if (errorMessage()) {
            <div
              class="rounded-xl border p-3.5 text-sm"
              [class]="
                inactiveAccount()
                  ? 'border-amber-300 bg-amber-50 text-amber-950'
                  : 'border-rose-200 bg-rose-50 text-rose-800'
              "
              role="alert"
            >
              <p class="font-semibold">
                {{ inactiveAccount() ? 'Conta Inativa' : 'Falha na autenticação' }}
              </p>
              <p class="mt-0.5">{{ errorMessage() }}</p>
            </div>
          }

          <div>
            <label for="login" class="block text-sm font-medium text-slate-700">
              Matrícula / SIAPE ou E-mail institucional
            </label>
            <input
              id="login"
              type="text"
              autocomplete="username"
              placeholder="ex.: admin@ifce.edu.br ou 2026001"
              class="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-ifce-700 focus:outline-none"
              [formField]="loginForm.login"
            />
            @if (loginForm.login().touched() && loginForm.login().errors().length > 0) {
              <p class="mt-1.5 text-xs font-medium text-rose-700">
                {{ loginForm.login().errors()[0].message }}
              </p>
            }
          </div>

          <div>
            <label for="senha" class="block text-sm font-medium text-slate-700">Senha</label>
            <div class="relative mt-1.5">
              <input
                id="senha"
                [type]="showPassword() ? 'text' : 'password'"
                autocomplete="current-password"
                placeholder="Digite sua senha"
                class="block w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-3.5 pr-20 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-ifce-700 focus:outline-none"
                [formField]="loginForm.senha"
              />
              <button
                type="button"
                class="absolute inset-y-0 right-2 my-1 rounded-md px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                (click)="showPassword.update((v) => !v)"
              >
                {{ showPassword() ? 'Ocultar' : 'Mostrar' }}
              </button>
            </div>
            @if (loginForm.senha().touched() && loginForm.senha().errors().length > 0) {
              <p class="mt-1.5 text-xs font-medium text-rose-700">
                {{ loginForm.senha().errors()[0].message }}
              </p>
            }
          </div>

          <button
            type="submit"
            class="flex w-full items-center justify-center rounded-lg bg-ifce-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-ifce-800 disabled:cursor-not-allowed disabled:opacity-60"
            [disabled]="submitting()"
          >
            @if (submitting()) {
              Autenticando...
            } @else {
              Entrar no SGLIF
            }
          </button>
        </form>

        <div class="border-t border-slate-200 bg-slate-50 px-6 py-4 text-center sm:px-8">
          <a
            routerLink="/portal-publico"
            class="text-sm font-medium text-ifce-700 transition hover:text-ifce-800 hover:underline"
          >
            Consultar Disponibilidade dos Laboratórios (Portal Público)
          </a>
        </div>
      </div>
    </div>
  `,
})
export class LoginPage {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly showPassword = signal(false);
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly inactiveAccount = signal(false);

  protected readonly loginModel = signal({
    login: '',
    senha: '',
  });

  protected readonly loginForm = form(this.loginModel, (schema) => {
    required(schema.login, { message: 'Informe sua matrícula/SIAPE ou e-mail institucional.' });
    required(schema.senha, { message: 'Informe sua senha.' });
  });

  protected onSubmit(event: Event): void {
    event.preventDefault();
    this.errorMessage.set(null);
    this.inactiveAccount.set(false);

    void submit(this.loginForm, async () => {
      const { login, senha } = this.loginModel();
      this.submitting.set(true);

      this.authService
        .login({
          login: login.trim(),
          senha,
        })
        .subscribe({
          next: (response) => {
            this.submitting.set(false);
            const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
            const safeReturnUrl =
              returnUrl && returnUrl.startsWith('/') && !returnUrl.startsWith('//')
                ? returnUrl
                : null;

            const targetRoute =
              safeReturnUrl ??
              this.authService.getDefaultRouteForRole(response.usuario.perfilAcesso);
            void this.router.navigateByUrl(targetRoute);
          },
          error: (error: unknown) => {
            this.submitting.set(false);
            const problem = extractProblemDetail(error);
            const isInactive = problem.status === 403 || problem.code === 'USER_INACTIVE';
            this.inactiveAccount.set(isInactive);
            this.errorMessage.set(
              problem.detail ||
                (isInactive
                  ? 'Sua conta encontra-se inativa. Procure a administração.'
                  : 'Usuário ou senha inválidos'),
            );
          },
        });
    });
  }
}
