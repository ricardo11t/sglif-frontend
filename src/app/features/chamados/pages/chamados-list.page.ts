import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { PaginationComponent } from '../../../shared/components/pagination.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { PageResponse, extractProblemDetail } from '../../../shared/models/api.models';
import { ToastService } from '../../../shared/services/toast.service';
import {
  AbrirChamadoPayload,
  ChamadoResumo,
  DocenteChamadoOption,
  EquipamentoOpcaoChamado,
  LaboratorioChamadoOption,
  PRIORIDADE_OPTIONS,
  PrioridadeChamado,
  StatusChamado,
  TipoChamado,
} from '../chamado.models';
import { ChamadosService } from '../chamados.service';
import { NovoChamadoModalComponent } from '../components/novo-chamado-modal.component';

@Component({
  selector: 'app-chamados-list-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, DatePipe, StatusBadgeComponent, PaginationComponent, NovoChamadoModalComponent],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 class="text-2xl font-bold tracking-tight text-slate-900">
            Central de Chamados e Triagem
          </h1>
          <p class="mt-1 text-sm text-slate-600">
            @switch (perfil()) {
              @case ('ALUNO') {
                Registre ocorrências nos laboratórios indicando o docente presente na aula (UC11 / RF-24).
              }
              @case ('DOCENTE') {
                Consulte chamados abertos por você ou vinculados à sua presença em aula (RF-24).
              }
              @default {
                Fila unificada de manutenção e movimentação com triagem, prioridade (RF-18) e abertura de OS (UC07).
              }
            }
          </p>
        </div>

        <button
          type="button"
          class="inline-flex items-center justify-center rounded-lg bg-ifce-700 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-ifce-800"
          (click)="openNovoChamadoModal()"
        >
          + Abrir Chamado
        </button>
      </div>

      <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div class="lg:col-span-2">
            <label for="filtro-busca" class="block text-xs font-medium text-slate-600">
              Buscar por protocolo, ativo ou descrição
            </label>
            <input
              id="filtro-busca"
              type="text"
              placeholder="Ex.: CHM-20261208, PAT-001..."
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
              [value]="busca()"
              (input)="onBuscaInput($event)"
            />
          </div>

          <div>
            <label for="filtro-status" class="block text-xs font-medium text-slate-600">Status</label>
            <select
              id="filtro-status"
              class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
              [value]="statusFiltro()"
              (change)="onStatusChange($event)"
            >
              <option value="">Todos</option>
              <option value="ABERTO">Aberto</option>
              <option value="EM_ATENDIMENTO">Em Atendimento</option>
              <option value="AGUARDANDO_INFORMACAO">Aguardando Info</option>
              <option value="CONCLUIDO">Concluído</option>
              <option value="CANCELADO">Cancelado</option>
            </select>
          </div>

          <div>
            <label for="filtro-prio" class="block text-xs font-medium text-slate-600">
              Prioridade
            </label>
            <select
              id="filtro-prio"
              class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
              [value]="prioridadeFiltro()"
              (change)="onPrioridadeChange($event)"
            >
              <option value="">Todas</option>
              @for (opt of prioridadeOptions; track opt.value) {
                <option [value]="opt.value">{{ opt.label }}</option>
              }
            </select>
          </div>

          <div>
            <label for="filtro-tipo" class="block text-xs font-medium text-slate-600">Tipo</label>
            <select
              id="filtro-tipo"
              class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
              [value]="tipoFiltro()"
              (change)="onTipoChange($event)"
            >
              <option value="">Todos</option>
              <option value="MANUTENCAO">Manutenção</option>
              <option value="MOVIMENTACAO">Movimentação</option>
            </select>
          </div>

          <div>
            <label for="filtro-lab" class="block text-xs font-medium text-slate-600">
              Laboratório
            </label>
            <select
              id="filtro-lab"
              class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
              [value]="laboratorioFiltro() ?? ''"
              (change)="onLaboratorioChange($event)"
            >
              <option value="">Todos</option>
              @for (lab of laboratorios(); track lab.id) {
                <option [value]="lab.id">{{ lab.nomeIdentificacao }}</option>
              }
            </select>
          </div>
        </div>
      </section>

      <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        @if (loading()) {
          <div class="p-8 text-center text-sm text-slate-500">Carregando chamados...</div>
        } @else if (pageData().content.length === 0) {
          <div class="p-8 text-center text-sm text-slate-500">
            Nenhum chamado encontrado para os filtros selecionados.
          </div>
        } @else {
          <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <tr>
                  <th class="px-4 py-3">Protocolo</th>
                  <th class="px-4 py-3">Tipo / Categoria</th>
                  <th class="px-4 py-3">Prioridade</th>
                  <th class="px-4 py-3">Status</th>
                  <th class="px-4 py-3">Laboratório / Ativo</th>
                  <th class="px-4 py-3">Solicitante</th>
                  <th class="px-4 py-3">Abertura</th>
                  <th class="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200 bg-white">
                @for (item of pageData().content; track item.id) {
                  <tr class="hover:bg-slate-50/70">
                    <td class="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-ifce-800">
                      <a [routerLink]="['/chamados', item.id]" class="hover:underline">
                        {{ item.protocolo }}
                      </a>
                      @if (item.idOrdemServico) {
                        <span class="mt-0.5 block font-sans text-[11px] font-medium text-slate-500">
                          OS #{{ item.idOrdemServico }}
                        </span>
                      }
                    </td>
                    <td class="px-4 py-3">
                      <div class="flex flex-wrap gap-1">
                        <app-status-badge [status]="item.tipoChamado" />
                        <app-status-badge [status]="item.categoriaProblema" />
                      </div>
                    </td>
                    <td class="whitespace-nowrap px-4 py-3">
                      <app-status-badge [status]="item.prioridade" />
                    </td>
                    <td class="whitespace-nowrap px-4 py-3">
                      <app-status-badge [status]="item.statusChamado" />
                    </td>
                    <td class="px-4 py-3">
                      <p class="font-medium text-slate-900">
                        {{ item.labOrigemNome }}
                      </p>
                      <p class="text-xs text-slate-500">
                        @if (item.idEquipamento) {
                          {{ item.equipamentoCategoria }} ({{
                            item.equipamentoPatrimonio || item.equipamentoTagInterna
                          }})
                        } @else {
                          Infraestrutura Geral do Laboratório
                        }
                      </p>
                    </td>
                    <td class="px-4 py-3">
                      <p class="text-slate-900">{{ item.solicitanteNome }}</p>
                      @if (item.docentePresenteNome) {
                        <p class="text-xs text-slate-500">
                          Docente: {{ item.docentePresenteNome }}
                        </p>
                      }
                      @if (item.tecnicoAtribuidoNome) {
                        <p class="text-xs text-ifce-700">
                          Téc.: {{ item.tecnicoAtribuidoNome }}
                        </p>
                      }
                    </td>
                    <td class="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                      {{ item.dataAbertura | date: 'dd/MM/yyyy HH:mm' }}
                    </td>
                    <td class="whitespace-nowrap px-4 py-3 text-right">
                      <a
                        [routerLink]="['/chamados', item.id]"
                        class="inline-flex items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Detalhes
                      </a>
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

      <app-novo-chamado-modal
        [open]="modalAberto()"
        [isAluno]="isAluno()"
        [laboratorios]="laboratorios()"
        [docentes]="docentes()"
        [equipamentos]="equipamentosOpcoes()"
        [loadingEquipamentos]="loadingEquipamentos()"
        [saving]="savingModal()"
        [serverError]="modalError()"
        (close)="closeNovoChamadoModal()"
        (labSelected)="onModalLabSelected($event)"
        (submitForm)="onAbrirChamadoSubmit($event)"
      />
    </div>
  `,
})
export class ChamadosListPage implements OnInit {
  private readonly chamadosService = inject(ChamadosService);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);

  protected readonly perfil = this.authService.perfil;
  protected readonly isAluno = computed(() => this.perfil() === 'ALUNO');
  protected readonly prioridadeOptions = PRIORIDADE_OPTIONS;

  protected readonly loading = signal(false);
  protected readonly pageData = signal<PageResponse<ChamadoResumo>>({
    content: [],
    page: 0,
    size: 15,
    totalElements: 0,
    totalPages: 0,
  });

  protected readonly busca = signal('');
  protected readonly statusFiltro = signal<StatusChamado | ''>('');
  protected readonly prioridadeFiltro = signal<PrioridadeChamado | ''>('');
  protected readonly tipoFiltro = signal<TipoChamado | ''>('');
  protected readonly laboratorioFiltro = signal<number | null>(null);
  protected readonly currentPage = signal(0);

  protected readonly laboratorios = signal<LaboratorioChamadoOption[]>([]);
  protected readonly docentes = signal<DocenteChamadoOption[]>([]);
  protected readonly equipamentosOpcoes = signal<EquipamentoOpcaoChamado[]>([]);
  protected readonly loadingEquipamentos = signal(false);

  protected readonly modalAberto = signal(false);
  protected readonly savingModal = signal(false);
  protected readonly modalError = signal<string | null>(null);

  ngOnInit(): void {
    this.carregarDadosAuxiliares();
    this.carregarChamados();
  }

  protected carregarChamados(): void {
    this.loading.set(true);
    this.chamadosService
      .listar({
        busca: this.busca(),
        statusChamado: this.statusFiltro(),
        prioridade: this.prioridadeFiltro(),
        tipoChamado: this.tipoFiltro(),
        laboratorioId: this.laboratorioFiltro(),
        page: this.currentPage(),
        size: 15,
      })
      .subscribe({
        next: (res) => {
          this.pageData.set(res);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
        },
      });
  }

  private carregarDadosAuxiliares(): void {
    this.chamadosService.listarLaboratoriosAtivos().subscribe({
      next: (labs) => this.laboratorios.set(labs),
    });
    this.chamadosService.listarDocentesAtivos().subscribe({
      next: (docs) => this.docentes.set(docs),
    });
  }

  protected onBuscaInput(event: Event): void {
    this.busca.set((event.target as HTMLInputElement).value);
    this.currentPage.set(0);
    this.carregarChamados();
  }

  protected onStatusChange(event: Event): void {
    this.statusFiltro.set((event.target as HTMLSelectElement).value as StatusChamado | '');
    this.currentPage.set(0);
    this.carregarChamados();
  }

  protected onPrioridadeChange(event: Event): void {
    this.prioridadeFiltro.set(
      (event.target as HTMLSelectElement).value as PrioridadeChamado | '',
    );
    this.currentPage.set(0);
    this.carregarChamados();
  }

  protected onTipoChange(event: Event): void {
    this.tipoFiltro.set((event.target as HTMLSelectElement).value as TipoChamado | '');
    this.currentPage.set(0);
    this.carregarChamados();
  }

  protected onLaboratorioChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value;
    this.laboratorioFiltro.set(val ? Number(val) : null);
    this.currentPage.set(0);
    this.carregarChamados();
  }

  protected onPageChange(page: number): void {
    this.currentPage.set(page);
    this.carregarChamados();
  }

  protected openNovoChamadoModal(): void {
    this.modalError.set(null);
    this.equipamentosOpcoes.set([]);
    this.modalAberto.set(true);
  }

  protected closeNovoChamadoModal(): void {
    this.modalAberto.set(false);
    this.modalError.set(null);
  }

  protected onModalLabSelected(labId: number | null): void {
    if (!labId) {
      this.equipamentosOpcoes.set([]);
      return;
    }
    this.loadingEquipamentos.set(true);
    this.chamadosService.listarEquipamentosOpcoes(labId).subscribe({
      next: (opcoes) => {
        this.equipamentosOpcoes.set(opcoes);
        this.loadingEquipamentos.set(false);
      },
      error: () => {
        this.equipamentosOpcoes.set([]);
        this.loadingEquipamentos.set(false);
      },
    });
  }

  protected onAbrirChamadoSubmit(payload: AbrirChamadoPayload): void {
    this.savingModal.set(true);
    this.modalError.set(null);
    this.chamadosService.abrir(payload).subscribe({
      next: (chamado) => {
        this.savingModal.set(false);
        this.modalAberto.set(false);
        this.toastService.success(
          `Chamado ${chamado.protocolo} registrado com sucesso.`,
          'Chamado Aberto',
        );
        this.currentPage.set(0);
        this.carregarChamados();
      },
      error: (err: unknown) => {
        this.savingModal.set(false);
        this.modalError.set(extractProblemDetail(err).detail);
      },
    });
  }
}
