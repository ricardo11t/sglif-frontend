import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ThemeService } from '../../../core/theme/theme.service';
import { extractProblemDetail } from '../../../shared/models/api.models';
import { SmokeCanvasComponent } from '../components/smoke-canvas.component';

interface SolicitarCodigoResponse {
  mensagem: string;
  validadeMinutos: number;
  codigoPreviewHomolog: string | null;
}

@Component({
  selector: 'app-primeiro-acesso-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, SmokeCanvasComponent],
  template: `
    <div
      class="relative grid min-h-dvh w-full grid-cols-1 gap-3 overflow-x-clip bg-[var(--bg)] p-3 font-sans text-[var(--fg)] transition-colors duration-500 lg:grid-cols-[1.08fr_1fr]"
    >
      <!-- Left: Smoke shader -->
      <section class="relative z-[1] min-h-[30vh] lg:min-h-0">
        <div
          aria-hidden="true"
          class="absolute inset-0 -rotate-[1.4deg] rounded-[28px] border border-[var(--border)] bg-[var(--secondary)]"
        ></div>
        <div
          aria-hidden="true"
          class="absolute inset-0 rotate-[0.9deg] rounded-[28px] border border-[var(--border)] bg-[var(--card)] shadow-md"
        ></div>
        <div
          class="relative h-full overflow-hidden rounded-[28px] border border-[var(--border)] bg-[var(--card)] shadow-xl"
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
            <p class="text-[26px] font-medium leading-[1.14] tracking-[-0.03em] text-[var(--fg)]">
              Ative sua conta institucional em três passos.
            </p>
            <p class="mt-2 text-[13px] text-[var(--muted-fg)]">
              Confirme seu e-mail institucional, valide o código de segurança e defina sua senha pessoal.
            </p>
          </div>
        </div>
      </section>

      <!-- Right: 3-Step First Access Form -->
      <section class="relative z-[1] flex items-center justify-center px-5 py-14 sm:px-10">
        <button
          type="button"
          (click)="themeService.toggle()"
          class="absolute top-3 right-3 flex h-9 items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)] pr-3.5 pl-2.5 text-[13px] font-medium text-[var(--fg)] shadow-xs transition hover:bg-[var(--accent)] sm:top-6 sm:right-6"
        >
          {{ themeService.isDark() ? 'Escuro' : 'Claro' }}
        </button>

        <div class="w-full max-w-[390px] animate-slide-up">
          <div class="mb-4 flex items-center gap-2 text-xs font-medium text-[var(--muted-fg)]">
            <span
              class="rounded-full px-2.5 py-0.5"
              [class.bg-[#006139]]="step() === 1"
              [class.text-[#dee8e3]]="step() === 1"
              [class.bg-[var(--secondary)]]="step() !== 1"
            >
              1. Identificação
            </span>
            <span>→</span>
            <span
              class="rounded-full px-2.5 py-0.5"
              [class.bg-[#006139]]="step() === 2"
              [class.text-[#dee8e3]]="step() === 2"
              [class.bg-[var(--secondary)]]="step() !== 2"
            >
              2. Código
            </span>
            <span>→</span>
            <span
              class="rounded-full px-2.5 py-0.5"
              [class.bg-[#006139]]="step() === 3"
              [class.text-[#dee8e3]]="step() === 3"
              [class.bg-[var(--secondary)]]="step() !== 3"
            >
              3. Senha
            </span>
          </div>

          <h1 class="text-[30px] font-semibold leading-tight tracking-[-0.04em] text-[var(--fg)]">
            Primeiro Acesso
          </h1>
          <p class="mt-2 text-sm text-[var(--muted-fg)]">
            @switch (step()) {
              @case (1) {
                Informe seu e-mail institucional e matrícula/SIAPE para receber o código de confirmação.
              }
              @case (2) {
                Digite o código de 6 dígitos enviado para seu e-mail institucional.
              }
              @case (3) {
                Código confirmado! Defina sua senha de acesso para ativar sua conta.
              }
            }
          </p>

          @if (statusMessage()) {
            <div
              class="mt-5 rounded-xl border border-[#006139]/40 bg-[#006139]/15 px-4 py-3 text-xs text-[#006139] dark:text-[#4ade80]"
            >
              <p>{{ statusMessage() }}</p>
              @if (homologPreviewCode()) {
                <p class="mt-1.5 font-mono text-xs font-semibold">
                  Código (Homologação): {{ homologPreviewCode() }}
                </p>
              }
            </div>
          }

          @if (errorMessage()) {
            <div
              class="mt-5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-600 dark:text-rose-300"
              role="alert"
            >
              {{ errorMessage() }}
            </div>
          }

          <!-- Step 1: Email + Matricula -->
          @if (step() === 1) {
            <form class="mt-7 space-y-4" (submit)="solicitarCodigo($event)" novalidate>
              <div>
                <label for="pa-email" class="block text-[13px] font-medium text-[var(--fg)]">
                  E-mail institucional
                </label>
                <input
                  id="pa-email"
                  type="email"
                  required
                  [value]="email()"
                  (input)="email.set($any($event.target).value)"
                  placeholder="seu.nome@ifce.edu.br"
                  class="mt-2 h-12 w-full rounded-[14px] border border-[var(--border)] bg-[var(--input)] px-4 text-sm text-[var(--fg)] outline-none focus:border-[var(--ring)]"
                />
              </div>

              <div>
                <label for="pa-matricula" class="block text-[13px] font-medium text-[var(--fg)]">
                  Matrícula / SIAPE
                </label>
                <input
                  id="pa-matricula"
                  type="text"
                  required
                  [value]="matricula()"
                  (input)="matricula.set($any($event.target).value)"
                  placeholder="ex.: 2026999"
                  class="mt-2 h-12 w-full rounded-[14px] border border-[var(--border)] bg-[var(--input)] px-4 text-sm text-[var(--fg)] outline-none focus:border-[var(--ring)]"
                />
              </div>

              <button
                type="submit"
                [disabled]="loading()"
                class="mt-2 flex h-12 w-full items-center justify-center rounded-[14px] bg-[#006139] text-sm font-medium text-[#dee8e3] transition hover:bg-[#007a48] disabled:opacity-60"
              >
                {{ loading() ? 'Enviando código...' : 'Enviar código de confirmação' }}
              </button>
            </form>
          }

          <!-- Step 2: 6-digit code -->
          @if (step() === 2) {
            <form class="mt-7 space-y-4" (submit)="validarCodigo($event)" novalidate>
              <div>
                <label for="pa-codigo" class="block text-[13px] font-medium text-[var(--fg)]">
                  Código de confirmação (6 dígitos)
                </label>
                <input
                  id="pa-codigo"
                  type="text"
                  inputmode="numeric"
                  maxlength="6"
                  required
                  [value]="codigo()"
                  (input)="codigo.set($any($event.target).value)"
                  placeholder="000000"
                  class="mt-2 h-12 w-full rounded-[14px] border border-[var(--border)] bg-[var(--input)] px-4 text-center font-mono text-lg tracking-[0.35em] text-[var(--fg)] outline-none focus:border-[var(--ring)]"
                />
              </div>

              <button
                type="submit"
                [disabled]="loading()"
                class="flex h-12 w-full items-center justify-center rounded-[14px] bg-[#006139] text-sm font-medium text-[#dee8e3] transition hover:bg-[#007a48] disabled:opacity-60"
              >
                {{ loading() ? 'Verificando...' : 'Confirmar código' }}
              </button>

              <div class="flex items-center justify-between text-xs text-[var(--muted-fg)]">
                <button type="button" (click)="step.set(1)" class="hover:text-[var(--fg)]">
                  ← Alterar dados
                </button>
                <button
                  type="button"
                  [disabled]="loading()"
                  (click)="solicitarCodigo($event)"
                  class="font-medium text-[#006139] hover:underline dark:text-[#4ade80]"
                >
                  Reenviar código
                </button>
              </div>
            </form>
          }

          <!-- Step 3: Set Password & Activate -->
          @if (step() === 3) {
            <form class="mt-7 space-y-4" (submit)="ativarConta($event)" novalidate>
              <div>
                <label for="pa-senha" class="block text-[13px] font-medium text-[var(--fg)]">
                  Nova senha (mínimo 8 caracteres)
                </label>
                <input
                  id="pa-senha"
                  type="password"
                  required
                  [value]="novaSenha()"
                  (input)="novaSenha.set($any($event.target).value)"
                  placeholder="••••••••"
                  class="mt-2 h-12 w-full rounded-[14px] border border-[var(--border)] bg-[var(--input)] px-4 text-sm text-[var(--fg)] outline-none focus:border-[var(--ring)]"
                />
              </div>

              <div>
                <label for="pa-confirmar" class="block text-[13px] font-medium text-[var(--fg)]">
                  Confirmar nova senha
                </label>
                <input
                  id="pa-confirmar"
                  type="password"
                  required
                  [value]="confirmarSenha()"
                  (input)="confirmarSenha.set($any($event.target).value)"
                  placeholder="••••••••"
                  class="mt-2 h-12 w-full rounded-[14px] border border-[var(--border)] bg-[var(--input)] px-4 text-sm text-[var(--fg)] outline-none focus:border-[var(--ring)]"
                />
              </div>

              <button
                type="submit"
                [disabled]="loading()"
                class="flex h-12 w-full items-center justify-center rounded-[14px] bg-[#006139] text-sm font-medium text-[#dee8e3] transition hover:bg-[#007a48] disabled:opacity-60"
              >
                {{ loading() ? 'Ativando conta...' : 'Ativar conta e concluir' }}
              </button>
            </form>
          }

          <p class="mt-8 text-center text-xs text-[var(--muted-fg)]">
            Já possui conta ativa?
            <a routerLink="/login" class="font-medium text-[var(--fg)] hover:text-[#4ade80] hover:underline">
              Voltar para o login
            </a>
          </p>
        </div>
      </section>
    </div>
  `,
})
export class PrimeiroAcessoPage {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  protected readonly themeService = inject(ThemeService);

  protected readonly step = signal<1 | 2 | 3>(1);
  protected readonly email = signal('');
  protected readonly matricula = signal('');
  protected readonly codigo = signal('');
  protected readonly novaSenha = signal('');
  protected readonly confirmarSenha = signal('');

  protected readonly loading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly statusMessage = signal<string | null>(null);
  protected readonly homologPreviewCode = signal<string | null>(null);

  protected solicitarCodigo(event: Event): void {
    event.preventDefault();
    this.errorMessage.set(null);
    this.statusMessage.set(null);

    if (!this.email().trim() || !this.matricula().trim()) {
      this.errorMessage.set('Informe o e-mail institucional e a matrícula/SIAPE.');
      return;
    }

    this.loading.set(true);
    this.http
      .post<SolicitarCodigoResponse>('/api/v1/auth/primeiro-acesso/solicitar', {
        emailInstitucional: this.email().trim(),
        matriculaSiape: this.matricula().trim(),
      })
      .subscribe({
        next: (res) => {
          this.loading.set(false);
          this.statusMessage.set(res.mensagem);
          this.homologPreviewCode.set(res.codigoPreviewHomolog ?? null);
          this.step.set(2);
        },
        error: (err: unknown) => {
          this.loading.set(false);
          this.errorMessage.set(
            extractProblemDetail(err).detail || 'Não foi possível enviar o código de confirmação.',
          );
        },
      });
  }

  protected validarCodigo(event: Event): void {
    event.preventDefault();
    this.errorMessage.set(null);

    if (!this.codigo().trim()) {
      this.errorMessage.set('Informe o código de 6 dígitos.');
      return;
    }

    this.loading.set(true);
    this.http
      .post('/api/v1/auth/primeiro-acesso/validar-codigo', {
        emailInstitucional: this.email().trim(),
        matriculaSiape: this.matricula().trim(),
        codigo: this.codigo().trim(),
      })
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.statusMessage.set('Código confirmado! Defina sua nova senha abaixo.');
          this.step.set(3);
        },
        error: (err: unknown) => {
          this.loading.set(false);
          this.errorMessage.set(
            extractProblemDetail(err).detail || 'Código inválido ou expirado.',
          );
        },
      });
  }

  protected ativarConta(event: Event): void {
    event.preventDefault();
    this.errorMessage.set(null);

    if (this.novaSenha().length < 8) {
      this.errorMessage.set('A senha deve possuir no mínimo 8 caracteres.');
      return;
    }
    if (this.novaSenha() !== this.confirmarSenha()) {
      this.errorMessage.set('As senhas informadas não conferem.');
      return;
    }

    this.loading.set(true);
    this.http
      .post('/api/v1/auth/primeiro-acesso/ativar', {
        emailInstitucional: this.email().trim(),
        matriculaSiape: this.matricula().trim(),
        codigo: this.codigo().trim(),
        novaSenha: this.novaSenha(),
      })
      .subscribe({
        next: () => {
          this.loading.set(false);
          void this.router.navigate(['/login'], { queryParams: { ativado: '1' } });
        },
        error: (err: unknown) => {
          this.loading.set(false);
          this.errorMessage.set(
            extractProblemDetail(err).detail || 'Não foi possível ativar sua conta.',
          );
        },
      });
  }
}
