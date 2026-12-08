import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ConfirmModalComponent } from '../../../shared/components/confirm-modal.component';
import { PaginationComponent } from '../../../shared/components/pagination.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { HasRoleDirective } from '../../../shared/directives/has-role.directive';
import { PageResponse, extractProblemDetail } from '../../../shared/models/api.models';
import { ToastService } from '../../../shared/services/toast.service';
import {
  PecaFormModalComponent,
  PecaFormSubmitEvent,
} from '../components/peca-form-modal.component';
import {
  OrdemServicoResumo,
  PecaEstoque,
  StatusReparo,
  formatarDuracaoSegundos,
} from '../ordem-servico.models';
import { OrdensServicoService } from '../ordens-servico.service';

@Component({
  selector: 'app-ordens-servico-list-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    DatePipe,
    StatusBadgeComponent,
    PaginationComponent,
    ConfirmModalComponent,
    PecaFormModalComponent,
    HasRoleDirective,
  ],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 class="text-2xl font-bold tracking-tight text-slate-900">
            Ordens de Serviço e Catálogo de Peças
          </h1>
          <p class="mt-1 text-sm text-slate-600">
            Execute reparos com diagnóstico técnico (RF-15), controle de pausas MTTR (UC08-E1) e
            baixa de peças em estoque (RF-17).
          </p>
        </div>

        @if (activeTab() === 'PECAS') {
          <button
            type="button"
            class="inline-flex items-center justify-center rounded-lg bg-ifce-700 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-ifce-800"
            (click)="openCreatePecaModal()"
          >
            + Nova Peça
          </button>
        }
      </div>

      <div class="flex gap-2 border-b border-slate-200">
        <button
          type="button"
          class="border-b-2 px-4 py-2.5 text-sm font-semibold transition"
          [class]="
            activeTab() === 'OS'
              ? 'border-ifce-700 text-ifce-800'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          "
          (click)="switchTab('OS')"
        >
          Ordens de Serviço ({{ pageOs().totalElements }})
        </button>

        <button
          type="button"
          class="border-b-2 px-4 py-2.5 text-sm font-semibold transition"
          [class]="
            activeTab() === 'PECAS'
              ? 'border-ifce-700 text-ifce-800'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          "
          (click)="switchTab('PECAS')"
        >
          Peças em Estoque ({{ pagePecas().totalElements }})
        </button>
      </div>

      @if (activeTab() === 'OS') {
        <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div class="grid gap-3 sm:grid-cols-3">
            <div class="sm:col-span-2">
              <label for="os-busca" class="block text-xs font-medium text-slate-600">
                Buscar por protocolo, laboratório, técnico ou patrimônio
              </label>
              <input
                id="os-busca"
                type="text"
                placeholder="Ex.: CHM-20261208, Lab Redes..."
                class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                [value]="buscaOs()"
                (input)="onBuscaOsInput($event)"
              />
            </div>

            <div>
              <label for="os-status" class="block text-xs font-medium text-slate-600">
                Status do Reparo
              </label>
              <select
                id="os-status"
                class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                [value]="statusOsFiltro()"
                (change)="onStatusOsChange($event)"
              >
                <option value="">Todos</option>
                <option value="EM_REPARO">Em Reparo</option>
                <option value="AGUARDANDO_PECA">Aguardando Peça</option>
                <option value="FINALIZADO">Finalizado</option>
              </select>
            </div>
          </div>
        </section>

        <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          @if (loadingOs()) {
            <div class="p-8 text-center text-sm text-slate-500">
              Carregando ordens de serviço...
            </div>
          } @else if (pageOs().content.length === 0) {
            <div class="p-8 text-center text-sm text-slate-500">
              Nenhuma Ordem de Serviço encontrada. Abra uma OS a partir de um chamado triado.
            </div>
          } @else {
            <div class="overflow-x-auto">
              <table class="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th class="px-4 py-3">OS / Chamado</th>
                    <th class="px-4 py-3">Laboratório / Ativo</th>
                    <th class="px-4 py-3">Técnico</th>
                    <th class="px-4 py-3">Status Reparo</th>
                    <th class="px-4 py-3">MTTR (Bruto / Pausa / Líquido)</th>
                    <th class="px-4 py-3">Início</th>
                    <th class="px-4 py-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-200 bg-white">
                  @for (os of pageOs().content; track os.id) {
                    <tr class="hover:bg-slate-50/70">
                      <td class="whitespace-nowrap px-4 py-3">
                        <a
                          [routerLink]="['/ordens-servico', os.id]"
                          class="font-semibold text-ifce-800 hover:underline"
                        >
                          OS #{{ os.id }}
                        </a>
                        <div class="mt-0.5 flex items-center gap-1.5">
                          <a
                            [routerLink]="['/chamados', os.idChamado]"
                            class="font-mono text-xs text-slate-600 hover:underline"
                          >
                            {{ os.protocoloChamado }}
                          </a>
                          <app-status-badge [status]="os.prioridadeChamado" />
                        </div>
                      </td>
                      <td class="px-4 py-3">
                        <p class="font-medium text-slate-900">{{ os.laboratorioNome }}</p>
                        <p class="text-xs text-slate-500">
                          @if (os.idEquipamento) {
                            {{ os.equipamentoCategoria }} ({{
                              os.equipamentoPatrimonio || os.equipamentoTagInterna
                            }})
                          } @else {
                            Infraestrutura Geral
                          }
                        </p>
                      </td>
                      <td class="px-4 py-3 text-slate-800">{{ os.tecnicoNome }}</td>
                      <td class="whitespace-nowrap px-4 py-3">
                        <app-status-badge [status]="os.statusReparo" />
                      </td>
                      <td class="whitespace-nowrap px-4 py-3 text-xs">
                        <p class="font-semibold text-slate-900">
                          Líquido: {{ formatDuration(os.tempoLiquidoReparoSegundos) }}
                        </p>
                        <p class="text-slate-500">
                          Bruto {{ formatDuration(os.tempoBrutoSegundos) }} • Pausa
                          {{ formatDuration(os.tempoPausadoTotalSegundos) }}
                        </p>
                      </td>
                      <td class="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                        {{ os.dataInicio | date: 'dd/MM/yyyy HH:mm' }}
                      </td>
                      <td class="whitespace-nowrap px-4 py-3 text-right">
                        <a
                          [routerLink]="['/ordens-servico', os.id]"
                          class="inline-flex items-center rounded-lg border border-ifce-700 bg-ifce-50 px-3 py-1.5 text-xs font-semibold text-ifce-800 hover:bg-ifce-100"
                        >
                          Executar / Detalhes
                        </a>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            <app-pagination
              [page]="pageOs().page"
              [size]="pageOs().size"
              [totalElements]="pageOs().totalElements"
              [totalPages]="pageOs().totalPages"
              (pageChange)="onOsPageChange($event)"
            />
          }
        </section>
      } @else {
        <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div class="flex-1">
              <label for="peca-busca" class="block text-xs font-medium text-slate-600">
                Buscar por SKU, nome ou categoria
              </label>
              <input
                id="peca-busca"
                type="text"
                placeholder="Ex.: FUS-001, Fonte ATX..."
                class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                [value]="buscaPeca()"
                (input)="onBuscaPecaInput($event)"
              />
            </div>

            <label class="inline-flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                class="h-4 w-4 rounded border-slate-300 text-ifce-700"
                [checked]="incluirInativas()"
                (change)="onIncluirInativasChange($event)"
              />
              Mostrar inativas (RNF-04)
            </label>
          </div>
        </section>

        <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          @if (loadingPecas()) {
            <div class="p-8 text-center text-sm text-slate-500">Carregando peças...</div>
          } @else if (pagePecas().content.length === 0) {
            <div class="p-8 text-center text-sm text-slate-500">
              Nenhuma peça cadastrada no estoque.
            </div>
          } @else {
            <div class="overflow-x-auto">
              <table class="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th class="px-4 py-3">SKU</th>
                    <th class="px-4 py-3">Nome / Descrição</th>
                    <th class="px-4 py-3">Categoria</th>
                    <th class="px-4 py-3">Saldo / Mínimo</th>
                    <th class="px-4 py-3">Status</th>
                    <th class="px-4 py-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-200 bg-white">
                  @for (peca of pagePecas().content; track peca.id) {
                    <tr class="hover:bg-slate-50/70">
                      <td class="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-ifce-800">
                        {{ peca.codigoSku }}
                      </td>
                      <td class="px-4 py-3 font-medium text-slate-900">
                        {{ peca.nomeDescricao }}
                      </td>
                      <td class="px-4 py-3 text-slate-700">{{ peca.categoria }}</td>
                      <td class="whitespace-nowrap px-4 py-3">
                        <span
                          class="font-semibold"
                          [class]="peca.estoqueCritico ? 'text-rose-700' : 'text-slate-900'"
                        >
                          {{ peca.quantidadeDisponivel }}
                        </span>
                        <span class="text-xs text-slate-500"> / mín. {{ peca.estoqueMinimo }}</span>
                        @if (peca.ativo && peca.estoqueCritico) {
                          <span
                            class="ml-2 inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900"
                          >
                            Estoque Crítico
                          </span>
                        }
                      </td>
                      <td class="whitespace-nowrap px-4 py-3">
                        <app-status-badge [status]="peca.ativo ? 'ATIVO' : 'INATIVO'" />
                      </td>
                      <td class="whitespace-nowrap px-4 py-3 text-right space-x-2">
                        @if (peca.ativo) {
                          <button
                            type="button"
                            class="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                            (click)="onEntradaRapida(peca)"
                          >
                            +1 Entrada
                          </button>
                          <button
                            type="button"
                            class="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            (click)="openEditPecaModal(peca)"
                          >
                            Editar
                          </button>
                          <button
                            *appHasRole="['ADMINISTRADOR']"
                            type="button"
                            class="rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                            (click)="confirmInativarPeca(peca)"
                          >
                            Inativar
                          </button>
                        }
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            <app-pagination
              [page]="pagePecas().page"
              [size]="pagePecas().size"
              [totalElements]="pagePecas().totalElements"
              [totalPages]="pagePecas().totalPages"
              (pageChange)="onPecasPageChange($event)"
            />
          }
        </section>
      }

      <app-peca-form-modal
        [open]="pecaModalOpen()"
        [editingPeca]="editingPeca()"
        [saving]="savingPeca()"
        [serverError]="pecaModalError()"
        (close)="pecaModalOpen.set(false)"
        (submitForm)="onPecaFormSubmit($event)"
      />

      <app-confirm-modal
        [open]="!!pecaParaInativar()"
        title="Inativar Peça de Estoque (RNF-04)"
        [message]="
          pecaParaInativar()
            ? 'Deseja inativar a peça ' +
              pecaParaInativar()!.codigoSku +
              ' (' +
              pecaParaInativar()!.nomeDescricao +
              ')? O histórico em Ordens de Serviço será preservado.'
            : ''
        "
        confirmLabel="Confirmar Inativação"
        variant="danger"
        [loading]="inativandoPeca()"
        [errorMessage]="inativarError()"
        (cancel)="pecaParaInativar.set(null)"
        (confirm)="onConfirmInativarPeca()"
      />
    </div>
  `,
})
export class OrdensServicoListPage implements OnInit {
  private readonly service = inject(OrdensServicoService);
  private readonly toastService = inject(ToastService);

  protected readonly formatDuration = formatarDuracaoSegundos;

  protected readonly activeTab = signal<'OS' | 'PECAS'>('OS');

  protected readonly loadingOs = signal(false);
  protected readonly buscaOs = signal('');
  protected readonly statusOsFiltro = signal<StatusReparo | ''>('');
  protected readonly currentOsPage = signal(0);
  protected readonly pageOs = signal<PageResponse<OrdemServicoResumo>>({
    content: [],
    page: 0,
    size: 15,
    totalElements: 0,
    totalPages: 0,
  });

  protected readonly loadingPecas = signal(false);
  protected readonly buscaPeca = signal('');
  protected readonly incluirInativas = signal(false);
  protected readonly currentPecasPage = signal(0);
  protected readonly pagePecas = signal<PageResponse<PecaEstoque>>({
    content: [],
    page: 0,
    size: 15,
    totalElements: 0,
    totalPages: 0,
  });

  protected readonly pecaModalOpen = signal(false);
  protected readonly editingPeca = signal<PecaEstoque | null>(null);
  protected readonly savingPeca = signal(false);
  protected readonly pecaModalError = signal<string | null>(null);

  protected readonly pecaParaInativar = signal<PecaEstoque | null>(null);
  protected readonly inativandoPeca = signal(false);
  protected readonly inativarError = signal<string | null>(null);

  ngOnInit(): void {
    this.carregarOrdensServico();
    this.carregarPecasEstoque();
  }

  protected switchTab(tab: 'OS' | 'PECAS'): void {
    this.activeTab.set(tab);
  }

  protected carregarOrdensServico(): void {
    this.loadingOs.set(true);
    this.service
      .listarOrdensServico({
        busca: this.buscaOs(),
        statusReparo: this.statusOsFiltro(),
        page: this.currentOsPage(),
        size: 15,
      })
      .subscribe({
        next: (res) => {
          this.pageOs.set(res);
          this.loadingOs.set(false);
        },
        error: () => this.loadingOs.set(false),
      });
  }

  protected carregarPecasEstoque(): void {
    this.loadingPecas.set(true);
    this.service
      .listarPecasEstoque({
        busca: this.buscaPeca(),
        incluirInativas: this.incluirInativas(),
        page: this.currentPecasPage(),
        size: 15,
      })
      .subscribe({
        next: (res) => {
          this.pagePecas.set(res);
          this.loadingPecas.set(false);
        },
        error: () => this.loadingPecas.set(false),
      });
  }

  protected onBuscaOsInput(event: Event): void {
    this.buscaOs.set((event.target as HTMLInputElement).value);
    this.currentOsPage.set(0);
    this.carregarOrdensServico();
  }

  protected onStatusOsChange(event: Event): void {
    this.statusOsFiltro.set((event.target as HTMLSelectElement).value as StatusReparo | '');
    this.currentOsPage.set(0);
    this.carregarOrdensServico();
  }

  protected onOsPageChange(page: number): void {
    this.currentOsPage.set(page);
    this.carregarOrdensServico();
  }

  protected onBuscaPecaInput(event: Event): void {
    this.buscaPeca.set((event.target as HTMLInputElement).value);
    this.currentPecasPage.set(0);
    this.carregarPecasEstoque();
  }

  protected onIncluirInativasChange(event: Event): void {
    this.incluirInativas.set((event.target as HTMLInputElement).checked);
    this.currentPecasPage.set(0);
    this.carregarPecasEstoque();
  }

  protected onPecasPageChange(page: number): void {
    this.currentPecasPage.set(page);
    this.carregarPecasEstoque();
  }

  protected openCreatePecaModal(): void {
    this.editingPeca.set(null);
    this.pecaModalError.set(null);
    this.pecaModalOpen.set(true);
  }

  protected openEditPecaModal(peca: PecaEstoque): void {
    this.editingPeca.set(peca);
    this.pecaModalError.set(null);
    this.pecaModalOpen.set(true);
  }

  protected onPecaFormSubmit(event: PecaFormSubmitEvent): void {
    this.savingPeca.set(true);
    this.pecaModalError.set(null);

    if (event.mode === 'create' && event.createPayload) {
      this.service.criarPecaEstoque(event.createPayload).subscribe({
        next: (peca) => {
          this.savingPeca.set(false);
          this.pecaModalOpen.set(false);
          this.toastService.success(`Peça ${peca.codigoSku} cadastrada.`);
          this.carregarPecasEstoque();
        },
        error: (err: unknown) => {
          this.savingPeca.set(false);
          this.pecaModalError.set(extractProblemDetail(err).detail);
        },
      });
      return;
    }

    const editing = this.editingPeca();
    if (event.mode === 'edit' && editing && event.editPayload) {
      this.service.atualizarPecaEstoque(editing.id, event.editPayload).subscribe({
        next: (peca) => {
          this.savingPeca.set(false);
          this.pecaModalOpen.set(false);
          this.toastService.success(`Peça ${peca.codigoSku} atualizada.`);
          this.carregarPecasEstoque();
        },
        error: (err: unknown) => {
          this.savingPeca.set(false);
          this.pecaModalError.set(extractProblemDetail(err).detail);
        },
      });
    }
  }

  protected onEntradaRapida(peca: PecaEstoque): void {
    this.service.entradaEstoque(peca.id, 1).subscribe({
      next: (atualizada) => {
        this.toastService.success(
          `Saldo de ${atualizada.codigoSku} atualizado para ${atualizada.quantidadeDisponivel}.`,
        );
        this.carregarPecasEstoque();
      },
      error: (err: unknown) => this.toastService.error(extractProblemDetail(err).detail),
    });
  }

  protected confirmInativarPeca(peca: PecaEstoque): void {
    this.inativarError.set(null);
    this.pecaParaInativar.set(peca);
  }

  protected onConfirmInativarPeca(): void {
    const peca = this.pecaParaInativar();
    if (!peca) return;
    this.inativandoPeca.set(true);
    this.inativarError.set(null);
    this.service.inativarPecaEstoque(peca.id).subscribe({
      next: () => {
        this.inativandoPeca.set(false);
        this.pecaParaInativar.set(null);
        this.toastService.success('Peça inativada logicamente (RNF-04).');
        this.carregarPecasEstoque();
      },
      error: (err: unknown) => {
        this.inativandoPeca.set(false);
        this.inativarError.set(extractProblemDetail(err).detail);
      },
    });
  }
}
