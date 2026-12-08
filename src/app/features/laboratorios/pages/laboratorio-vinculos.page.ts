import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { ConfirmModalComponent } from '../../../shared/components/confirm-modal.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { HasRoleDirective } from '../../../shared/directives/has-role.directive';
import { ProblemViolation, extractProblemDetail } from '../../../shared/models/api.models';
import { ToastService } from '../../../shared/services/toast.service';
import {
  DisciplinaFormModalComponent,
  DisciplinaFormValue,
} from '../components/disciplina-form-modal.component';
import {
  Disciplina,
  DocenteOption,
  Laboratorio,
  TipoVinculoDocente,
  VinculoDocente,
} from '../laboratorio.models';
import { LaboratoriosService } from '../laboratorios.service';

@Component({
  selector: 'app-laboratorio-vinculos-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    StatusBadgeComponent,
    ConfirmModalComponent,
    DisciplinaFormModalComponent,
    HasRoleDirective,
  ],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <a
            routerLink="/laboratorios"
            class="inline-flex items-center text-xs font-semibold uppercase tracking-wide text-ifce-700 hover:underline"
          >
            ← Voltar aos laboratórios
          </a>
          <h1 class="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            {{ laboratorio()?.nomeIdentificacao || 'Vínculos do Laboratório' }}
          </h1>
          @if (laboratorio(); as lab) {
            <div class="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-slate-600">
              <span>{{ lab.bloco }} • Sala {{ lab.sala }}</span>
              <span>•</span>
              <span>{{ lab.curso || 'Uso Geral' }}</span>
              <app-status-badge [status]="lab.statusLaboratorio" />
            </div>
          }
        </div>

        <button
          *appHasRole="['ADMINISTRADOR']"
          type="button"
          class="inline-flex items-center justify-center rounded-lg bg-ifce-700 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-ifce-800"
          (click)="openDisciplinaModal()"
        >
          + Cadastrar Disciplina (RF-03)
        </button>
      </div>

      @if (loadError()) {
        <div
          class="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
          role="alert"
        >
          {{ loadError() }}
        </div>
      }

      <div class="border-b border-slate-200">
        <nav class="-mb-px flex gap-6" aria-label="Abas de gestão do laboratório">
          <button
            type="button"
            class="border-b-2 px-1 pb-3 text-sm font-semibold transition"
            [class]="
              activeTab() === 'vinculos'
                ? 'border-ifce-700 text-ifce-800'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            "
            (click)="activeTab.set('vinculos')"
          >
            Vínculos Docentes ({{ vinculos().length }})
          </button>

          @if (canViewDisciplinas()) {
            <button
              type="button"
              class="border-b-2 px-1 pb-3 text-sm font-semibold transition"
              [class]="
                activeTab() === 'disciplinas'
                  ? 'border-ifce-700 text-ifce-800'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              "
              (click)="activeTab.set('disciplinas')"
            >
              Disciplinas Vinculadas ({{ disciplinas().length }})
            </button>
          }
        </nav>
      </div>

      @if (activeTab() === 'vinculos') {
        <section
          *appHasRole="['ADMINISTRADOR']"
          class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <h2 class="text-base font-semibold text-slate-900">
            Vincular Docente Responsável (UC03)
          </h2>
          <p class="mt-1 text-xs text-slate-500">
            Apenas docentes com perfil DOCENTE e status ATIVO podem ser vinculados (UC03-E1).
          </p>

          @if (vinculoFormError()) {
            <div
              class="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
              role="alert"
            >
              {{ vinculoFormError() }}
            </div>
          }

          <div class="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div class="lg:col-span-2">
              <label for="busca-docente" class="block text-xs font-semibold uppercase text-slate-500">
                Buscar docente ativo
              </label>
              <div class="mt-1 flex gap-2">
                <input
                  id="busca-docente"
                  type="search"
                  [value]="docenteBusca()"
                  (input)="docenteBusca.set(asInputValue($event))"
                  (keyup.enter)="buscarDocentes()"
                  placeholder="Nome ou matrícula SIAPE..."
                  class="block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                />
                <button
                  type="button"
                  class="shrink-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  (click)="buscarDocentes()"
                >
                  Buscar
                </button>
              </div>
            </div>

            <div>
              <label
                for="select-docente"
                class="block text-xs font-semibold uppercase text-slate-500"
              >
                Docente selecionado
              </label>
              <select
                id="select-docente"
                [value]="selectedDocenteId()"
                (change)="selectedDocenteId.set(asSelectValue($event))"
                class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
              >
                <option value="">Selecione um docente...</option>
                @for (doc of docentesAtivos(); track doc.id) {
                  <option [value]="'' + doc.id">
                    {{ doc.nomeCompleto }} ({{ doc.matriculaSiape }})
                  </option>
                }
              </select>
            </div>

            <div>
              <label for="tipo-vinculo" class="block text-xs font-semibold uppercase text-slate-500">
                Tipo de vínculo
              </label>
              <select
                id="tipo-vinculo"
                [value]="tipoVinculo()"
                (change)="onTipoVinculoChange($event)"
                class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
              >
                <option value="RESPONSAVEL_DIRETO">Responsável Direto</option>
                <option value="SOLICITACAO_TEMPORARIA">Solicitação Temporária</option>
              </select>
            </div>
          </div>

          <div class="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <label for="data-inicio" class="block text-xs font-semibold uppercase text-slate-500">
                Início de acesso (opcional)
              </label>
              <input
                id="data-inicio"
                type="date"
                [value]="dataInicioAcesso()"
                (input)="dataInicioAcesso.set(asInputValue($event))"
                class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
              />
            </div>

            <div>
              <label for="data-fim" class="block text-xs font-semibold uppercase text-slate-500">
                Fim de acesso (opcional)
              </label>
              <input
                id="data-fim"
                type="date"
                [value]="dataFimAcesso()"
                (input)="dataFimAcesso.set(asInputValue($event))"
                class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
              />
            </div>

            <div class="flex items-end justify-end">
              <button
                type="button"
                class="w-full rounded-lg bg-ifce-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-ifce-800 disabled:opacity-50 sm:w-auto"
                [disabled]="linking() || !selectedDocenteId()"
                (click)="vincularDocente()"
              >
                @if (linking()) {
                  Vinculando...
                } @else {
                  Vincular Docente
                }
              </button>
            </div>
          </div>
        </section>

        <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          @if (loading()) {
            <div class="p-8 text-center text-sm text-slate-500">Carregando vínculos...</div>
          } @else if (vinculos().length === 0) {
            <div class="p-10 text-center text-sm text-slate-600">
              Nenhum vínculo docente registrado para este laboratório.
            </div>
          } @else {
            <div class="overflow-x-auto">
              <table class="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th class="px-4 py-3">Docente</th>
                    <th class="px-4 py-3">Tipo de Vínculo</th>
                    <th class="px-4 py-3">Disciplina</th>
                    <th class="px-4 py-3">Período</th>
                    <th class="px-4 py-3">Status</th>
                    <th class="px-4 py-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  @for (vinc of vinculos(); track vinc.id) {
                    <tr class="hover:bg-slate-50/70">
                      <td class="px-4 py-3">
                        <p class="font-medium text-slate-900">{{ vinc.nomeDocente }}</p>
                        @if (vinc.emailDocente) {
                          <p class="text-xs text-slate-500">{{ vinc.emailDocente }}</p>
                        }
                      </td>
                      <td class="whitespace-nowrap px-4 py-3">
                        <app-status-badge [status]="vinc.tipoVinculo" />
                      </td>
                      <td class="px-4 py-3 text-slate-600">
                        {{ vinc.nomeDisciplina || '—' }}
                      </td>
                      <td class="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                        @if (vinc.dataInicioAcesso || vinc.dataFimAcesso) {
                          {{ vinc.dataInicioAcesso || 'Início imediato' }} →
                          {{ vinc.dataFimAcesso || 'Indeterminado' }}
                        } @else {
                          Permanente
                        }
                      </td>
                      <td class="whitespace-nowrap px-4 py-3">
                        <app-status-badge [status]="vinc.ativo ? 'ATIVO' : 'INATIVO'" />
                      </td>
                      <td class="whitespace-nowrap px-4 py-3 text-right">
                        @if (vinc.ativo) {
                          <button
                            *appHasRole="['ADMINISTRADOR']"
                            type="button"
                            class="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                            (click)="revogarTarget.set(vinc)"
                          >
                            Revogar
                          </button>
                        }
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>
      } @else if (activeTab() === 'disciplinas' && canViewDisciplinas()) {
        <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          @if (disciplinas().length === 0) {
            <div class="p-10 text-center text-sm text-slate-600">
              Nenhuma disciplina vinculada a este laboratório.
            </div>
          } @else {
            <div class="overflow-x-auto">
              <table class="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th class="px-4 py-3">Código</th>
                    <th class="px-4 py-3">Disciplina</th>
                    <th class="px-4 py-3">Período Letivo</th>
                    <th class="px-4 py-3">Docente</th>
                    <th class="px-4 py-3">Status</th>
                    <th class="px-4 py-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  @for (disc of disciplinas(); track disc.id) {
                    <tr class="hover:bg-slate-50/70">
                      <td class="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                        {{ disc.codigo }}
                      </td>
                      <td class="px-4 py-3 font-medium text-slate-900">{{ disc.nome }}</td>
                      <td class="whitespace-nowrap px-4 py-3 text-slate-600">
                        {{ disc.periodoLetivo }}
                      </td>
                      <td class="px-4 py-3 text-slate-600">
                        {{ disc.nomeDocente || ('Docente #' + disc.idDocente) }}
                      </td>
                      <td class="whitespace-nowrap px-4 py-3">
                        <app-status-badge
                          [status]="disc.ativo ? 'ATIVO' : 'INATIVO'"
                          [label]="disc.ativo ? 'Ativa' : 'Encerrada'"
                        />
                      </td>
                      <td class="whitespace-nowrap px-4 py-3 text-right">
                        @if (disc.ativo) {
                          <button
                            *appHasRole="['ADMINISTRADOR']"
                            type="button"
                            class="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                            (click)="encerrarTarget.set(disc)"
                          >
                            Encerrar
                          </button>
                        }
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>
      }
    </div>

    <app-disciplina-form-modal
      [open]="disciplinaModalOpen()"
      [docentes]="docentesAtivos()"
      [laboratorioNome]="laboratorio()?.nomeIdentificacao ?? ''"
      [saving]="savingDisciplina()"
      [serverError]="disciplinaServerError()"
      [fieldErrors]="disciplinaViolations()"
      (save)="onCreateDisciplina($event)"
      (close)="closeDisciplinaModal()"
    />

    <app-confirm-modal
      [open]="revogarTarget() !== null"
      title="Revogar Vínculo Docente"
      [message]="revogarMessage()"
      confirmLabel="Revogar Vínculo"
      variant="danger"
      [loading]="revogando()"
      (confirm)="confirmRevogarVinculo()"
      (cancel)="revogarTarget.set(null)"
    />

    <app-confirm-modal
      [open]="encerrarTarget() !== null"
      title="Encerrar Disciplina"
      [message]="encerrarMessage()"
      confirmLabel="Encerrar Disciplina"
      variant="danger"
      [loading]="encerrando()"
      (confirm)="confirmEncerrarDisciplina()"
      (cancel)="encerrarTarget.set(null)"
    />
  `,
})
export class LaboratorioVinculosPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly laboratoriosService = inject(LaboratoriosService);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);

  protected readonly laboratorioId = signal(0);
  protected readonly laboratorio = signal<Laboratorio | null>(null);
  protected readonly vinculos = signal<readonly VinculoDocente[]>([]);
  protected readonly disciplinas = signal<readonly Disciplina[]>([]);
  protected readonly docentesAtivos = signal<readonly DocenteOption[]>([]);

  protected readonly activeTab = signal<'vinculos' | 'disciplinas'>('vinculos');
  protected readonly loading = signal(false);
  protected readonly loadError = signal<string | null>(null);

  protected readonly canViewDisciplinas = computed(() =>
    this.authService.hasAnyRole(['ADMINISTRADOR', 'DOCENTE']),
  );

  // Novo vínculo (UC03)
  protected readonly docenteBusca = signal('');
  protected readonly selectedDocenteId = signal('');
  protected readonly tipoVinculo = signal<TipoVinculoDocente>('RESPONSAVEL_DIRETO');
  protected readonly dataInicioAcesso = signal('');
  protected readonly dataFimAcesso = signal('');
  protected readonly linking = signal(false);
  protected readonly vinculoFormError = signal<string | null>(null);

  // Modal Disciplina (RF-03)
  protected readonly disciplinaModalOpen = signal(false);
  protected readonly savingDisciplina = signal(false);
  protected readonly disciplinaServerError = signal<string | null>(null);
  protected readonly disciplinaViolations = signal<readonly ProblemViolation[]>([]);

  // Confirmações
  protected readonly revogarTarget = signal<VinculoDocente | null>(null);
  protected readonly revogando = signal(false);
  protected readonly encerrarTarget = signal<Disciplina | null>(null);
  protected readonly encerrando = signal(false);

  protected readonly revogarMessage = computed(() => {
    const target = this.revogarTarget();
    return target
      ? `Deseja revogar logicamente o vínculo de ${target.nomeDocente} com este laboratório?`
      : '';
  });

  protected readonly encerrarMessage = computed(() => {
    const target = this.encerrarTarget();
    return target
      ? `Deseja encerrar a disciplina "${target.codigo} - ${target.nome}"? O vínculo automático do docente também será revogado (RF-03).`
      : '';
  });

  ngOnInit(): void {
    const rawId = this.route.snapshot.paramMap.get('id');
    const id = Number(rawId);
    if (!Number.isFinite(id) || id <= 0) {
      this.loadError.set('Identificador de laboratório inválido.');
      return;
    }

    this.laboratorioId.set(id);
    this.carregarDados();

    if (this.authService.hasAnyRole(['ADMINISTRADOR'])) {
      this.buscarDocentes();
    }
  }

  protected carregarDados(): void {
    const id = this.laboratorioId();
    this.loading.set(true);
    this.loadError.set(null);

    this.laboratoriosService.buscarPorId(id).subscribe({
      next: (lab) => {
        this.laboratorio.set(lab);
      },
      error: (err: unknown) => {
        const problem = extractProblemDetail(err);
        this.loadError.set(problem.detail);
      },
    });

    this.laboratoriosService.listarVinculos(id).subscribe({
      next: (items) => {
        this.vinculos.set(items);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        const problem = extractProblemDetail(err);
        this.loadError.set(problem.detail);
        this.loading.set(false);
      },
    });

    if (this.canViewDisciplinas()) {
      this.carregarDisciplinas();
    }
  }

  protected carregarDisciplinas(): void {
    const id = this.laboratorioId();
    this.laboratoriosService.listarDisciplinas(id).subscribe({
      next: (items) => {
        this.disciplinas.set(items.filter((d) => d.idLaboratorio === id));
      },
      error: () => {
        this.disciplinas.set([]);
      },
    });
  }

  protected buscarDocentes(): void {
    this.laboratoriosService.listarDocentesAtivos(this.docenteBusca()).subscribe({
      next: (items) => this.docentesAtivos.set(items),
      error: () => this.docentesAtivos.set([]),
    });
  }

  protected vincularDocente(): void {
    const idDocente = Number(this.selectedDocenteId());
    if (!idDocente) {
      return;
    }

    this.linking.set(true);
    this.vinculoFormError.set(null);

    this.laboratoriosService
      .vincularDocente(this.laboratorioId(), {
        idDocente,
        tipoVinculo: this.tipoVinculo(),
        dataInicioAcesso: this.dataInicioAcesso() || null,
        dataFimAcesso: this.dataFimAcesso() || null,
      })
      .subscribe({
        next: () => {
          this.linking.set(false);
          this.selectedDocenteId.set('');
          this.dataInicioAcesso.set('');
          this.dataFimAcesso.set('');
          this.toastService.success('Docente vinculado ao laboratório com sucesso.');
          this.carregarDados();
        },
        error: (err: unknown) => {
          const problem = extractProblemDetail(err);
          this.linking.set(false);
          this.vinculoFormError.set(problem.detail);
        },
      });
  }

  protected confirmRevogarVinculo(): void {
    const target = this.revogarTarget();
    if (!target) {
      return;
    }

    this.revogando.set(true);
    this.laboratoriosService.revogarVinculo(this.laboratorioId(), target.id).subscribe({
      next: () => {
        this.revogando.set(false);
        this.revogarTarget.set(null);
        this.toastService.success('Vínculo revogado com sucesso.');
        this.carregarDados();
      },
      error: (err: unknown) => {
        const problem = extractProblemDetail(err);
        this.revogando.set(false);
        this.revogarTarget.set(null);
        this.toastService.error(problem.detail);
      },
    });
  }

  protected openDisciplinaModal(): void {
    this.disciplinaServerError.set(null);
    this.disciplinaViolations.set([]);
    this.disciplinaModalOpen.set(true);
    if (this.docentesAtivos().length === 0) {
      this.buscarDocentes();
    }
  }

  protected closeDisciplinaModal(): void {
    if (!this.savingDisciplina()) {
      this.disciplinaModalOpen.set(false);
    }
  }

  protected onCreateDisciplina(value: DisciplinaFormValue): void {
    this.savingDisciplina.set(true);
    this.disciplinaServerError.set(null);
    this.disciplinaViolations.set([]);

    this.laboratoriosService
      .criarDisciplina({
        ...value,
        idLaboratorio: this.laboratorioId(),
      })
      .subscribe({
        next: () => {
          this.savingDisciplina.set(false);
          this.disciplinaModalOpen.set(false);
          this.toastService.success(
            'Disciplina cadastrada e vínculo docente criado automaticamente (RF-03).',
          );
          this.carregarDados();
        },
        error: (err: unknown) => {
          const problem = extractProblemDetail(err);
          this.savingDisciplina.set(false);
          this.disciplinaServerError.set(problem.detail);
          this.disciplinaViolations.set(problem.violations ?? []);
        },
      });
  }

  protected confirmEncerrarDisciplina(): void {
    const target = this.encerrarTarget();
    if (!target) {
      return;
    }

    this.encerrando.set(true);
    this.laboratoriosService.encerrarDisciplina(target.id).subscribe({
      next: () => {
        this.encerrando.set(false);
        this.encerrarTarget.set(null);
        this.toastService.success('Disciplina encerrada e vínculo associado revogado.');
        this.carregarDados();
      },
      error: (err: unknown) => {
        const problem = extractProblemDetail(err);
        this.encerrando.set(false);
        this.encerrarTarget.set(null);
        this.toastService.error(problem.detail);
      },
    });
  }

  protected asInputValue(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected asSelectValue(event: Event): string {
    return (event.target as HTMLSelectElement).value;
  }

  protected onTipoVinculoChange(event: Event): void {
    this.tipoVinculo.set((event.target as HTMLSelectElement).value as TipoVinculoDocente);
  }
}
