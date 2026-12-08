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
import { FormField, form, maxLength, required, submit, validate } from '@angular/forms/signals';

export type ModoDecisaoMotivo = 'INDEFERIR' | 'CANCELAR';

interface DecisaoMotivoModel {
  motivo: string;
}

@Component({
  selector: 'app-decisao-motivo-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField],
  template: `
    @if (open()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px] animate-fade-in"
        role="dialog"
        aria-modal="true"
        aria-labelledby="decisao-motivo-title"
      >
        <div
          class="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl animate-slide-up"
        >
          <div class="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div>
              <h2 id="decisao-motivo-title" class="text-lg font-semibold text-slate-900">
                {{ titulo() }}
              </h2>
              @if (protocolo()) {
                <p class="text-xs text-slate-500">
                  Solicitação
                  <span class="font-mono font-semibold text-slate-700">{{ protocolo() }}</span>
                </p>
              }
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

            <div>
              <label for="decisao-motivo" class="block text-sm font-medium text-slate-700">
                {{ labelMotivo() }} *
              </label>
              <textarea
                id="decisao-motivo"
                rows="4"
                [placeholder]="placeholderMotivo()"
                class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                [formField]="motivoForm.motivo"
              ></textarea>
              @if (motivoForm.motivo().touched() && motivoForm.motivo().errors().length) {
                <p class="mt-1 text-xs font-medium text-rose-700">
                  {{ motivoForm.motivo().errors()[0].message }}
                </p>
              }
            </div>

            <div class="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
              <button
                type="button"
                class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                [disabled]="saving()"
                (click)="close.emit()"
              >
                Voltar
              </button>
              <button
                type="submit"
                class="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                [disabled]="saving()"
              >
                @if (saving()) {
                  Processando...
                } @else {
                  {{ textoBotaoConfirmar() }}
                }
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
})
export class DecisaoMotivoModalComponent {
  readonly open = input.required<boolean>();
  readonly modo = input.required<ModoDecisaoMotivo>();
  readonly protocolo = input<string>('');
  readonly saving = input(false);
  readonly serverError = input<string | null>(null);

  readonly close = output<void>();
  readonly submitMotivo = output<string>();

  protected readonly model = signal<DecisaoMotivoModel>({
    motivo: '',
  });

  protected readonly motivoForm = form(this.model, (f) => {
    required(f.motivo, { message: 'Informe o motivo para prosseguir.' });
    validate(f.motivo, ({ value }) => {
      if (value() && !value().trim()) {
        return {
          kind: 'blankMotivo',
          message: 'O motivo não pode conter apenas espaços em branco.',
        };
      }
      return undefined;
    });
    maxLength(f.motivo, 2000, {
      message: 'O motivo deve ter no máximo 2000 caracteres.',
    });
  });

  protected readonly titulo = computed(() =>
    this.modo() === 'INDEFERIR'
      ? 'Indeferir Solicitação de Acesso'
      : 'Cancelar Solicitação de Acesso',
  );

  protected readonly labelMotivo = computed(() =>
    this.modo() === 'INDEFERIR' ? 'Motivo do indeferimento' : 'Motivo do cancelamento',
  );

  protected readonly placeholderMotivo = computed(() =>
    this.modo() === 'INDEFERIR'
      ? 'Informe a justificativa administrativa para o indeferimento...'
      : 'Descreva o motivo do cancelamento desta solicitação...',
  );

  protected readonly textoBotaoConfirmar = computed(() =>
    this.modo() === 'INDEFERIR' ? 'Confirmar Indeferimento' : 'Confirmar Cancelamento',
  );

  constructor() {
    effect(() => {
      if (this.open()) {
        untracked(() => {
          this.model.set({ motivo: '' });
          this.motivoForm().reset();
        });
      }
    });
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    await submit(this.motivoForm, async () => {
      this.submitMotivo.emit(this.model().motivo.trim());
    });
  }
}
