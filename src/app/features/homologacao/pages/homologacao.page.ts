import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { HomologService } from '../../../core/homolog/homolog.service';
import { ThemeService } from '../../../core/theme/theme.service';
import { extractProblemDetail } from '../../../shared/models/api.models';

@Component({
  selector: 'app-homologacao-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <div class="min-h-dvh bg-[var(--bg)] px-4 py-10 text-[var(--fg)] sm:px-6">
      <div class="mx-auto max-w-2xl">
        <div class="mb-6 flex items-center justify-between">
          <a routerLink="/login" class="flex items-center gap-2.5">
            <span
              class="grid h-8 w-9 place-items-center rounded-tl-lg rounded-tr-sm rounded-br-lg rounded-bl-sm bg-[#006139] text-xs font-bold text-[#dee8e3]"
            >
              IF
            </span>
            <div>
              <span class="block text-sm font-semibold">SGLIF • Homologação</span>
              <span class="block text-xs text-[var(--muted-fg)]">Ambiente isolado de validação</span>
            </div>
          </a>

          <button
            type="button"
            (click)="themeService.toggle()"
            class="rounded-full border border-[var(--border)] bg-[var(--card)] px-3.5 py-1.5 text-xs font-medium text-[var(--fg)] transition hover:bg-[var(--accent)]"
          >
            {{ themeService.isDark() ? 'Tema Escuro' : 'Tema Claro' }}
          </button>
        </div>

        <section
          class="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm sm:p-8"
        >
          <div class="flex items-start justify-between gap-4">
            <div>
              <h1 class="text-2xl font-semibold tracking-tight text-[var(--fg)]">
                Acesso ao Ambiente de Homologação
              </h1>
              <p class="mt-1.5 text-sm text-[var(--muted-fg)]">
                Informe o token de homologação para gravar o cookie validado pelo backend e acessar os dados fictícios isolados.
              </p>
            </div>
            @if (homologService.isHomologActive()) {
              <span
                class="shrink-0 rounded-full border border-[#4ade80]/40 bg-[#006139]/20 px-3 py-1 text-xs font-semibold text-[#006139] dark:text-[#4ade80]"
              >
                Ativo
              </span>
            }
          </div>

          @if (errorMessage()) {
            <div
              class="mt-5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-600 dark:text-rose-300"
              role="alert"
            >
              {{ errorMessage() }}
            </div>
          }

          @if (!homologService.isHomologActive()) {
            <form class="mt-6 space-y-4" (submit)="validarToken($event)" novalidate>
              <div>
                <label for="homolog-token" class="block text-xs font-medium text-[var(--fg)]">
                  Token de Homologação
                </label>
                <input
                  id="homolog-token"
                  type="password"
                  required
                  [value]="token()"
                  (input)="token.set($any($event.target).value)"
                  placeholder="Digite o token fornecido pela equipe"
                  class="mt-2 h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--input)] px-4 font-mono text-sm text-[var(--fg)] outline-none focus:border-[var(--ring)]"
                />
              </div>

              <button
                type="submit"
                [disabled]="loading()"
                class="flex h-11 w-full items-center justify-center rounded-xl bg-[#006139] text-sm font-medium text-[#dee8e3] transition hover:bg-[#007a48] disabled:opacity-60"
              >
                {{ loading() ? 'Validando token...' : 'Validar Token de Homologação' }}
              </button>
            </form>
          } @else {
            <div
              class="mt-6 rounded-xl border border-[#006139]/40 bg-[#006139]/10 p-4 text-sm text-[var(--fg)]"
            >
              <p class="font-semibold text-[#006139] dark:text-[#4ade80]">
                Token validado e cookie de homologação gravado com sucesso.
              </p>
              <p class="mt-1 text-xs text-[var(--muted-fg)]">
                Todas as telas, consultas e cadastros a partir de agora utilizarão exclusivamente o banco isolado de homologação.
              </p>

              <div class="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  (click)="entrarNoAmbiente()"
                  class="rounded-xl bg-[#006139] px-5 py-2.5 text-sm font-medium text-[#dee8e3] transition hover:bg-[#007a48]"
                >
                  Entrar no Ambiente de Homologação →
                </button>
                <button
                  type="button"
                  (click)="sairDoAmbiente()"
                  [disabled]="loading()"
                  class="rounded-xl border border-[var(--border)] bg-[var(--secondary)] px-4 py-2.5 text-sm font-medium text-[var(--fg)] transition hover:bg-[var(--accent)]"
                >
                  Sair da Homologação
                </button>
              </div>
            </div>

            @if (homologService.status().credenciaisDemo.length > 0) {
              <div class="mt-6">
                <h2 class="text-xs font-semibold tracking-wider text-[var(--muted-fg)] uppercase">
                  Credenciais Fictícias Disponíveis
                </h2>
                <div class="mt-2.5 overflow-x-auto rounded-xl border border-[var(--border)]">
                  <table class="min-w-full divide-y divide-[var(--border)] text-left text-xs">
                    <thead class="bg-[var(--muted)] text-[var(--muted-fg)]">
                      <tr>
                        <th class="px-3.5 py-2.5 font-medium">Perfil</th>
                        <th class="px-3.5 py-2.5 font-medium">E-mail</th>
                        <th class="px-3.5 py-2.5 font-medium">Matrícula</th>
                        <th class="px-3.5 py-2.5 font-medium">Senha / Ação</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-[var(--border)]">
                      @for (cred of homologService.status().credenciaisDemo; track cred.email) {
                        <tr>
                          <td class="px-3.5 py-2.5 font-semibold text-[var(--fg)]">{{ cred.perfil }}</td>
                          <td class="px-3.5 py-2.5 font-mono text-[var(--fg)]">{{ cred.email }}</td>
                          <td class="px-3.5 py-2.5 font-mono text-[var(--muted-fg)]">{{ cred.matricula }}</td>
                          <td class="px-3.5 py-2.5 font-mono text-[#006139] dark:text-[#4ade80]">{{ cred.senha }}</td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              </div>
            }
          }

          <div class="mt-6 flex items-center justify-between border-t border-[var(--border)] pt-4 text-xs text-[var(--muted-fg)]">
            <a routerLink="/login" class="hover:text-[var(--fg)] hover:underline">← Voltar para o Login</a>
            <a routerLink="/portal-publico" class="hover:text-[var(--fg)] hover:underline">Portal Público</a>
          </div>
        </section>
      </div>
    </div>
  `,
})
export class HomologacaoPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);

  protected readonly homologService = inject(HomologService);
  protected readonly themeService = inject(ThemeService);

  protected readonly token = signal(this.route.snapshot.queryParamMap.get('token') ?? '');
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    this.homologService.loadStatus().subscribe({ error: () => undefined });
  }

  protected validarToken(event: Event): void {
    event.preventDefault();
    this.errorMessage.set(null);
    const trimmed = this.token().trim();
    if (!trimmed) {
      this.errorMessage.set('Informe o token de homologação.');
      return;
    }

    this.loading.set(true);
    this.homologService.validarToken(trimmed).subscribe({
      next: () => {
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.errorMessage.set(
          extractProblemDetail(err).detail || 'Token de homologação inválido.',
        );
      },
    });
  }

  protected entrarNoAmbiente(): void {
    this.authService.clearSession();
    void this.router.navigate(['/login']);
  }

  protected sairDoAmbiente(): void {
    this.loading.set(true);
    this.homologService.sair().subscribe({
      next: () => {
        this.loading.set(false);
        this.authService.clearSession();
        this.token.set('');
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }
}
