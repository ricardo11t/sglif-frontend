import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormField, form, required, submit } from '@angular/forms/signals';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { HomologService } from '../../../core/homolog/homolog.service';
import { ThemeService } from '../../../core/theme/theme.service';
import { extractProblemDetail } from '../../../shared/models/api.models';
import { SmokeCanvasComponent } from '../components/smoke-canvas.component';

@Component({
  selector: 'app-login-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField, RouterLink, SmokeCanvasComponent],
  template: `
    <div
      class="relative grid min-h-dvh w-full grid-cols-1 gap-3 overflow-x-clip bg-[var(--bg)] p-3 font-sans text-[var(--fg)] transition-colors duration-500 lg:grid-cols-[1.08fr_1fr]"
    >
      <!-- Left: Smoke shader on stacked paper sheets -->
      <section class="relative z-[1] min-h-[34vh] lg:min-h-0">
        <div
          aria-hidden="true"
          class="absolute inset-0 -rotate-[1.4deg] rounded-[28px] border border-[var(--border)] bg-[var(--secondary)] shadow-xs transition-colors duration-500"
        ></div>
        <div
          aria-hidden="true"
          class="absolute inset-0 rotate-[0.9deg] rounded-[28px] border border-[var(--border)] bg-[var(--card)] shadow-md transition-colors duration-500"
        ></div>
        <div
          class="relative h-full overflow-hidden rounded-[28px] border border-[var(--border)] bg-[var(--card)] shadow-xl transition-colors duration-500"
        >
          <app-smoke-canvas [dark]="themeService.isDark()" />

          <div
            class="absolute top-6 left-6 flex items-center gap-2.5 text-[15px] font-semibold tracking-tight text-[var(--fg)]"
          >
            <span
              class="grid h-7 w-8 place-items-center rounded-tl-lg rounded-tr-sm rounded-br-lg rounded-bl-sm bg-[#006139] text-xs font-bold text-[#dee8e3]"
            >
              IF
            </span>
            <span>SGLIF • IFCE</span>
          </div>

          <div class="absolute inset-x-6 bottom-6 hidden max-w-[24rem] sm:block">
            <p class="text-[28px] font-medium leading-[1.12] tracking-[-0.03em] text-[var(--fg)]">
              Gestão de laboratórios com precisão institucional.
            </p>
            <p class="mt-2 text-[13px] text-[var(--muted-fg)]">
              Inventário, checklists, chamados, ordens de serviço e indicadores em tempo real.
            </p>
          </div>
        </div>
      </section>

      <!-- Right: Auth Form -->
      <section class="relative z-[1] flex items-center justify-center px-5 py-14 sm:px-10">
        <!-- Theme Switch top-right -->
        <button
          type="button"
          (click)="themeService.toggle()"
          [attr.aria-label]="themeService.isDark() ? 'Alternar para tema claro' : 'Alternar para tema escuro'"
          class="absolute top-3 right-3 flex h-9 items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)] pr-3.5 pl-2.5 text-[13px] font-medium text-[var(--fg)] shadow-xs transition hover:bg-[var(--accent)] active:scale-95 sm:top-6 sm:right-6"
        >
          @if (themeService.isDark()) {
            <svg class="h-4 w-4 text-[#4ade80]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
            </svg>
            <span>Escuro</span>
          } @else {
            <svg class="h-4 w-4 text-[#006139]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
            </svg>
            <span>Claro</span>
          }
        </button>

        <div class="w-full max-w-[376px] animate-slide-up">
          @if (homologService.isHomologActive()) {
            <div
              class="mb-5 flex items-center justify-between gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-600 dark:text-amber-300"
            >
              <span class="font-medium">Ambiente de Homologação ativo</span>
              <a routerLink="/homologacao" class="font-semibold underline underline-offset-2">
                Gerenciar
              </a>
            </div>
          }

          <h1 class="text-[32px] font-semibold leading-none tracking-[-0.04em] text-[var(--fg)]">
            Acesso ao SGLIF
          </h1>
          <p class="mt-2.5 text-[14px] text-[var(--muted-fg)]">
            Entre com sua matrícula, SIAPE ou e-mail institucional do IFCE.
          </p>

          @if (infoBanner()) {
            <div
              class="mt-5 rounded-xl border border-[#006139]/40 bg-[#006139]/15 px-4 py-3 text-xs font-medium text-[#006139] dark:text-[#4ade80]"
            >
              {{ infoBanner() }}
            </div>
          }

          @if (errorMessage()) {
            <div
              class="mt-5 rounded-xl border px-4 py-3 text-sm"
              [class.border-amber-500/40]="inactiveAccount()"
              [class.bg-amber-500/10]="inactiveAccount()"
              [class.text-amber-700]="inactiveAccount()"
              [class.dark:text-amber-300]="inactiveAccount()"
              [class.border-rose-500/40]="!inactiveAccount()"
              [class.bg-rose-500/10]="!inactiveAccount()"
              [class.text-rose-700]="!inactiveAccount()"
              [class.dark:text-rose-300]="!inactiveAccount()"
              role="alert"
            >
              <p class="font-semibold">
                {{ inactiveAccount() ? 'Conta Inativa' : 'Falha na autenticação' }}
              </p>
              <p class="mt-0.5 text-xs">{{ errorMessage() }}</p>
              @if (inactiveAccount()) {
                <a
                  routerLink="/primeiro-acesso"
                  class="mt-2 inline-block text-xs font-semibold underline underline-offset-4"
                >
                  Ativar conta no Primeiro Acesso →
                </a>
              }
            </div>
          }

          <form class="mt-8 space-y-4" (submit)="onSubmit($event)" novalidate>
            <div>
              <label for="login" class="block text-[13px] font-medium text-[var(--fg)]">
                Matrícula / SIAPE ou E-mail institucional
              </label>
              <input
                id="login"
                type="text"
                autocomplete="username"
                placeholder="ex.: admin@ifce.edu.br ou 2026001"
                class="mt-2 h-12 w-full rounded-[14px] border border-[var(--border)] bg-[var(--input)] px-4 text-[14px] text-[var(--fg)] outline-none transition placeholder:text-[var(--muted-fg)]/60 focus:border-[var(--ring)]"
                [formField]="loginForm.login"
              />
              @if (loginForm.login().touched() && loginForm.login().errors().length > 0) {
                <p class="mt-1.5 text-xs font-medium text-rose-500">
                  {{ loginForm.login().errors()[0].message }}
                </p>
              }
            </div>

            <div>
              <div class="flex items-baseline justify-between">
                <label for="senha" class="text-[13px] font-medium text-[var(--fg)]">Senha</label>
                <a
                  routerLink="/primeiro-acesso"
                  class="text-[12px] font-medium text-[var(--muted-fg)] transition hover:text-[#4ade80]"
                >
                  Primeiro acesso?
                </a>
              </div>
              <div class="relative mt-2">
                <input
                  id="senha"
                  [type]="showPassword() ? 'text' : 'password'"
                  autocomplete="current-password"
                  placeholder="••••••••"
                  class="h-12 w-full rounded-[14px] border border-[var(--border)] bg-[var(--input)] pr-12 pl-4 text-[14px] text-[var(--fg)] outline-none transition placeholder:text-[var(--muted-fg)]/60 focus:border-[var(--ring)]"
                  [formField]="loginForm.senha"
                />
                <button
                  type="button"
                  (click)="showPassword.update((v) => !v)"
                  [attr.aria-label]="showPassword() ? 'Ocultar senha' : 'Mostrar senha'"
                  class="absolute top-1/2 right-1.5 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-[10px] text-[var(--muted-fg)] transition hover:text-[var(--fg)]"
                >
                  @if (showPassword()) {
                    <svg class="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                      <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                      <line x1="2" x2="22" y1="2" y2="22" />
                    </svg>
                  } @else {
                    <svg class="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  }
                </button>
              </div>
              @if (loginForm.senha().touched() && loginForm.senha().errors().length > 0) {
                <p class="mt-1.5 text-xs font-medium text-rose-500">
                  {{ loginForm.senha().errors()[0].message }}
                </p>
              }
            </div>

            <div class="pt-2">
              <button
                type="submit"
                [disabled]="submitting()"
                class="group flex h-12 w-full items-center justify-center gap-2 rounded-[14px] bg-[#006139] text-[15px] font-medium text-[#dee8e3] shadow-sm transition hover:bg-[#007a48] active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-60"
              >
                @if (submitting()) {
                  <span>Autenticando...</span>
                } @else {
                  <span>Entrar</span>
                  <svg
                    class="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                  >
                    <path d="M5 12h14" />
                    <path d="m12 5 7 7-7 7" />
                  </svg>
                }
              </button>
            </div>
          </form>

          <!-- Institutional public links -->
          <div class="mt-7 space-y-3 border-t border-[var(--border)] pt-6">
            <a
              routerLink="/portal-publico"
              class="flex items-center justify-between rounded-[14px] border border-[var(--border)] bg-[var(--card)] px-4 py-3 text-sm transition hover:border-[#006139]/50 hover:bg-[var(--accent)]"
            >
              <div>
                <p class="font-medium text-[var(--fg)]">
                  Consultar Disponibilidade dos Laboratórios (Portal Público)
                </p>
                <p class="text-xs text-[var(--muted-fg)]">Consulte sem login</p>
              </div>
              <span class="text-xs font-semibold text-[#006139] dark:text-[#4ade80]">Acessar →</span>
            </a>

            <div class="flex items-center justify-between px-1 text-xs text-[var(--muted-fg)]">
              <a
                routerLink="/primeiro-acesso"
                class="font-medium text-[var(--fg)] underline-offset-4 hover:text-[#4ade80] hover:underline"
              >
                Ativar conta (Primeiro Acesso)
              </a>
              <a
                routerLink="/homologacao"
                class="font-medium text-[var(--muted-fg)] underline-offset-4 hover:text-[var(--fg)] hover:underline"
              >
                Ambiente de Homologação
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  `,
})
export class LoginPage {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly themeService = inject(ThemeService);
  protected readonly homologService = inject(HomologService);

  protected readonly showPassword = signal(false);
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly inactiveAccount = signal(false);
  protected readonly infoBanner = signal<string | null>(
    this.route.snapshot.queryParamMap.get('ativado') === '1'
      ? 'Conta ativada com sucesso! Faça login com sua nova senha.'
      : null,
  );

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
