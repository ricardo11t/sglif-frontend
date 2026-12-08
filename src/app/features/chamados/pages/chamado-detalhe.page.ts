import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { extractProblemDetail } from '../../../shared/models/api.models';
import { ToastService } from '../../../shared/services/toast.service';
import { ChamadoDetalhe, TecnicoChamadoOption, TriarChamadoPayload } from '../chamado.models';
import { ChamadosService } from '../chamados.service';
import { TriagemModalComponent } from '../components/triagem-modal.component';

@Component({
  selector: 'app-chamado-detalhe-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, DatePipe, StatusBadgeComponent, TriagemModalComponent],
  template: `
    <div class="space-y-6">
      <div>
        <a
          routerLink="/chamados"
          class="inline-flex items-center text-sm font-medium text-ifce-700 hover:text-ifce-800"
        >
          ← Voltar para Chamados
        </a>
      </div>

      @if (loading()) {
        <div class="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Carregando detalhes do chamado...
        </div>
      } @else if (errorMessage()) {
        <div
          class="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm font-medium text-rose-800"
          role="alert"
        >
          {{ errorMessage() }}
        </div>
      } @else if (chamado(); as ch) {
        <section class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <h1 class="font-mono text-2xl font-bold text-slate-900">{{ ch.protocolo }}</h1>
                <app-status-badge [status]="ch.tipoChamado" />
                <app-status-badge [status]="ch.categoriaProblema" />
                <app-status-badge [status]="ch.prioridade" />
                <app-status-badge [status]="ch.statusChamado" />
              </div>
              <p class="mt-2 text-sm text-slate-600">
                Aberto em <strong>{{ ch.dataAbertura | date: 'dd/MM/yyyy HH:mm' }}</strong> por
                <strong>{{ ch.solicitanteNome }}</strong> ({{ ch.solicitantePerfil }})
              </p>
            </div>

            <div class="flex flex-wrap gap-2">
              @if (canTriar()) {
                <button
                  type="button"
                  class="rounded-lg bg-ifce-700 px-4 py-2 text-sm font-semibold text-white hover:bg-ifce-800"
                  (click)="openTriagemModal()"
                >
                  {{ ch.statusChamado === 'ABERTO' ? 'Triar Chamado (UC07)' : 'Atualizar Triagem' }}
                </button>
              }

              @if (isEquipeTecnica() && ch.idOrdemServico) {
                <a
                  [routerLink]="['/ordens-servico', ch.idOrdemServico]"
                  class="rounded-lg border border-ifce-700 bg-ifce-50 px-4 py-2 text-sm font-semibold text-ifce-800 hover:bg-ifce-100"
                >
                  Abrir OS #{{ ch.idOrdemServico }}
                </a>
              } @else if (canAbrirOrdemServico()) {
                <button
                  type="button"
                  class="rounded-lg border border-ifce-700 bg-ifce-50 px-4 py-2 text-sm font-semibold text-ifce-800 hover:bg-ifce-100 disabled:opacity-60"
                  [disabled]="actionLoading()"
                  (click)="onAbrirOrdemServico()"
                >
                  Abrir Ordem de Serviço (UC08)
                </button>
              }

              @if (canCancelar()) {
                <button
                  type="button"
                  class="rounded-lg border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-800 hover:bg-rose-100"
                  (click)="cancelBoxOpen.set(!cancelBoxOpen())"
                >
                  Cancelar Chamado
                </button>
              }
            </div>
          </div>

          <div class="mt-6 grid gap-4 border-t border-slate-200 pt-5 sm:grid-cols-2 lg:grid-cols-3 text-sm">
            <div>
              <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Laboratório</p>
              <p class="mt-1 font-medium text-slate-900">{{ ch.labOrigemNome }}</p>
              <p class="text-xs text-slate-500">
                {{ ch.labOrigemBloco }} • Sala {{ ch.labOrigemSala }}
              </p>
            </div>

            <div>
              <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Equipamento / Escopo
              </p>
              @if (ch.idEquipamento) {
                <p class="mt-1 font-medium text-slate-900">
                  {{ ch.equipamentoCategoria }} — {{ ch.equipamentoModelo || 'Equipamento' }}
                </p>
                <p class="font-mono text-xs text-ifce-800">
                  {{ ch.equipamentoPatrimonio || ch.equipamentoTagInterna }}
                </p>
              } @else {
                <p class="mt-1 font-medium text-slate-900">Infraestrutura Geral do Laboratório</p>
              }
            </div>

            <div>
              <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Responsáveis (RF-24 / UC07)
              </p>
              <p class="mt-1 text-slate-800">
                <strong>Docente presente:</strong>
                {{ ch.docentePresenteNome || 'Não informado' }}
              </p>
              <p class="text-slate-800">
                <strong>Técnico atribuído:</strong>
                {{ ch.tecnicoAtribuidoNome || 'Aguardando triagem' }}
              </p>
            </div>
          </div>

          <div class="mt-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-800">
            <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Descrição / Justificativa
            </p>
            <p class="mt-1 whitespace-pre-wrap">{{ ch.descricaoJustificativa }}</p>
          </div>

          @if (ch.motivoCancelamento) {
            <div class="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
              <p class="text-xs font-semibold uppercase tracking-wide text-rose-700">
                Motivo do Cancelamento
              </p>
              <p class="mt-1">{{ ch.motivoCancelamento }}</p>
            </div>
          }

          @if (cancelBoxOpen() && canCancelar()) {
            <div class="mt-5 rounded-xl border border-rose-200 bg-rose-50/70 p-4 space-y-3">
              <p class="text-sm font-semibold text-rose-900">Confirmar Cancelamento de Chamado</p>
              <textarea
                rows="2"
                placeholder="Informe o motivo obrigatório do cancelamento..."
                class="block w-full rounded-lg border border-rose-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-rose-600 focus:outline-none"
                [value]="motivoCancelamento()"
                (input)="motivoCancelamento.set(readText($event))"
              ></textarea>
              <div class="flex justify-end gap-2">
                <button
                  type="button"
                  class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
                  (click)="cancelBoxOpen.set(false)"
                >
                  Voltar
                </button>
                <button
                  type="button"
                  class="rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-60"
                  [disabled]="actionLoading() || !motivoCancelamento().trim()"
                  (click)="onCancelarChamado()"
                >
                  Confirmar Cancelamento
                </button>
              </div>
            </div>
          }
        </section>

        @if (canResponderInfo()) {
          <section class="rounded-2xl border border-amber-300 bg-amber-50 p-5 shadow-xs space-y-3">
            <div>
              <h2 class="text-base font-semibold text-amber-950">
                Solicitação de Informação Pendente (UC07-E1)
              </h2>
              <p class="text-xs text-amber-900">
                A equipe técnica solicitou informações adicionais para dar andamento ao atendimento.
              </p>
            </div>
            <textarea
              rows="3"
              placeholder="Digite sua resposta ao técnico..."
              class="block w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
              [value]="mensagemResposta()"
              (input)="mensagemResposta.set(readText($event))"
            ></textarea>
            <div class="flex justify-end">
              <button
                type="button"
                class="rounded-lg bg-ifce-700 px-4 py-2 text-sm font-semibold text-white hover:bg-ifce-800 disabled:opacity-60"
                [disabled]="actionLoading() || !mensagemResposta().trim()"
                (click)="onResponderInformacao()"
              >
                Enviar Resposta e Retomar Chamado
              </button>
            </div>
          </section>
        }

        <section class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
          <div class="flex items-center justify-between">
            <h2 class="text-lg font-semibold text-slate-900">
              Timeline de Atendimento (UC07-E1)
            </h2>
            <span class="text-xs text-slate-500">{{ ch.interacoes.length }} registro(s)</span>
          </div>

          @if (ch.interacoes.length === 0) {
            <p class="text-sm text-slate-500">Nenhuma interação registrada neste chamado.</p>
          } @else {
            <div class="space-y-3">
              @for (interacao of ch.interacoes; track interacao.id) {
                <article
                  class="rounded-xl border p-4 text-sm"
                  [class]="
                    interacao.tipoInteracao === 'COMENTARIO_INTERNO'
                      ? 'border-dashed border-slate-300 bg-slate-50'
                      : interacao.tipoInteracao === 'SOLICITACAO_INFO'
                        ? 'border-amber-200 bg-amber-50/60'
                        : 'border-sky-200 bg-sky-50/60'
                  "
                >
                  <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div class="flex items-center gap-2">
                      <span class="font-semibold text-slate-900">{{ interacao.autorNome }}</span>
                      <app-status-badge [status]="interacao.autorPerfil" />
                      <span class="rounded bg-white px-2 py-0.5 font-medium text-slate-700 ring-1 ring-slate-200">
                        @switch (interacao.tipoInteracao) {
                          @case ('SOLICITACAO_INFO') {
                            Solicitação de Info
                          }
                          @case ('RESPOSTA_SOLICITANTE') {
                            Resposta do Solicitante
                          }
                          @default {
                            Comentário Interno
                          }
                        }
                      </span>
                    </div>
                    <span class="text-slate-500">
                      {{ interacao.dataHora | date: 'dd/MM/yyyy HH:mm' }}
                    </span>
                  </div>
                  <p class="mt-2 whitespace-pre-wrap text-slate-800">{{ interacao.mensagem }}</p>
                </article>
              }
            </div>
          }

          @if (isEquipeTecnica() && ch.statusChamado !== 'CONCLUIDO' && ch.statusChamado !== 'CANCELADO') {
            <div class="grid gap-4 border-t border-slate-200 pt-5 lg:grid-cols-2">
              @if (ch.statusChamado === 'ABERTO' || ch.statusChamado === 'EM_ATENDIMENTO') {
                <div class="space-y-2 rounded-xl border border-amber-200 bg-amber-50/40 p-4">
                  <p class="text-xs font-semibold uppercase tracking-wide text-amber-900">
                    Solicitar Informação ao Solicitante (UC07-E1)
                  </p>
                  <textarea
                    rows="2"
                    placeholder="Pergunta que pausará o chamado em AGUARDANDO_INFORMACAO..."
                    class="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    [value]="mensagemSolicitacao()"
                    (input)="mensagemSolicitacao.set(readText($event))"
                  ></textarea>
                  <button
                    type="button"
                    class="rounded-lg border border-amber-400 bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-200 disabled:opacity-60"
                    [disabled]="actionLoading() || !mensagemSolicitacao().trim()"
                    (click)="onSolicitarInformacao()"
                  >
                    Solicitar Informação
                  </button>
                </div>
              }

              <div class="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <p class="text-xs font-semibold uppercase tracking-wide text-slate-700">
                  Adicionar Comentário Interno (visível apenas à equipe técnica)
                </p>
                <textarea
                  rows="2"
                  placeholder="Observação técnica interna..."
                  class="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  [value]="mensagemInterna()"
                  (input)="mensagemInterna.set(readText($event))"
                ></textarea>
                <button
                  type="button"
                  class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-60"
                  [disabled]="actionLoading() || !mensagemInterna().trim()"
                  (click)="onAdicionarComentarioInterno()"
                >
                  Registrar Nota Interna
                </button>
              </div>
            </div>
          }
        </section>

        <app-triagem-modal
          [open]="triagemModalOpen()"
          [chamado]="ch"
          [tecnicos]="tecnicos()"
          [saving]="actionLoading()"
          [serverError]="triagemError()"
          (close)="triagemModalOpen.set(false)"
          (submitForm)="onTriarSubmit($event)"
        />
      }
    </div>
  `,
})
export class ChamadoDetalhePage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly chamadosService = inject(ChamadosService);
  private readonly toastService = inject(ToastService);

  protected readonly loading = signal(true);
  protected readonly actionLoading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly chamado = signal<ChamadoDetalhe | null>(null);
  protected readonly tecnicos = signal<TecnicoChamadoOption[]>([]);

  protected readonly triagemModalOpen = signal(false);
  protected readonly triagemError = signal<string | null>(null);
  protected readonly cancelBoxOpen = signal(false);
  protected readonly motivoCancelamento = signal('');
  protected readonly mensagemSolicitacao = signal('');
  protected readonly mensagemResposta = signal('');
  protected readonly mensagemInterna = signal('');

  protected readonly isEquipeTecnica = computed(() => {
    const p = this.authService.perfil();
    return p === 'ADMINISTRADOR' || p === 'TECNICO';
  });

  protected readonly canTriar = computed(() => {
    const ch = this.chamado();
    if (!ch || !this.isEquipeTecnica()) {
      return false;
    }
    return (
      ch.tipoChamado !== 'MOVIMENTACAO' &&
      (ch.statusChamado === 'ABERTO' || ch.statusChamado === 'EM_ATENDIMENTO')
    );
  });

  protected readonly canAbrirOrdemServico = computed(() => {
    const ch = this.chamado();
    return (
      !!ch &&
      this.isEquipeTecnica() &&
      ch.tipoChamado === 'MANUTENCAO' &&
      ch.statusChamado === 'EM_ATENDIMENTO' &&
      !ch.idOrdemServico
    );
  });

  protected readonly canResponderInfo = computed(() => {
    const ch = this.chamado();
    const user = this.authService.currentUser();
    if (!ch || !user || ch.statusChamado !== 'AGUARDANDO_INFORMACAO') {
      return false;
    }
    return user.id === ch.idSolicitante || user.perfilAcesso === 'ADMINISTRADOR';
  });

  protected readonly canCancelar = computed(() => {
    const ch = this.chamado();
    const user = this.authService.currentUser();
    if (!ch || !user || ch.tipoChamado === 'MOVIMENTACAO') {
      return false;
    }
    if (ch.statusChamado === 'CONCLUIDO' || ch.statusChamado === 'CANCELADO' || ch.idOrdemServico) {
      return false;
    }
    return this.isEquipeTecnica() || (user.id === ch.idSolicitante && ch.statusChamado === 'ABERTO');
  });

  private chamadoId = 0;

  ngOnInit(): void {
    this.chamadoId = Number(this.route.snapshot.paramMap.get('id'));
    if (this.isEquipeTecnica()) {
      this.chamadosService.listarTecnicosAtivos().subscribe({
        next: (list) => this.tecnicos.set(list),
      });
    }
    this.carregarDetalhe();
  }

  private carregarDetalhe(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.chamadosService.buscarPorId(this.chamadoId).subscribe({
      next: (detalhe) => {
        this.chamado.set(detalhe);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.errorMessage.set(extractProblemDetail(err).detail);
      },
    });
  }

  protected openTriagemModal(): void {
    this.triagemError.set(null);
    this.triagemModalOpen.set(true);
  }

  protected readText(event: Event): string {
    return (event.target as HTMLTextAreaElement).value;
  }

  protected onTriarSubmit(payload: TriarChamadoPayload): void {
    this.actionLoading.set(true);
    this.triagemError.set(null);
    this.chamadosService.triar(this.chamadoId, payload).subscribe({
      next: (detalhe) => {
        this.chamado.set(detalhe);
        this.actionLoading.set(false);
        this.triagemModalOpen.set(false);
        this.toastService.success('Triagem registrada com sucesso.', 'Triagem (UC07)');
      },
      error: (err: unknown) => {
        this.actionLoading.set(false);
        this.triagemError.set(extractProblemDetail(err).detail);
      },
    });
  }

  protected onAbrirOrdemServico(): void {
    this.actionLoading.set(true);
    this.chamadosService.abrirOrdemServico(this.chamadoId).subscribe({
      next: (os) => {
        this.actionLoading.set(false);
        this.toastService.success(`Ordem de Serviço #${os.id} aberta.`, 'Ordem de Serviço');
        void this.router.navigate(['/ordens-servico', os.id]);
      },
      error: (err: unknown) => {
        this.actionLoading.set(false);
        this.toastService.error(extractProblemDetail(err).detail, 'Não foi possível abrir OS');
      },
    });
  }

  protected onSolicitarInformacao(): void {
    const msg = this.mensagemSolicitacao().trim();
    if (!msg) return;
    this.actionLoading.set(true);
    this.chamadosService.solicitarInformacao(this.chamadoId, msg).subscribe({
      next: (detalhe) => {
        this.chamado.set(detalhe);
        this.mensagemSolicitacao.set('');
        this.actionLoading.set(false);
        this.toastService.info('Chamado colocado em AGUARDANDO_INFORMACAO.', 'UC07-E1');
      },
      error: (err: unknown) => {
        this.actionLoading.set(false);
        this.toastService.error(extractProblemDetail(err).detail);
      },
    });
  }

  protected onResponderInformacao(): void {
    const msg = this.mensagemResposta().trim();
    if (!msg) return;
    this.actionLoading.set(true);
    this.chamadosService.responderInformacao(this.chamadoId, msg).subscribe({
      next: (detalhe) => {
        this.chamado.set(detalhe);
        this.mensagemResposta.set('');
        this.actionLoading.set(false);
        this.toastService.success('Resposta enviada e chamado retomado.', 'UC07-E1');
      },
      error: (err: unknown) => {
        this.actionLoading.set(false);
        this.toastService.error(extractProblemDetail(err).detail);
      },
    });
  }

  protected onAdicionarComentarioInterno(): void {
    const msg = this.mensagemInterna().trim();
    if (!msg) return;
    this.actionLoading.set(true);
    this.chamadosService.adicionarComentarioInterno(this.chamadoId, msg).subscribe({
      next: (detalhe) => {
        this.chamado.set(detalhe);
        this.mensagemInterna.set('');
        this.actionLoading.set(false);
        this.toastService.success('Comentário interno registrado.');
      },
      error: (err: unknown) => {
        this.actionLoading.set(false);
        this.toastService.error(extractProblemDetail(err).detail);
      },
    });
  }

  protected onCancelarChamado(): void {
    const motivo = this.motivoCancelamento().trim();
    if (!motivo) return;
    this.actionLoading.set(true);
    this.chamadosService.cancelar(this.chamadoId, motivo).subscribe({
      next: (detalhe) => {
        this.chamado.set(detalhe);
        this.cancelBoxOpen.set(false);
        this.motivoCancelamento.set('');
        this.actionLoading.set(false);
        this.toastService.success('Chamado cancelado.', 'Cancelamento');
      },
      error: (err: unknown) => {
        this.actionLoading.set(false);
        this.toastService.error(extractProblemDetail(err).detail);
      },
    });
  }
}
