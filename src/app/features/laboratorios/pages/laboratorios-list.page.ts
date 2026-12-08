import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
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
  LaboratorioFormModalComponent,
  LaboratorioFormValue,
} from '../components/laboratorio-form-modal.component';
import { Laboratorio, StatusLaboratorio } from '../laboratorio.models';
import { LaboratoriosService } from '../laboratorios.service';

@Component({
  selector: 'app-laboratorios-list-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    StatusBadgeComponent,
    PaginationComponent,
    ConfirmModalComponent,
    LaboratorioFormModalComponent,
    HasRoleDirective,
  ],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 class="text-2xl font-bold tracking-tight text-slate-900">Laboratórios do Campus</h1>
          <p class="mt-1 text-sm text-slate-600">
            Consulte espaços físicos, disponibilidade, previsão de retorno (DE-05) e vínculos
            docentes (UC02 / UC03).
          </p>
        </div>

        <button
          *appHasRole="['ADMINISTRADOR']"
          type="button"
          class="inline-flex items-center justify-center rounded-lg bg-ifce-700 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-ifce-800"
          (click)="openCreateModal()"
        >
          + Novo Laboratório
        </button>
      </div>

      <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label for="lab-busca" class="block text-xs font-semibold uppercase text-slate-500">
              Buscar laboratório
            </label>
            <input
              id="lab-busca"
              type="search"
              [value]="busca()"
              (input)="busca.set(asInputValue($event))"
              (keyup.enter)="applyFilters()"
              placeholder="Nome ou sala..."
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
            />
          </div>

          <div>
            <label for="lab-bloco" class="block text-xs font-semibold uppercase text-slate-500">
              Bloco
            </label>
            <input
              id="lab-bloco"
              type="text"
              [value]="blocoFiltro()"
              (input)="blocoFiltro.set(asInputValue($event))"
              (keyup.enter)="applyFilters()"
              placeholder="Ex.: Bloco A"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
            />
          </div>

          <div>
            <label for="lab-curso" class="block text-xs font-semibold uppercase text-slate-500">
              Curso
            </label>
            <input
              id="lab-curso"
              type="text"
              [value]="cursoFiltro()"
              (input)="cursoFiltro.set(asInputValue($event))"
              (keyup.enter)="applyFilters()"
              placeholder="Ex.: Telemática"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
            />
          </div>

          <div>
            <label for="lab-status" class="block text-xs font-semibold uppercase text-slate-500">
              Status
            </label>
            <select
              id="lab-status"
              [value]="statusFiltro()"
              (change)="onStatusFilterChange($event)"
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
          <div class="p-8 text-center text-sm text-slate-500">Carregando laboratórios...</div>
        } @else if (loadError()) {
          <div class="p-6 text-center text-sm text-rose-700" role="alert">
            {{ loadError() }}
          </div>
        } @else if (laboratorios().length === 0) {
          <div class="p-10 text-center">
            <p class="text-sm font-medium text-slate-700">
              Nenhum laboratório encontrado com os filtros aplicados.
            </p>
          </div>
        } @else {
          <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <tr>
                  <th class="px-4 py-3">Laboratório</th>
                  <th class="px-4 py-3">Localização Física</th>
                  <th class="px-4 py-3">Curso</th>
                  <th class="px-4 py-3">Capacidade</th>
                  <th class="px-4 py-3">Status</th>
                  <th class="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                @for (lab of laboratorios(); track lab.id) {
                  <tr class="transition hover:bg-slate-50/70">
                    <td class="px-4 py-3">
                      <p class="font-semibold text-slate-900">{{ lab.nomeIdentificacao }}</p>
                      @if (lab.vinculadoAoDocente) {
                        <span
                          class="mt-1 inline-flex rounded bg-ifce-50 px-2 py-0.5 text-[11px] font-semibold text-ifce-800"
                        >
                          Vinculado a você
                        </span>
                      }
                    </td>
                    <td class="whitespace-nowrap px-4 py-3 font-medium text-slate-700">
                      {{ lab.bloco }} • Sala {{ lab.sala }}
                    </td>
                    <td class="px-4 py-3 text-slate-600">{{ lab.curso || 'Uso Geral' }}</td>
                    <td class="whitespace-nowrap px-4 py-3 text-slate-600">
                      {{ lab.capacidadeAlunos ?? 0 }} alunos
                    </td>
                    <td class="whitespace-nowrap px-4 py-3">
                      <app-status-badge [status]="lab.statusLaboratorio" />
                      @if (lab.statusLaboratorio === 'INATIVO' && lab.previsaoRetorno) {
                        <p class="mt-1 text-xs text-slate-500">
                          Retorno previsto: {{ lab.previsaoRetorno }}
                        </p>
                      }
                    </td>
                    <td class="whitespace-nowrap px-4 py-3 text-right">
                      <div class="inline-flex items-center gap-2">
                        <a
                          *appHasRole="['ADMINISTRADOR', 'DOCENTE', 'TECNICO']"
                          [routerLink]="['/laboratorios', lab.id, 'vinculos']"
                          class="rounded-md border border-ifce-200 bg-ifce-50 px-2.5 py-1 text-xs font-semibold text-ifce-800 hover:bg-ifce-100"
                        >
                          Vínculos
                        </a>

                        <ng-container *appHasRole="['ADMINISTRADOR']">
                          <button
                            type="button"
                            class="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            (click)="openEditModal(lab)"
                          >
                            Editar
                          </button>

                          @if (lab.statusLaboratorio === 'ATIVO') {
                            <button
                              type="button"
                              class="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                              (click)="openStatusModal(lab)"
                            >
                              Inativar
                            </button>
                          } @else {
                            <button
                              type="button"
                              class="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                              (click)="openStatusModal(lab)"
                            >
                              Reativar
                            </button>
                          }
                        </ng-container>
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

    <app-laboratorio-form-modal
      [open]="formModalOpen()"
      [laboratorio]="editingLab()"
      [saving]="savingForm()"
      [serverError]="formServerError()"
      [fieldErrors]="formViolations()"
      (save)="onSaveLaboratorio($event)"
      (close)="closeFormModal()"
    />

    <app-confirm-modal
      [open]="statusTarget() !== null"
      [title]="
        statusTarget()?.statusLaboratorio === 'ATIVO'
          ? 'Inativar Laboratório'
          : 'Reativar Laboratório'
      "
      [message]="statusConfirmMessage()"
      [confirmLabel]="
        statusTarget()?.statusLaboratorio === 'ATIVO' ? 'Inativar Espaço' : 'Reativar Espaço'
      "
      [variant]="statusTarget()?.statusLaboratorio === 'ATIVO' ? 'danger' : 'primary'"
      [loading]="togglingStatus()"
      [errorMessage]="statusModalError()"
      (confirm)="confirmStatusChange()"
      (cancel)="closeStatusModal()"
    >
      @if (statusTarget()?.statusLaboratorio === 'ATIVO') {
        <div>
          <label for="status-previsao-retorno" class="block text-xs font-semibold text-slate-700">
            Previsão de retorno (opcional)
          </label>
          <input
            id="status-previsao-retorno"
            type="date"
            [value]="previsaoRetorno()"
            (input)="previsaoRetorno.set(asInputValue($event))"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
          />
        </div>
      }
    </app-confirm-modal>
  `,
})
export class LaboratoriosListPage implements OnInit {
  private readonly laboratoriosService = inject(LaboratoriosService);
  private readonly toastService = inject(ToastService);

  protected readonly busca = signal('');
  protected readonly blocoFiltro = signal('');
  protected readonly cursoFiltro = signal('');
  protected readonly statusFiltro = signal<StatusLaboratorio | ''>('');
  protected readonly page = signal(0);
  protected readonly pageSize = 15;

  protected readonly loading = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly pageData = signal<PageResponse<Laboratorio>>({
    content: [],
    page: 0,
    size: 15,
    totalElements: 0,
    totalPages: 0,
  });
  protected readonly laboratorios = computed(() => this.pageData().content);

  // Modal Criar/Editar
  protected readonly formModalOpen = signal(false);
  protected readonly editingLab = signal<Laboratorio | null>(null);
  protected readonly savingForm = signal(false);
  protected readonly formServerError = signal<string | null>(null);
  protected readonly formViolations = signal<readonly ProblemViolation[]>([]);

  // Modal Status (DE-05)
  protected readonly statusTarget = signal<Laboratorio | null>(null);
  protected readonly previsaoRetorno = signal('');
  protected readonly togglingStatus = signal(false);
  protected readonly statusModalError = signal<string | null>(null);

  protected readonly statusConfirmMessage = computed(() => {
    const target = this.statusTarget();
    if (!target) {
      return '';
    }
    if (target.statusLaboratorio === 'ATIVO') {
      return `Deseja inativar o laboratório "${target.nomeIdentificacao}" (${target.bloco} - Sala ${target.sala})?`;
    }
    return `Deseja reativar "${target.nomeIdentificacao}" (${target.bloco} - Sala ${target.sala})? O sistema validará se o espaço físico segue disponível (DE-05).`;
  });

  ngOnInit(): void {
    this.loadLaboratorios();
  }

  protected loadLaboratorios(): void {
    this.loading.set(true);
    this.loadError.set(null);

    this.laboratoriosService
      .listar({
        busca: this.busca(),
        bloco: this.blocoFiltro(),
        curso: this.cursoFiltro(),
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
          this.loadError.set(problem.detail || 'Não foi possível carregar os laboratórios.');
          this.loading.set(false);
        },
      });
  }

  protected asInputValue(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected onStatusFilterChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as StatusLaboratorio | '';
    this.statusFiltro.set(value);
    this.page.set(0);
    this.loadLaboratorios();
  }

  protected applyFilters(): void {
    this.page.set(0);
    this.loadLaboratorios();
  }

  protected clearFilters(): void {
    this.busca.set('');
    this.blocoFiltro.set('');
    this.cursoFiltro.set('');
    this.statusFiltro.set('');
    this.page.set(0);
    this.loadLaboratorios();
  }

  protected onPageChange(nextPage: number): void {
    this.page.set(nextPage);
    this.loadLaboratorios();
  }

  protected openCreateModal(): void {
    this.editingLab.set(null);
    this.formServerError.set(null);
    this.formViolations.set([]);
    this.formModalOpen.set(true);
  }

  protected openEditModal(lab: Laboratorio): void {
    this.editingLab.set(lab);
    this.formServerError.set(null);
    this.formViolations.set([]);
    this.formModalOpen.set(true);
  }

  protected closeFormModal(): void {
    if (!this.savingForm()) {
      this.formModalOpen.set(false);
    }
  }

  protected onSaveLaboratorio(payload: LaboratorioFormValue): void {
    this.savingForm.set(true);
    this.formServerError.set(null);
    this.formViolations.set([]);

    const editing = this.editingLab();
    const request$ = editing
      ? this.laboratoriosService.atualizar(editing.id, {
          nomeIdentificacao: payload.nomeIdentificacao,
          bloco: payload.bloco,
          sala: payload.sala,
          curso: payload.curso,
          capacidadeAlunos: payload.capacidadeAlunos,
        })
      : this.laboratoriosService.criar({
          nomeIdentificacao: payload.nomeIdentificacao,
          bloco: payload.bloco,
          sala: payload.sala,
          curso: payload.curso,
          capacidadeAlunos: payload.capacidadeAlunos,
          statusLaboratorio: payload.statusLaboratorio,
          previsaoRetorno: payload.previsaoRetorno,
        });

    request$.subscribe({
      next: () => {
        this.savingForm.set(false);
        this.formModalOpen.set(false);
        this.toastService.success(
          editing ? 'Laboratório atualizado com sucesso.' : 'Laboratório cadastrado com sucesso.',
        );
        this.loadLaboratorios();
      },
      error: (err: unknown) => {
        const problem = extractProblemDetail(err);
        this.savingForm.set(false);
        this.formServerError.set(problem.detail);
        this.formViolations.set(problem.violations ?? []);
      },
    });
  }

  protected openStatusModal(lab: Laboratorio): void {
    this.statusModalError.set(null);
    this.previsaoRetorno.set(lab.previsaoRetorno ?? '');
    this.statusTarget.set(lab);
  }

  protected closeStatusModal(): void {
    if (!this.togglingStatus()) {
      this.statusTarget.set(null);
      this.statusModalError.set(null);
      this.previsaoRetorno.set('');
    }
  }

  protected confirmStatusChange(): void {
    const target = this.statusTarget();
    if (!target) {
      return;
    }

    const nextStatus: StatusLaboratorio =
      target.statusLaboratorio === 'ATIVO' ? 'INATIVO' : 'ATIVO';

    this.togglingStatus.set(true);
    this.statusModalError.set(null);

    this.laboratoriosService
      .alterarStatus(target.id, {
        statusLaboratorio: nextStatus,
        previsaoRetorno:
          nextStatus === 'INATIVO' && this.previsaoRetorno() ? this.previsaoRetorno() : null,
      })
      .subscribe({
        next: () => {
          this.togglingStatus.set(false);
          this.statusTarget.set(null);
          this.previsaoRetorno.set('');
          this.toastService.success(
            nextStatus === 'INATIVO'
              ? 'Laboratório inativado com sucesso.'
              : 'Laboratório reativado com sucesso.',
          );
          this.loadLaboratorios();
        },
        error: (err: unknown) => {
          const problem = extractProblemDetail(err);
          this.togglingStatus.set(false);
          this.statusModalError.set(problem.detail);
        },
      });
  }
}
