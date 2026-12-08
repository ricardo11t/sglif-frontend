import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { HasRoleDirective } from '../../../shared/directives/has-role.directive';

@Component({
  selector: 'app-home-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, StatusBadgeComponent, HasRoleDirective],
  template: `
    <div class="space-y-6">
      @if (currentUser(); as user) {
        <section
          class="overflow-hidden rounded-2xl border border-ifce-200 bg-gradient-to-r from-ifce-700 to-ifce-800 p-6 text-white shadow-sm sm:p-8"
        >
          <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p class="text-xs font-semibold uppercase tracking-wider text-ifce-100">
                Painel Inicial • SGLIF IFCE
              </p>
              <h1 class="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                Olá, {{ user.nomeCompleto }}
              </h1>
              <p class="mt-1.5 text-sm text-ifce-100">
                Matrícula/SIAPE: <strong class="text-white">{{ user.matriculaSiape }}</strong> •
                {{ user.emailInstitucional }}
              </p>
            </div>
            <div class="shrink-0">
              <app-status-badge [status]="user.perfilAcesso" />
            </div>
          </div>
        </section>

        @switch (perfil()) {
          @case ('ADMINISTRADOR') {
            <section class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <a
                routerLink="/usuarios"
                class="group rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-ifce-600 hover:shadow-md"
              >
                <p class="text-xs font-semibold uppercase tracking-wide text-ifce-700">UC01</p>
                <h2 class="mt-2 text-lg font-semibold text-slate-900 group-hover:text-ifce-800">
                  Usuários e Perfis
                </h2>
                <p class="mt-1 text-sm text-slate-600">
                  Cadastre contas individuais, altere status e gerencie perfis RBAC.
                </p>
              </a>

              <a
                routerLink="/usuarios/importacao"
                class="group rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-ifce-600 hover:shadow-md"
              >
                <p class="text-xs font-semibold uppercase tracking-wide text-ifce-700">RF-02</p>
                <h2 class="mt-2 text-lg font-semibold text-slate-900 group-hover:text-ifce-800">
                  Importação em Lote
                </h2>
                <p class="mt-1 text-sm text-slate-600">
                  Envie planilhas CSV ou XLSX com validação atômica linha a linha.
                </p>
              </a>

              <a
                routerLink="/laboratorios"
                class="group rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-ifce-600 hover:shadow-md"
              >
                <p class="text-xs font-semibold uppercase tracking-wide text-ifce-700">UC02 / UC03</p>
                <h2 class="mt-2 text-lg font-semibold text-slate-900 group-hover:text-ifce-800">
                  Laboratórios e Vínculos
                </h2>
                <p class="mt-1 text-sm text-slate-600">
                  Gerencie blocos/salas, vínculos docentes e disciplinas (RF-03).
                </p>
              </a>

              <a
                routerLink="/inventario"
                class="group rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-ifce-600 hover:shadow-md"
              >
                <p class="text-xs font-semibold uppercase tracking-wide text-ifce-700">UC06 / RF-08</p>
                <h2 class="mt-2 text-lg font-semibold text-slate-900 group-hover:text-ifce-800">
                  Inventário e Movimentação
                </h2>
                <p class="mt-1 text-sm text-slate-600">
                  Gerencie ativos, tags internas e transferências rastreadas entre laboratórios.
                </p>
              </a>

              <a
                routerLink="/checklist"
                class="group rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-ifce-600 hover:shadow-md"
              >
                <p class="text-xs font-semibold uppercase tracking-wide text-ifce-700">UC05 / RNF-03</p>
                <h2 class="mt-2 text-lg font-semibold text-slate-900 group-hover:text-ifce-800">
                  Checklist de Ativos
                </h2>
                <p class="mt-1 text-sm text-slate-600">
                  Execute vistorias mobile-first e dispare chamados corretivos automáticos.
                </p>
              </a>

              <a
                routerLink="/auditoria"
                class="group rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-ifce-600 hover:shadow-md"
              >
                <p class="text-xs font-semibold uppercase tracking-wide text-ifce-700">RF-22</p>
                <h2 class="mt-2 text-lg font-semibold text-slate-900 group-hover:text-ifce-800">
                  Trilha de Auditoria
                </h2>
                <p class="mt-1 text-sm text-slate-600">
                  Consulte eventos append-only com IP de origem e timestamp em milissegundos.
                </p>
              </a>
            </section>
          }

          @case ('DOCENTE') {
            <section class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <a
                routerLink="/laboratorios"
                class="group rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-ifce-600 hover:shadow-md"
              >
                <p class="text-xs font-semibold uppercase tracking-wide text-ifce-700">Espaços IFCE</p>
                <h2 class="mt-2 text-lg font-semibold text-slate-900 group-hover:text-ifce-800">
                  Laboratórios e Vínculos
                </h2>
                <p class="mt-1 text-sm text-slate-600">
                  Consulte os laboratórios em que você atua como responsável direto ou por disciplina.
                </p>
              </a>

              <a
                routerLink="/inventario"
                class="group rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-ifce-600 hover:shadow-md"
              >
                <p class="text-xs font-semibold uppercase tracking-wide text-ifce-700">UC06 / RF-09</p>
                <h2 class="mt-2 text-lg font-semibold text-slate-900 group-hover:text-ifce-800">
                  Inventário e Movimentações
                </h2>
                <p class="mt-1 text-sm text-slate-600">
                  Consulte ativos e solicite ou confirme movimentações entre laboratórios.
                </p>
              </a>

              <a
                routerLink="/checklist"
                class="group rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-ifce-600 hover:shadow-md"
              >
                <p class="text-xs font-semibold uppercase tracking-wide text-ifce-700">UC05 / RNF-03</p>
                <h2 class="mt-2 text-lg font-semibold text-slate-900 group-hover:text-ifce-800">
                  Checklist de Vistoria
                </h2>
                <p class="mt-1 text-sm text-slate-600">
                  Avalie rapidamente o estado funcional dos equipamentos do laboratório.
                </p>
              </a>

              <a
                routerLink="/alterar-senha"
                class="group rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-ifce-600 hover:shadow-md"
              >
                <p class="text-xs font-semibold uppercase tracking-wide text-slate-700">Segurança</p>
                <h2 class="mt-2 text-lg font-semibold text-slate-900 group-hover:text-ifce-800">
                  Alterar Minha Senha
                </h2>
                <p class="mt-1 text-sm text-slate-600">
                  Atualize sua credencial institucional de acesso ao sistema.
                </p>
              </a>
            </section>
          }

          @case ('TECNICO') {
            <section class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <a
                routerLink="/laboratorios"
                class="group rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-ifce-600 hover:shadow-md"
              >
                <p class="text-xs font-semibold uppercase tracking-wide text-ifce-700">Infraestrutura</p>
                <h2 class="mt-2 text-lg font-semibold text-slate-900 group-hover:text-ifce-800">
                  Consultar Laboratórios
                </h2>
                <p class="mt-1 text-sm text-slate-600">
                  Visualize blocos, salas, capacidades e responsáveis docentes vinculados.
                </p>
              </a>

              <a
                routerLink="/inventario"
                class="group rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-ifce-600 hover:shadow-md"
              >
                <p class="text-xs font-semibold uppercase tracking-wide text-ifce-700">UC06 / RF-08</p>
                <h2 class="mt-2 text-lg font-semibold text-slate-900 group-hover:text-ifce-800">
                  Inventário e Transferências
                </h2>
                <p class="mt-1 text-sm text-slate-600">
                  Cadastre ativos com tag automática e controle movimentações com protocolo.
                </p>
              </a>

              <a
                routerLink="/checklist"
                class="group rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-ifce-600 hover:shadow-md"
              >
                <p class="text-xs font-semibold uppercase tracking-wide text-ifce-700">UC05 / RNF-03</p>
                <h2 class="mt-2 text-lg font-semibold text-slate-900 group-hover:text-ifce-800">
                  Checklist Mobile-First
                </h2>
                <p class="mt-1 text-sm text-slate-600">
                  Execute vistorias em campo e gere chamados automáticos ao detectar defeitos.
                </p>
              </a>

              <a
                routerLink="/alterar-senha"
                class="group rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-ifce-600 hover:shadow-md"
              >
                <p class="text-xs font-semibold uppercase tracking-wide text-slate-700">Segurança</p>
                <h2 class="mt-2 text-lg font-semibold text-slate-900 group-hover:text-ifce-800">
                  Alterar Minha Senha
                </h2>
                <p class="mt-1 text-sm text-slate-600">
                  Mantenha sua credencial de acesso técnica sempre atualizada.
                </p>
              </a>
            </section>
          }

          @case ('ALUNO') {
            <section class="grid gap-4 sm:grid-cols-2">
              <a
                routerLink="/laboratorios"
                class="group rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-ifce-600 hover:shadow-md"
              >
                <p class="text-xs font-semibold uppercase tracking-wide text-ifce-700">Consulta</p>
                <h2 class="mt-2 text-lg font-semibold text-slate-900 group-hover:text-ifce-800">
                  Laboratórios do Campus
                </h2>
                <p class="mt-1 text-sm text-slate-600">
                  Consulte a disponibilidade, localização e status dos laboratórios cadastrados.
                </p>
              </a>

              <a
                routerLink="/alterar-senha"
                class="group rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-ifce-600 hover:shadow-md"
              >
                <p class="text-xs font-semibold uppercase tracking-wide text-slate-700">Conta</p>
                <h2 class="mt-2 text-lg font-semibold text-slate-900 group-hover:text-ifce-800">
                  Alterar Minha Senha
                </h2>
                <p class="mt-1 text-sm text-slate-600">
                  Gerencie a senha da sua conta estudantil no SGLIF.
                </p>
              </a>
            </section>
          }
        }

        <section
          *appHasRole="['ADMINISTRADOR']"
          class="rounded-2xl border border-ifce-200 bg-ifce-50/70 p-5 text-sm text-ifce-950"
        >
          <p class="font-semibold">Governança Administrativa Ativa (RNF-02 / RNF-04)</p>
          <p class="mt-1 text-ifce-900/90">
            Inativações de contas e vínculos encerram sessões imediatamente via controle de versão de
            token e preservam histórico completo na trilha de auditoria.
          </p>
        </section>
      }
    </div>
  `,
})
export class HomePage {
  private readonly authService = inject(AuthService);

  protected readonly currentUser = this.authService.currentUser;
  protected readonly perfil = this.authService.perfil;
}
