import {
  ChangeDetectionStrategy,
  Component,
  effect,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import {
  AtualizarPecaEstoquePayload,
  CriarPecaEstoquePayload,
  PecaEstoque,
} from '../ordem-servico.models';

export interface PecaFormSubmitEvent {
  mode: 'create' | 'edit';
  createPayload?: CriarPecaEstoquePayload;
  editPayload?: AtualizarPecaEstoquePayload;
}

@Component({
  selector: 'app-peca-form-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px] animate-fade-in"
        role="dialog"
        aria-modal="true"
        aria-labelledby="peca-modal-title"
      >
        <div
          class="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl animate-slide-up"
        >
          <div class="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <h2 id="peca-modal-title" class="text-lg font-semibold text-slate-900">
              {{ editingPeca() ? 'Editar Peça de Estoque' : 'Nova Peça de Estoque (RF-17)' }}
            </h2>
            <button
              type="button"
              class="rounded-md px-2 py-1 text-sm text-slate-500 hover:bg-slate-100 hover:text-slate-700"
              [disabled]="saving()"
              (click)="close.emit()"
              aria-label="Fechar janela"
            >
              ✕
            </button>
          </div>

          <form class="space-y-4 p-6" (submit)="onSubmit($event)" novalidate>
            @if (serverError()) {
              <div
                class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
                role="alert"
              >
                {{ serverError() }}
              </div>
            }

            <div>
              <label for="peca-sku" class="block text-sm font-medium text-slate-700">
                Código SKU *
              </label>
              <input
                id="peca-sku"
                type="text"
                maxlength="40"
                placeholder="Ex.: FNT-ATX-500W"
                class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase text-slate-900 disabled:bg-slate-100"
                [disabled]="!!editingPeca()"
                [value]="codigoSku()"
                (input)="codigoSku.set(readInput($event))"
              />
            </div>

            <div>
              <label for="peca-nome" class="block text-sm font-medium text-slate-700">
                Nome / Descrição *
              </label>
              <input
                id="peca-nome"
                type="text"
                maxlength="100"
                placeholder="Ex.: Fonte ATX 500W 80 Plus"
                class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                [value]="nomeDescricao()"
                (input)="nomeDescricao.set(readInput($event))"
              />
            </div>

            <div>
              <label for="peca-cat" class="block text-sm font-medium text-slate-700">
                Categoria *
              </label>
              <input
                id="peca-cat"
                type="text"
                maxlength="50"
                placeholder="Ex.: Fontes, Cabos, Memória..."
                class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                [value]="categoria()"
                (input)="categoria.set(readInput($event))"
              />
            </div>

            <div class="grid gap-4 sm:grid-cols-2">
              @if (!editingPeca()) {
                <div>
                  <label for="peca-qtd" class="block text-sm font-medium text-slate-700">
                    Quantidade Inicial *
                  </label>
                  <input
                    id="peca-qtd"
                    type="number"
                    min="0"
                    class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                    [value]="quantidadeDisponivel()"
                    (input)="quantidadeDisponivel.set(readInt($event))"
                  />
                </div>
              }

              <div>
                <label for="peca-min" class="block text-sm font-medium text-slate-700">
                  Estoque Mínimo *
                </label>
                <input
                  id="peca-min"
                  type="number"
                  min="0"
                  class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  [value]="estoqueMinimo()"
                  (input)="estoqueMinimo.set(readInt($event))"
                />
              </div>
            </div>

            @if (validationError()) {
              <p class="text-xs font-medium text-rose-700" role="alert">
                {{ validationError() }}
              </p>
            }

            <div class="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
              <button
                type="button"
                class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                [disabled]="saving()"
                (click)="close.emit()"
              >
                Cancelar
              </button>
              <button
                type="submit"
                class="rounded-lg bg-ifce-700 px-4 py-2 text-sm font-semibold text-white hover:bg-ifce-800 disabled:opacity-60"
                [disabled]="saving()"
              >
                @if (saving()) {
                  Salvando...
                } @else {
                  Salvar Peça
                }
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
})
export class PecaFormModalComponent {
  readonly open = input.required<boolean>();
  readonly editingPeca = input<PecaEstoque | null>(null);
  readonly saving = input(false);
  readonly serverError = input<string | null>(null);

  readonly close = output<void>();
  readonly submitForm = output<PecaFormSubmitEvent>();

  protected readonly codigoSku = signal('');
  protected readonly nomeDescricao = signal('');
  protected readonly categoria = signal('');
  protected readonly quantidadeDisponivel = signal(0);
  protected readonly estoqueMinimo = signal(1);
  protected readonly validationError = signal<string | null>(null);

  constructor() {
    effect(() => {
      if (this.open()) {
        const peca = this.editingPeca();
        untracked(() => {
          this.validationError.set(null);
          if (peca) {
            this.codigoSku.set(peca.codigoSku);
            this.nomeDescricao.set(peca.nomeDescricao);
            this.categoria.set(peca.categoria);
            this.quantidadeDisponivel.set(peca.quantidadeDisponivel);
            this.estoqueMinimo.set(peca.estoqueMinimo);
          } else {
            this.codigoSku.set('');
            this.nomeDescricao.set('');
            this.categoria.set('');
            this.quantidadeDisponivel.set(0);
            this.estoqueMinimo.set(1);
          }
        });
      }
    });
  }

  protected readInput(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected readInt(event: Event): number {
    const num = Number((event.target as HTMLInputElement).value);
    return Number.isFinite(num) && num >= 0 ? Math.floor(num) : 0;
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    this.validationError.set(null);

    const sku = this.codigoSku().trim().toUpperCase();
    const nome = this.nomeDescricao().trim();
    const cat = this.categoria().trim();

    if (!this.editingPeca() && !sku) {
      this.validationError.set('Código SKU é obrigatório.');
      return;
    }
    if (!nome) {
      this.validationError.set('Nome/descrição da peça é obrigatório.');
      return;
    }
    if (!cat) {
      this.validationError.set('Categoria da peça é obrigatória.');
      return;
    }

    if (this.editingPeca()) {
      this.submitForm.emit({
        mode: 'edit',
        editPayload: {
          nomeDescricao: nome,
          categoria: cat,
          estoqueMinimo: this.estoqueMinimo(),
        },
      });
    } else {
      this.submitForm.emit({
        mode: 'create',
        createPayload: {
          codigoSku: sku,
          nomeDescricao: nome,
          categoria: cat,
          quantidadeDisponivel: this.quantidadeDisponivel(),
          estoqueMinimo: this.estoqueMinimo(),
        },
      });
    }
  }
}
