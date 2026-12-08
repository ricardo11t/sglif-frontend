import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { PecaEstoque, RegistrarBaixaPecaPayload } from '../ordem-servico.models';

@Component({
  selector: 'app-baixa-peca-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px] animate-fade-in"
        role="dialog"
        aria-modal="true"
        aria-labelledby="baixa-peca-title"
      >
        <div
          class="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl animate-slide-up"
        >
          <div class="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div>
              <h2 id="baixa-peca-title" class="text-lg font-semibold text-slate-900">
                Registrar Baixa de Peça (RF-17)
              </h2>
              <p class="text-xs text-slate-500">
                Selecione um item do catálogo (abate automático) ou informe consumo avulso.
              </p>
            </div>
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

            <div class="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 text-sm">
              <button
                type="button"
                class="rounded-lg px-3 py-1.5 font-medium transition"
                [class]="
                  modo() === 'CATALOGO'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                "
                (click)="setModo('CATALOGO')"
              >
                Do Catálogo
              </button>
              <button
                type="button"
                class="rounded-lg px-3 py-1.5 font-medium transition"
                [class]="
                  modo() === 'AVULSA'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                "
                (click)="setModo('AVULSA')"
              >
                Peça Avulsa
              </button>
            </div>

            @if (modo() === 'CATALOGO') {
              <div>
                <label for="baixa-peca-select" class="block text-sm font-medium text-slate-700">
                  Peça em Estoque *
                </label>
                <select
                  id="baixa-peca-select"
                  class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                  [value]="idPecaSelecionada()"
                  (change)="onPecaChange($event)"
                >
                  <option value="">Selecione uma peça do catálogo...</option>
                  @for (p of pecas(); track p.id) {
                    <option [value]="p.id">
                      {{ p.codigoSku }} — {{ p.nomeDescricao }} (Saldo: {{ p.quantidadeDisponivel }})
                    </option>
                  }
                </select>

                @if (pecaSelecionada(); as peca) {
                  <p
                    class="mt-1.5 text-xs font-medium"
                    [class]="peca.quantidadeDisponivel === 0 ? 'text-rose-700' : 'text-slate-600'"
                  >
                    Saldo atual: <strong>{{ peca.quantidadeDisponivel }}</strong> unidade(s)
                    @if (peca.estoqueCritico) {
                      • Estoque crítico (mínimo: {{ peca.estoqueMinimo }})
                    }
                  </p>
                }
              </div>
            } @else {
              <div>
                <label for="baixa-descricao" class="block text-sm font-medium text-slate-700">
                  Descrição da Peça Utilizada *
                </label>
                <input
                  id="baixa-descricao"
                  type="text"
                  maxlength="100"
                  placeholder="Ex.: Cabo SATA III, Pasta térmica prata..."
                  class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                  [value]="descricaoAvulsa()"
                  (input)="onDescricaoInput($event)"
                />
              </div>
            }

            <div>
              <label for="baixa-qtd" class="block text-sm font-medium text-slate-700">
                Quantidade *
              </label>
              <input
                id="baixa-qtd"
                type="number"
                min="1"
                class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                [value]="quantidade()"
                (input)="onQuantidadeInput($event)"
              />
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
                  Registrando...
                } @else {
                  Confirmar Baixa
                }
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
})
export class BaixaPecaModalComponent {
  readonly open = input.required<boolean>();
  readonly pecas = input.required<PecaEstoque[]>();
  readonly saving = input(false);
  readonly serverError = input<string | null>(null);

  readonly close = output<void>();
  readonly submitForm = output<RegistrarBaixaPecaPayload>();

  protected readonly modo = signal<'CATALOGO' | 'AVULSA'>('CATALOGO');
  protected readonly idPecaSelecionada = signal('');
  protected readonly descricaoAvulsa = signal('');
  protected readonly quantidade = signal(1);
  protected readonly validationError = signal<string | null>(null);

  protected readonly pecaSelecionada = computed<PecaEstoque | null>(() => {
    const id = Number(this.idPecaSelecionada());
    if (!id) return null;
    return this.pecas().find((p) => p.id === id) ?? null;
  });

  constructor() {
    effect(() => {
      if (this.open()) {
        untracked(() => {
          this.modo.set('CATALOGO');
          this.idPecaSelecionada.set('');
          this.descricaoAvulsa.set('');
          this.quantidade.set(1);
          this.validationError.set(null);
        });
      }
    });
  }

  protected setModo(novoModo: 'CATALOGO' | 'AVULSA'): void {
    this.modo.set(novoModo);
    this.validationError.set(null);
  }

  protected onPecaChange(event: Event): void {
    this.idPecaSelecionada.set((event.target as HTMLSelectElement).value);
    this.validationError.set(null);
  }

  protected onDescricaoInput(event: Event): void {
    this.descricaoAvulsa.set((event.target as HTMLInputElement).value);
    this.validationError.set(null);
  }

  protected onQuantidadeInput(event: Event): void {
    const parsed = Number((event.target as HTMLInputElement).value);
    this.quantidade.set(Number.isFinite(parsed) ? parsed : 1);
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    this.validationError.set(null);

    const qtd = Math.floor(this.quantidade());
    if (!Number.isFinite(qtd) || qtd < 1) {
      this.validationError.set('Informe uma quantidade válida (mínimo 1).');
      return;
    }

    if (this.modo() === 'CATALOGO') {
      const idPeca = Number(this.idPecaSelecionada());
      if (!idPeca) {
        this.validationError.set('Selecione uma peça do catálogo.');
        return;
      }
      this.submitForm.emit({ idPeca, descricaoPeca: null, quantidade: qtd });
      return;
    }

    const desc = this.descricaoAvulsa().trim();
    if (!desc) {
      this.validationError.set('Informe a descrição da peça utilizada.');
      return;
    }
    this.submitForm.emit({ idPeca: null, descricaoPeca: desc, quantidade: qtd });
  }
}
