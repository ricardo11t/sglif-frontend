import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';

@Component({
  selector: 'app-acesso-negado-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, StatusBadgeComponent],
  template: `
    <div class="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div
        class="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-lg"
      >
        <div
          class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-xl font-bold text-rose-700"
        >
          403
        </div>

        <h1 class="mt-5 text-2xl font-bold tracking-tight text-slate-900">Acesso Negado</h1>
        <p class="mt-2 text-sm leading-relaxed text-slate-600">
          Seu perfil de acesso não possui permissão para visualizar ou executar esta funcionalidade
          no SGLIF (RNF-02).
        </p>

        @if (authService.currentUser(); as user) {
          <div class="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-50 px-3.5 py-2 text-xs text-slate-600">
            <span>Perfil autenticado:</span>
            <app-status-badge [status]="user.perfilAcesso" />
          </div>
        }

        <div class="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          @if (authService.isAuthenticated()) {
            <a
              routerLink="/inicio"
              class="inline-flex items-center justify-center rounded-lg bg-ifce-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-ifce-800"
            >
              Voltar ao Início
            </a>
          } @else {
            <a
              routerLink="/login"
              class="inline-flex items-center justify-center rounded-lg bg-ifce-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-ifce-800"
            >
              Ir para o Login
            </a>
          }
        </div>
      </div>
    </div>
  `,
})
export class AcessoNegadoPage {
  protected readonly authService = inject(AuthService);
}
