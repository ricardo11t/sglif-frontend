import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { PaginationComponent } from '../../../shared/components/pagination.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { PageResponse, extractProblemDetail } from '../../../shared/models/api.models';
import { AcaoAuditoria, LogAuditoria } from '../auditoria.models';
import { AuditoriaService } from '../auditoria.service';

@Component({
  selector: 'app-auditoria-list-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StatusBadgeComponent, PaginationComponent],
  template: `
    <div class="space-y-6">
      <div>
        <h1 class="text-2xl font-bold tracking-tight text-slate-900">Trilha de Auditoria</h1>
        <p class="mt-1 text-sm text-slate-600">
          Registro imutável (append-only) com timestamps em milissegundos, usuário autenticado e IP
          de origem (RF-11 / RF-22 / RNF-04).
        </p>
      </div>

      <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label for="aud-entidade" class="block text-xs font-semibold uppercase text-slate-500">
              Entidade
            </label>
            <input
              id="aud-entidade"
              type="text"
              [value]="entidade()"
              (input)="entidade.set(asInputValue($event))"
              (keyup.enter)="applyFilters()"
              placeholder="USUARIO, LABORATORIO..."
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
            />
          </div>

          <div>
            <label for="aud-acao" class="block text-xs font-semibold uppercase text-slate-500">
              Ação
            </label>
            <select
              id="aud-acao"
              [value]="acao()"
              (change)="onAcaoChange($event)"
              class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
            >
              <option value="">Todas</option>
              <option value="LOGIN">Login</option>
              <option value="LOGOUT">Logout</option>
              <option value="INSERT">Criação (INSERT)</option>
              <option value="UPDATE">Atualização (UPDATE)</option>
              <option value="SOFT_DELETE">Inativação/Revogação</option>
              <option value="IMPORT_BATCH">Importação em Lote</option>
            </select>
          </div>

          <div>
            <label for="aud-usuario" class="block text-xs font-semibold uppercase text-slate-500">
              ID Usuário
            </label>
            <input
              id="aud-usuario"
              type="number"
              [value]="idUsuario()"
              (input)="idUsuario.set(asInputValue($event))"
              (keyup.enter)="applyFilters()"
              placeholder="Ex.: 1"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
            />
          </div>

          <div>
            <label for="aud-inicio" class="block text-xs font-semibold uppercase text-slate-500">
              Início
            </label>
            <input
              id="aud-inicio"
              type="datetime-local"
              [value]="inicio()"
              (input)="inicio.set(asInputValue($event))"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
            />
          </div>

          <div>
            <label for="aud-fim" class="block text-xs font-semibold uppercase text-slate-500">
              Fim
            </label>
            <input
              id="aud-fim"
              type="datetime-local"
              [value]="fim()"
              (input)="fim.set(asInputValue($event))"
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
            />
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
            Consultar Logs
          </button>
        </div>
      </section>

      <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        @if (loading()) {
          <div class="p-8 text-center text-sm text-slate-500">Carregando registros...</div>
        } @else if (loadError()) {
          <div class="p-6 text-center text-sm text-rose-700" role="alert">
            {{ loadError() }}
          </div>
        } @else if (logs().length === 0) {
          <div class="p-10 text-center text-sm text-slate-600">
            Nenhum evento de auditoria encontrado para os filtros informados.
          </div>
        } @else {
          <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <tr>
                  <th class="px-4 py-3">Timestamp (ms)</th>
                  <th class="px-4 py-3">Usuário</th>
                  <th class="px-4 py-3">Ação</th>
                  <th class="px-4 py-3">Entidade / Registro</th>
                  <th class="px-4 py-3">IP Origem</th>
                  <th class="px-4 py-3">Detalhes</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                @for (log of logs(); track log.id) {
                  <tr class="align-top hover:bg-slate-50/70">
                    <td class="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-700">
                      {{ formatTimestamp(log.timestampExato) }}
                    </td>
                    <td class="px-4 py-3">
                      <p class="font-medium text-slate-900">
                        {{ log.nomeUsuario || 'Sistema' }}
                      </p>
                      <p class="text-xs text-slate-500">
                        #{{ log.idUsuario }} {{ log.emailUsuario ? '• ' + log.emailUsuario : '' }}
                      </p>
                    </td>
                    <td class="whitespace-nowrap px-4 py-3">
                      <app-status-badge [status]="log.acaoRealizada" />
                    </td>
                    <td class="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-800">
                      {{ log.entidadeAfetada }}
                      @if (log.idRegistroAfetado !== null) {
                        <span class="text-slate-500">#{{ log.idRegistroAfetado }}</span>
                      }
                    </td>
                    <td class="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-600">
                      {{ log.ipOrigem }}
                    </td>
                    <td class="max-w-xs px-4 py-3 text-xs text-slate-600">
                      @if (log.detalhes) {
                        <pre
                          class="max-h-24 overflow-auto whitespace-pre-wrap break-all rounded-md bg-slate-50 p-2 font-mono text-[11px] text-slate-700"
                          >{{ formatDetails(log.detalhes) }}</pre
                        >
                      } @else {
                        <span>—</span>
                      }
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
  `,
})
export class AuditoriaListPage implements OnInit {
  private readonly auditoriaService = inject(AuditoriaService);

  protected readonly entidade = signal('');
  protected readonly acao = signal<AcaoAuditoria | ''>('');
  protected readonly idUsuario = signal('');
  protected readonly inicio = signal('');
  protected readonly fim = signal('');
  protected readonly page = signal(0);
  protected readonly pageSize = 20;

  protected readonly loading = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly pageData = signal<PageResponse<LogAuditoria>>({
    content: [],
    page: 0,
    size: 20,
    totalElements: 0,
    totalPages: 0,
  });
  protected readonly logs = computed(() => this.pageData().content);

  private readonly dateFormatter = new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'medium',
  });

  ngOnInit(): void {
    this.loadLogs();
  }

  protected loadLogs(): void {
    this.loading.set(true);
    this.loadError.set(null);

    this.auditoriaService
      .listar({
        entidade: this.entidade(),
        acao: this.acao(),
        idUsuario: this.idUsuario(),
        inicio: this.inicio(),
        fim: this.fim(),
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
          this.loadError.set(problem.detail || 'Erro ao carregar trilha de auditoria.');
          this.loading.set(false);
        },
      });
  }

  protected asInputValue(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected onAcaoChange(event: Event): void {
    this.acao.set((event.target as HTMLSelectElement).value as AcaoAuditoria | '');
    this.page.set(0);
    this.loadLogs();
  }

  protected applyFilters(): void {
    this.page.set(0);
    this.loadLogs();
  }

  protected clearFilters(): void {
    this.entidade.set('');
    this.acao.set('');
    this.idUsuario.set('');
    this.inicio.set('');
    this.fim.set('');
    this.page.set(0);
    this.loadLogs();
  }

  protected onPageChange(nextPage: number): void {
    this.page.set(nextPage);
    this.loadLogs();
  }

  protected formatTimestamp(isoString: string): string {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) {
      return isoString;
    }
    const ms = String(date.getMilliseconds()).padStart(3, '0');
    return `${this.dateFormatter.format(date)}.${ms}`;
  }

  protected formatDetails(detalhes: Record<string, unknown>): string {
    return JSON.stringify(detalhes);
  }
}
