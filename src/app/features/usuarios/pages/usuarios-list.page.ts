import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { PerfilAcesso, StatusConta } from '../../../core/auth/auth.models';
import { AuthService } from '../../../core/auth/auth.service';
import { ConfirmModalComponent } from '../../../shared/components/confirm-modal.component';
import { PaginationComponent } from '../../../shared/components/pagination.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { HasRoleDirective } from '../../../shared/directives/has-role.directive';
import {
  PageResponse,
  ProblemViolation,
  extractProblemDetail,
} from '../../../shared/models/api.models';
import { ToastService } from '../../../shared/services/toast.service';
import {
  UsuarioFormModalComponent,
  UsuarioFormValue,
} from '../components/usuario-form-modal.component';
import { Usuario } from '../usuario.models';
import { UsuariosService } from '../usuarios.service';

@Component({
  selector: 'app-usuarios-list-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    StatusBadgeComponent,
    PaginationComponent,
    ConfirmModalComponent,
    UsuarioFormModalComponent,
    HasRoleDirective,
  ],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 class="text-2xl font-bold tracking-tight text-slate-900">Usuários do Sistema</h1>
          <p class="mt-1 text-sm text-slate-600">
            Gerencie cadastros institucionais, perfis RBAC e ciclo de atividade de contas (UC01 /
            DE-04).
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5" *appHasRole="['ADMINISTRADOR']">
          <a
            routerLink="/usuarios/importacao"
            class="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50"
          >
            Importar CSV/XLSX
          </a>
          <button
            type="button"
            class="inline-flex items-center justify-center rounded-lg bg-ifce-700 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-ifce-800"
            (click)="openCreateModal()"
          >
            + Novo Usuário
          </button>
        </div>
      </div>

      <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div class="lg:col-span-2">
            <label for="filtro-busca" class="block text-xs font-semibold uppercase text-slate-500">
              Buscar por nome, matrícula ou e-mail
            </label>
            <input
              id="filtro-busca"
              type="search"
              [value]="busca()"
              (input)="onBuscaInput($event)"
              (keyup.enter)="applyFilters()"
              placeholder="Digite nome, matrícula/SIAPE ou e-mail..."
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
            />
          </div>

          <div>
            <label for="filtro-perfil" class="block text-xs font-semibold uppercase text-slate-500">
              Perfil
            </label>
            <select
              id="filtro-perfil"
              [value]="perfilFiltro()"
              (change)="onPerfilChange($event)"
              class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
            >
              <option value="">Todos os perfis</option>
              <option value="ADMINISTRADOR">Administrador</option>
              <option value="DOCENTE">Docente</option>
              <option value="TECNICO">Técnico</option>
              <option value="ALUNO">Aluno</option>
            </select>
          </div>

          <div>
            <label for="filtro-status" class="block text-xs font-semibold uppercase text-slate-500">
              Status da Conta
            </label>
            <select
              id="filtro-status"
              [value]="statusFiltro()"
              (change)="onStatusChange($event)"
              class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
            >
              <option value="">Todos</option>
              <option value="ATIVO">Ativos</option>
              <option value="INATIVO">Inativos</option>
            </select>
          </div>
        </div>

        <div class="mt-3 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            (click)="clearFilters()"
          >
            Limpar filtros
          </button>
          <button
            type="button"
            class="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
            (click)="applyFilters()"
          >
            Filtrar
          </button>
        </div>
      </section>

      <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        @if (loading()) {
          <div class="p-8 text-center text-sm text-slate-500">Carregando usuários...</div>
        } @else if (loadError()) {
          <div class="p-6 text-center text-sm text-rose-700" role="alert">
            {{ loadError() }}
          </div>
        } @else if (usuarios().length === 0) {
          <div class="p-10 text-center">
            <p class="text-sm font-medium text-slate-700">
              Nenhum usuário encontrado com os filtros aplicados.
            </p>
          </div>
        } @else {
          <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <tr>
                  <th class="px-4 py-3">Nome completo</th>
                  <th class="px-4 py-3">Matrícula / SIAPE</th>
                  <th class="px-4 py-3">E-mail institucional</th>
                  <th class="px-4 py-3">Perfil</th>
                  <th class="px-4 py-3">Status</th>
                  <th class="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                @for (user of usuarios(); track user.id) {
                  <tr class="transition hover:bg-slate-50/70">
                    <td class="px-4 py-3 font-medium text-slate-900">
                      {{ user.nomeCompleto }}
                      @if (user.id === currentUserId()) {
                        <span
                          class="ml-1.5 rounded bg-ifce-50 px-1.5 py-0.5 text-[11px] font-semibold text-ifce-800"
                        >
                          Você
                        </span>
                      }
                    </td>
                    <td class="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-700">
                      {{ user.matriculaSiape }}
                    </td>
                    <td class="px-4 py-3 text-slate-600">{{ user.emailInstitucional }}</td>
                    <td class="whitespace-nowrap px-4 py-3">
                      <app-status-badge [status]="user.perfilAcesso" />
                    </td>
                    <td class="whitespace-nowrap px-4 py-3">
                      <app-status-badge [status]="user.statusConta" />
                    </td>
                    <td class="whitespace-nowrap px-4 py-3 text-right">
                      <div class="inline-flex items-center gap-2" *appHasRole="['ADMINISTRADOR']">
                        <button
                          type="button"
                          class="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          (click)="openEditModal(user)"
                        >
                          Editar
                        </button>

                        @if (user.statusConta === 'ATIVO') {
                          <button
                            type="button"
                            class="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-45"
                            [disabled]="user.id === currentUserId()"
                            [title]="
                              user.id === currentUserId()
                                ? 'Não é possível inativar a própria conta logada.'
                                : 'Inativar usuário e encerrar sessões'
                            "
                            (click)="openStatusModal(user)"
                          >
                            Inativar
                          </button>
                        } @else {
                          <button
                            type="button"
                            class="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                            (click)="openStatusModal(user)"
                          >
                            Reativar
                          </button>
                        }
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <app-pagination
            [page]="pageData().page"
            [size]="pageData().size"
            [totalElements]="pageData().totalElements"
            [totalPages]="pageData().totalPages"
            (pageChange)="onPageChange($event)"
          />
        }
      </section>
    </div>

    <app-usuario-form-modal
      [open]="formModalOpen()"
      [usuario]="editingUsuario()"
      [saving]="savingForm()"
      [serverError]="formServerError()"
      [fieldErrors]="formViolations()"
      (save)="onSaveUsuario($event)"
      (close)="closeFormModal()"
    />

    <app-confirm-modal
      [open]="statusTarget() !== null"
      [title]="
        statusTarget()?.statusConta === 'ATIVO' ? 'Inativar Usuário' : 'Reativar Usuário'
      "
      [message]="statusConfirmMessage()"
      [confirmLabel]="statusTarget()?.statusConta === 'ATIVO' ? 'Inativar Conta' : 'Reativar Conta'"
      [variant]="statusTarget()?.statusConta === 'ATIVO' ? 'danger' : 'primary'"
      [loading]="togglingStatus()"
      [errorMessage]="statusModalError()"
      (confirm)="confirmStatusChange()"
      (cancel)="closeStatusModal()"
    />
  `,
})
export class UsuariosListPage implements OnInit {
  private readonly usuariosService = inject(UsuariosService);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);

  protected readonly currentUserId = computed(() => this.authService.currentUser()?.id ?? null);

  protected readonly busca = signal('');
  protected readonly perfilFiltro = signal<PerfilAcesso | ''>('');
  protected readonly statusFiltro = signal<StatusConta | ''>('');
  protected readonly page = signal(0);
  protected readonly pageSize = 15;

  protected readonly loading = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly pageData = signal<PageResponse<Usuario>>({
    content: [],
    page: 0,
    size: 15,
    totalElements: 0,
    totalPages: 0,
  });
  protected readonly usuarios = computed(() => this.pageData().content);

  // Modal Criar/Editar
  protected readonly formModalOpen = signal(false);
  protected readonly editingUsuario = signal<Usuario | null>(null);
  protected readonly savingForm = signal(false);
  protected readonly formServerError = signal<string | null>(null);
  protected readonly formViolations = signal<readonly ProblemViolation[]>([]);

  // Modal Status (DE-04)
  protected readonly statusTarget = signal<Usuario | null>(null);
  protected readonly togglingStatus = signal(false);
  protected readonly statusModalError = signal<string | null>(null);

  protected readonly statusConfirmMessage = computed(() => {
    const target = this.statusTarget();
    if (!target) {
      return '';
    }
    if (target.statusConta === 'ATIVO') {
      return `Deseja inativar ${target.nomeCompleto} (${target.emailInstitucional})? Todas as sessões ativas serão imediatamente revogadas (DE-04).`;
    }
    return `Deseja reativar a conta de ${target.nomeCompleto} (${target.emailInstitucional})?`;
  });

  ngOnInit(): void {
    this.loadUsuarios();
  }

  protected loadUsuarios(): void {
    this.loading.set(true);
    this.loadError.set(null);

    this.usuariosService
      .listar({
        busca: this.busca(),
        perfil: this.perfilFiltro(),
        status: this.statusFiltro(),
        page: this.page(),
        size: this.pageSize,
      })
      .subscribe({
        next: (res) => {
          this.pageData.set(res);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          const problem = extractProblemDetail(err);
          this.loadError.set(problem.detail || 'Erro ao carregar usuários.');
          this.loading.set(false);
        },
      });
  }

  protected onBuscaInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.busca.set(value);
  }

  protected onPerfilChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as PerfilAcesso | '';
    this.perfilFiltro.set(value);
    this.page.set(0);
    this.loadUsuarios();
  }

  protected onStatusChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as StatusConta | '';
    this.statusFiltro.set(value);
    this.page.set(0);
    this.loadUsuarios();
  }

  protected applyFilters(): void {
    this.page.set(0);
    this.loadUsuarios();
  }

  protected clearFilters(): void {
    this.busca.set('');
    this.perfilFiltro.set('');
    this.statusFiltro.set('');
    this.page.set(0);
    this.loadUsuarios();
  }

  protected onPageChange(nextPage: number): void {
    this.page.set(nextPage);
    this.loadUsuarios();
  }

  protected openCreateModal(): void {
    this.editingUsuario.set(null);
    this.formServerError.set(null);
    this.formViolations.set([]);
    this.formModalOpen.set(true);
  }

  protected openEditModal(usuario: Usuario): void {
    this.editingUsuario.set(usuario);
    this.formServerError.set(null);
    this.formViolations.set([]);
    this.formModalOpen.set(true);
  }

  protected closeFormModal(): void {
    if (!this.savingForm()) {
      this.formModalOpen.set(false);
    }
  }

  protected onSaveUsuario(payload: UsuarioFormValue): void {
    this.savingForm.set(true);
    this.formServerError.set(null);
    this.formViolations.set([]);

    const editing = this.editingUsuario();
    const request$ = editing
      ? this.usuariosService.atualizar(editing.id, {
          nomeCompleto: payload.nomeCompleto,
          matriculaSiape: payload.matriculaSiape,
          emailInstitucional: payload.emailInstitucional,
          perfilAcesso: payload.perfilAcesso,
        })
      : this.usuariosService.criar({
          nomeCompleto: payload.nomeCompleto,
          matriculaSiape: payload.matriculaSiape,
          emailInstitucional: payload.emailInstitucional,
          perfilAcesso: payload.perfilAcesso,
          senha: payload.senha ?? '',
        });

    request$.subscribe({
      next: () => {
        this.savingForm.set(false);
        this.formModalOpen.set(false);
        this.toastService.success(
          editing ? 'Usuário atualizado com sucesso.' : 'Usuário cadastrado com sucesso.',
        );
        this.loadUsuarios();
      },
      error: (err: unknown) => {
        const problem = extractProblemDetail(err);
        this.savingForm.set(false);
        this.formServerError.set(problem.detail);
        this.formViolations.set(problem.violations ?? []);
      },
    });
  }

  protected openStatusModal(usuario: Usuario): void {
    this.statusModalError.set(null);
    this.statusTarget.set(usuario);
  }

  protected closeStatusModal(): void {
    if (!this.togglingStatus()) {
      this.statusTarget.set(null);
      this.statusModalError.set(null);
    }
  }

  protected confirmStatusChange(): void {
    const target = this.statusTarget();
    if (!target) {
      return;
    }

    const nextStatus: StatusConta = target.statusConta === 'ATIVO' ? 'INATIVO' : 'ATIVO';
    this.togglingStatus.set(true);
    this.statusModalError.set(null);

    this.usuariosService.alterarStatus(target.id, nextStatus).subscribe({
      next: () => {
        this.togglingStatus.set(false);
        this.statusTarget.set(null);
        this.toastService.success(
          nextStatus === 'INATIVO'
            ? 'Usuário inativado e sessões revogadas.'
            : 'Usuário reativado com sucesso.',
        );
        this.loadUsuarios();
      },
      error: (err: unknown) => {
        const problem = extractProblemDetail(err);
        this.togglingStatus.set(false);
        this.statusModalError.set(problem.detail);
      },
    });
  }
}
