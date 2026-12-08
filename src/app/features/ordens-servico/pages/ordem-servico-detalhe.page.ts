import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { extractProblemDetail } from '../../../shared/models/api.models';
import { ToastService } from '../../../shared/services/toast.service';
import { BaixaPecaModalComponent } from '../components/baixa-peca-modal.component';
import {
  OrdemServicoDetalhe,
  PecaEstoque,
  RegistrarBaixaPecaPayload,
  formatarDuracaoSegundos,
} from '../ordem-servico.models';
import { OrdensServicoService } from '../ordens-servico.service';

@Component({
  selector: 'app-ordem-servico-detalhe-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, DatePipe, StatusBadgeComponent, BaixaPecaModalComponent],
  template: `
    <div class="space-y-6">
      <div>
        <a
          routerLink="/ordens-servico"
          class="inline-flex items-center text-sm font-medium text-ifce-700 hover:text-ifce-800"
        >
          ← Voltar para Ordens de Serviço
        </a>
      </div>

      @if (loading()) {
        <div class="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Carregando Ordem de Serviço...
        </div>
      } @else if (loadError()) {
        <div
          class="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm font-medium text-rose-800"
          role="alert"
        >
          {{ loadError() }}
        </div>
      } @else if (os(); as detail) {
        <section class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <h1 class="text-2xl font-bold text-slate-900">OS #{{ detail.id }}</h1>
                <a
                  [routerLink]="['/chamados', detail.idChamado]"
                  class="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-ifce-800 hover:bg-slate-200"
                >
                  {{ detail.protocoloChamado }}
                </a>
                <app-status-badge [status]="detail.statusReparo" />
                <app-status-badge [status]="detail.prioridadeChamado" />
                <app-status-badge [status]="detail.statusChamado" />
                @if (detail.equipamentoStatusOperacional) {
                  <app-status-badge [status]="detail.equipamentoStatusOperacional" />
                }
              </div>

              <p class="mt-2 text-sm text-slate-600">
                Técnico responsável: <strong>{{ detail.tecnicoNome }}</strong> • Iniciada em
                <strong>{{ detail.dataInicio | date: 'dd/MM/yyyy HH:mm' }}</strong>
                @if (detail.dataFim) {
                  • Finalizada em <strong>{{ detail.dataFim | date: 'dd/MM/yyyy HH:mm' }}</strong>
                }
              </p>
            </div>
          </div>

          <div class="mt-5 grid gap-4 sm:grid-cols-3">
            <div class="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Tempo Bruto Total
              </p>
              <p class="mt-1 text-xl font-bold text-slate-900">
                {{ formatDuration(detail.tempoBrutoSegundos) }}
              </p>
            </div>

            <div class="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p class="text-xs font-semibold uppercase tracking-wide text-amber-800">
                Tempo Pausado (Aguardando Peça)
              </p>
              <p class="mt-1 text-xl font-bold text-amber-950">
                {{ formatDuration(detail.tempoPausadoTotalSegundos) }}
              </p>
            </div>

            <div class="rounded-xl border border-ifce-200 bg-ifce-50 p-4">
              <p class="text-xs font-semibold uppercase tracking-wide text-ifce-800">
                Tempo Líquido de Reparo (MTTR)
              </p>
              <p class="mt-1 text-xl font-bold text-ifce-950">
                {{ formatDuration(detail.tempoLiquidoReparoSegundos) }}
              </p>
            </div>
          </div>

          <div class="mt-5 grid gap-4 border-t border-slate-200 pt-5 sm:grid-cols-2 text-sm">
            <div>
              <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Localização e Ativo
              </p>
              <p class="mt-1 font-medium text-slate-900">
                {{ detail.laboratorioNome }} ({{ detail.laboratorioBloco }} • Sala
                {{ detail.laboratorioSala }})
              </p>
              <p class="mt-1 text-slate-700">
                @if (detail.idEquipamento) {
                  {{ detail.equipamentoCategoria }} — {{ detail.equipamentoModelo || 'Equipamento' }}
                  (<span class="font-mono text-ifce-800">{{
                    detail.equipamentoPatrimonio || detail.equipamentoTagInterna
                  }}</span
                  >)
                } @else {
                  Infraestrutura Geral do Laboratório
                }
              </p>
            </div>

            <div>
              <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Relato Original do Chamado
              </p>
              <p class="mt-1 text-slate-700">{{ detail.descricaoChamado }}</p>
            </div>
          </div>
        </section>

        @if (actionError()) {
          <div
            class="rounded-2xl border border-rose-300 bg-rose-50 px-5 py-4 text-sm font-semibold text-rose-900"
            role="alert"
          >
            {{ actionError() }}
          </div>
        }

        <section class="grid gap-6 lg:grid-cols-2">
          <div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <h2 class="text-lg font-semibold text-slate-900">
              Diagnóstico Técnico e Encerramento (RF-15 / UC08)
            </h2>

            <textarea
              rows="5"
              placeholder="Descreva os testes realizados, defeito encontrado e solução aplicada..."
              class="block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none disabled:bg-slate-100"
              [disabled]="detail.statusReparo === 'FINALIZADO'"
              [value]="diagnosticoInput()"
              (input)="diagnosticoInput.set(readText($event))"
            ></textarea>

            @if (detail.statusReparo !== 'FINALIZADO') {
              <div class="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                  [disabled]="savingAction()"
                  (click)="onSalvarDiagnostico()"
                >
                  Salvar Diagnóstico (RF-15)
                </button>

                <button
                  type="button"
                  class="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                  [disabled]="savingAction() || detail.statusReparo === 'AGUARDANDO_PECA'"
                  (click)="onEncerrar()"
                >
                  Encerrar Ordem de Serviço
                </button>
              </div>
              @if (detail.statusReparo === 'AGUARDANDO_PECA') {
                <p class="text-xs font-medium text-amber-800">
                  Retome o reparo (EM_REPARO) antes de encerrar a Ordem de Serviço.
                </p>
              }
            }
          </div>

          <div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div class="flex items-center justify-between">
              <h2 class="text-lg font-semibold text-slate-900">
                Pausa de MTTR — Peça em Falta (UC08-E1)
              </h2>
              <app-status-badge [status]="detail.statusReparo" />
            </div>

            @if (detail.statusReparo === 'EM_REPARO') {
              <div class="space-y-3 rounded-xl border border-amber-200 bg-amber-50/50 p-4">
                <label for="os-motivo-pausa" class="block text-xs font-semibold text-amber-950">
                  Motivo da pausa (notifica Administração e pausa o relógio de MTTR)
                </label>
                <input
                  id="os-motivo-pausa"
                  type="text"
                  maxlength="255"
                  placeholder="Ex.: Aguardando fonte ATX 500W ou memória DDR4..."
                  class="block w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                  [value]="motivoPausa()"
                  (input)="motivoPausa.set(readInput($event))"
                />
                <button
                  type="button"
                  class="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
                  [disabled]="savingAction() || !motivoPausa().trim()"
                  (click)="onPausar()"
                >
                  Pausar (Aguardando Peça)
                </button>
              </div>
            } @else if (detail.statusReparo === 'AGUARDANDO_PECA') {
              <div class="space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-4">
                <p class="text-sm font-semibold text-amber-950">
                  Relógio de MTTR pausado desde
                  {{ detail.pausaIniciadaEm | date: 'dd/MM/yyyy HH:mm:ss' }}.
                </p>
                <button
                  type="button"
                  class="rounded-lg bg-ifce-700 px-4 py-2 text-sm font-semibold text-white hover:bg-ifce-800 disabled:opacity-60"
                  [disabled]="savingAction()"
                  (click)="onRetomar()"
                >
                  Retomar Reparo (EM_REPARO)
                </button>
              </div>
            }

            <div>
              <h3 class="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Histórico de Pausas ({{ detail.pausas.length }})
              </h3>
              @if (detail.pausas.length === 0) {
                <p class="mt-2 text-sm text-slate-500">Nenhuma pausa registrada nesta OS.</p>
              } @else {
                <div class="mt-2 overflow-x-auto rounded-xl border border-slate-200">
                  <table class="min-w-full divide-y divide-slate-200 text-left text-xs">
                    <thead class="bg-slate-50 font-semibold text-slate-600">
                      <tr>
                        <th class="px-3 py-2">Motivo</th>
                        <th class="px-3 py-2">Início</th>
                        <th class="px-3 py-2">Fim</th>
                        <th class="px-3 py-2">Duração</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-200 bg-white">
                      @for (pausa of detail.pausas; track pausa.id) {
                        <tr>
                          <td class="px-3 py-2 text-slate-800">{{ pausa.motivo }}</td>
                          <td class="whitespace-nowrap px-3 py-2 text-slate-600">
                            {{ pausa.inicioPausa | date: 'dd/MM HH:mm:ss' }}
                          </td>
                          <td class="whitespace-nowrap px-3 py-2 text-slate-600">
                            {{
                              pausa.fimPausa
                                ? (pausa.fimPausa | date: 'dd/MM HH:mm:ss')
                                : 'Em aberto'
                            }}
                          </td>
                          <td class="whitespace-nowrap px-3 py-2 font-semibold text-slate-900">
                            {{ formatDuration(pausa.duracaoSegundos) }}
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            </div>
          </div>
        </section>

        <section class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 class="text-lg font-semibold text-slate-900">
                Baixa de Peças de Reposição (RF-17)
              </h2>
              <p class="text-xs text-slate-500">
                Itens consumidos do catálogo têm saldo abatido atomicamente no estoque.
              </p>
            </div>

            @if (detail.statusReparo !== 'FINALIZADO') {
              <button
                type="button"
                class="rounded-lg bg-ifce-700 px-4 py-2 text-sm font-semibold text-white hover:bg-ifce-800"
                (click)="openBaixaModal()"
              >
                + Registrar Baixa de Peça
              </button>
            }
          </div>

          @if (detail.baixasPeca.length === 0) {
            <p class="text-sm text-slate-500">Nenhuma peça registrada nesta Ordem de Serviço.</p>
          } @else {
            <div class="overflow-x-auto rounded-xl border border-slate-200">
              <table class="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead class="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                  <tr>
                    <th class="px-4 py-2.5">Origem / SKU</th>
                    <th class="px-4 py-2.5">Peça Utilizada</th>
                    <th class="px-4 py-2.5">Quantidade</th>
                    <th class="px-4 py-2.5">Data / Hora</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-200 bg-white">
                  @for (baixa of detail.baixasPeca; track baixa.id) {
                    <tr>
                      <td class="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-ifce-800">
                        {{ baixa.codigoSku ? baixa.codigoSku : 'Avulsa' }}
                      </td>
                      <td class="px-4 py-2.5 text-slate-900">{{ baixa.descricaoPeca }}</td>
                      <td class="whitespace-nowrap px-4 py-2.5 font-semibold text-slate-900">
                        {{ baixa.quantidade }}
                      </td>
                      <td class="whitespace-nowrap px-4 py-2.5 text-xs text-slate-600">
                        {{ baixa.dataBaixa | date: 'dd/MM/yyyy HH:mm' }}
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>

        <app-baixa-peca-modal
          [open]="baixaModalOpen()"
          [pecas]="pecasAtivas()"
          [saving]="savingAction()"
          [serverError]="baixaModalError()"
          (close)="baixaModalOpen.set(false)"
          (submitForm)="onBaixaSubmit($event)"
        />
      }
    </div>
  `,
})
export class OrdemServicoDetalhePage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly service = inject(OrdensServicoService);
  private readonly toastService = inject(ToastService);

  protected readonly formatDuration = formatarDuracaoSegundos;

  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly actionError = signal<string | null>(null);
  protected readonly savingAction = signal(false);

  protected readonly os = signal<OrdemServicoDetalhe | null>(null);
  protected readonly pecasAtivas = signal<PecaEstoque[]>([]);
  protected readonly diagnosticoInput = signal('');
  protected readonly motivoPausa = signal('');

  protected readonly baixaModalOpen = signal(false);
  protected readonly baixaModalError = signal<string | null>(null);

  private osId = 0;

  ngOnInit(): void {
    this.osId = Number(this.route.snapshot.paramMap.get('id'));
    this.carregarDetalhe();
    this.carregarCatalogoPecas();
  }

  protected readText(event: Event): string {
    return (event.target as HTMLTextAreaElement).value;
  }

  protected readInput(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  private carregarDetalhe(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.service.buscarOrdemServico(this.osId).subscribe({
      next: (detalhe) => {
        this.os.set(detalhe);
        this.diagnosticoInput.set(detalhe.diagnosticoTecnico ?? '');
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.loadError.set(extractProblemDetail(err).detail);
      },
    });
  }

  private carregarCatalogoPecas(): void {
    this.service.listarPecasEstoque({ incluirInativas: false, page: 0, size: 200 }).subscribe({
      next: (res) => this.pecasAtivas.set(res.content),
    });
  }

  protected onSalvarDiagnostico(): void {
    this.savingAction.set(true);
    this.actionError.set(null);
    this.service.registrarDiagnostico(this.osId, this.diagnosticoInput()).subscribe({
      next: (detalhe) => {
        this.os.set(detalhe);
        this.diagnosticoInput.set(detalhe.diagnosticoTecnico ?? '');
        this.savingAction.set(false);
        this.toastService.success('Diagnóstico técnico salvo (RF-15).');
      },
      error: (err: unknown) => {
        this.savingAction.set(false);
        this.actionError.set(extractProblemDetail(err).detail);
      },
    });
  }

  protected onPausar(): void {
    const motivo = this.motivoPausa().trim();
    if (!motivo) return;
    this.savingAction.set(true);
    this.actionError.set(null);
    this.service.pausarOrdemServico(this.osId, motivo).subscribe({
      next: (detalhe) => {
        this.os.set(detalhe);
        this.motivoPausa.set('');
        this.savingAction.set(false);
        this.toastService.warning('OS pausada em AGUARDANDO_PECA (UC08-E1).');
      },
      error: (err: unknown) => {
        this.savingAction.set(false);
        this.actionError.set(extractProblemDetail(err).detail);
      },
    });
  }

  protected onRetomar(): void {
    this.savingAction.set(true);
    this.actionError.set(null);
    this.service.retomarOrdemServico(this.osId).subscribe({
      next: (detalhe) => {
        this.os.set(detalhe);
        this.savingAction.set(false);
        this.toastService.success('Reparo retomado; pausa descontada no MTTR.');
      },
      error: (err: unknown) => {
        this.savingAction.set(false);
        this.actionError.set(extractProblemDetail(err).detail);
      },
    });
  }

  protected openBaixaModal(): void {
    this.baixaModalError.set(null);
    this.baixaModalOpen.set(true);
  }

  protected onBaixaSubmit(payload: RegistrarBaixaPecaPayload): void {
    this.savingAction.set(true);
    this.baixaModalError.set(null);
    this.service.registrarBaixaPeca(this.osId, payload).subscribe({
      next: (detalhe) => {
        this.os.set(detalhe);
        this.savingAction.set(false);
        this.baixaModalOpen.set(false);
        this.toastService.success('Baixa de peça registrada (RF-17).');
        this.carregarCatalogoPecas();
      },
      error: (err: unknown) => {
        this.savingAction.set(false);
        this.baixaModalError.set(extractProblemDetail(err).detail);
      },
    });
  }

  protected onEncerrar(): void {
    this.savingAction.set(true);
    this.actionError.set(null);
    this.service.encerrarOrdemServico(this.osId, this.diagnosticoInput()).subscribe({
      next: (detalhe) => {
        this.os.set(detalhe);
        this.diagnosticoInput.set(detalhe.diagnosticoTecnico ?? '');
        this.savingAction.set(false);
        this.toastService.success(
          'OS encerrada! Chamado concluído e ativo retornado a OPERACIONAL.',
          'Ordem de Serviço Finalizada',
        );
      },
      error: (err: unknown) => {
        this.savingAction.set(false);
        this.actionError.set(extractProblemDetail(err).detail);
      },
    });
  }
}
