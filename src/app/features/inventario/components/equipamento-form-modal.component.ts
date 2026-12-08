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
import { FormField, form, maxLength, required, submit } from '@angular/forms/signals';
import { ProblemViolation } from '../../../shared/models/api.models';
import { Equipamento, LaboratorioOption } from '../inventario.models';

export interface EquipamentoFormValue {
  idLaboratorio: number;
  numeroPatrimonio: string | null;
  categoria: string;
  fabricanteModelo: string | null;
}

@Component({
  selector: 'app-equipamento-form-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField],
  template: `
    @if (open()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px] animate-fade-in"
        role="dialog"
        aria-modal="true"
        aria-labelledby="equipamento-modal-title"
      >
        <div
          class="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl animate-slide-up"
        >
          <div class="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <h2 id="equipamento-modal-title" class="text-lg font-semibold text-slate-900">
              {{ isEdit() ? 'Editar Equipamento' : 'Cadastrar Equipamento' }}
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
                class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                role="alert"
              >
                <p class="font-semibold">{{ serverError() }}</p>
                @if (fieldErrors().length > 0) {
                  <ul class="mt-1.5 list-disc pl-5 text-xs">
                    @for (err of fieldErrors(); track err.field + err.message) {
                      <li>
                        <strong>{{ err.field }}:</strong> {{ err.message }}
                      </li>
                    }
                  </ul>
                }
              </div>
            }

            <div>
              <label for="eq-lab" class="block text-sm font-medium text-slate-700">
                Laboratório
              </label>
              @if (isEdit(); as edit) {
                <p
                  id="eq-lab"
                  class="mt-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700"
                >
                  {{ equipamento()?.laboratorioNome }} ({{ equipamento()?.laboratorioBloco }} • Sala
                  {{ equipamento()?.laboratorioSala }})
                </p>
                <p class="mt-1 text-xs text-slate-500">
                  Para alterar o laboratório de origem, utilize a ação de Movimentação Rastreada
                  (UC06).
                </p>
              } @else {
                <select
                  id="eq-lab"
                  class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                  [formField]="eqForm.idLaboratorio"
                >
                  <option value="">Selecione um laboratório ativo...</option>
                  @for (lab of laboratoriosAtivos(); track lab.id) {
                    <option [value]="lab.id">
                      {{ lab.nomeIdentificacao }} ({{ lab.bloco }} • Sala {{ lab.sala }})
                    </option>
                  }
                </select>
                @if (eqForm.idLaboratorio().touched() && eqForm.idLaboratorio().errors().length) {
                  <p class="mt-1 text-xs font-medium text-rose-700">
                    {{ eqForm.idLaboratorio().errors()[0].message }}
                  </p>
                }
              }
            </div>

            <div>
              <label for="eq-patrimonio" class="block text-sm font-medium text-slate-700">
                Número de Patrimônio Oficial (opcional)
              </label>
              <input
                id="eq-patrimonio"
                type="text"
                placeholder="Ex.: IFCE-PAT-00412"
                class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                [formField]="eqForm.numeroPatrimonio"
              />
              <p class="mt-1 text-xs text-slate-500">
                Se vazio, o SGLIF gera automaticamente uma tag interna única no padrão
                <code class="font-mono text-slate-700">SGLIF-TAG-NNNNNN</code> (RF-08).
              </p>
              @if (equipamento()?.tagInterna; as tag) {
                <p class="mt-1 text-xs font-semibold text-ifce-800">
                  Tag interna vinculada (imutável): <span class="font-mono">{{ tag }}</span>
                </p>
              }
            </div>

            <div>
              <label for="eq-categoria" class="block text-sm font-medium text-slate-700">
                Categoria do Ativo
              </label>
              <input
                id="eq-categoria"
                type="text"
                list="categorias-equipamento-sugestoes"
                placeholder="Ex.: Desktop, Monitor, Switch, Projetor..."
                class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                [formField]="eqForm.categoria"
              />
              <datalist id="categorias-equipamento-sugestoes">
                <option value="Desktop"></option>
                <option value="Monitor"></option>
                <option value="Notebook"></option>
                <option value="Switch"></option>
                <option value="Roteador"></option>
                <option value="Projetor"></option>
                <option value="Nobreak"></option>
                <option value="Osciloscópio"></option>
              </datalist>
              @if (eqForm.categoria().touched() && eqForm.categoria().errors().length) {
                <p class="mt-1 text-xs font-medium text-rose-700">
                  {{ eqForm.categoria().errors()[0].message }}
                </p>
              }
            </div>

            <div>
              <label for="eq-modelo" class="block text-sm font-medium text-slate-700">
                Fabricante / Modelo (opcional)
              </label>
              <input
                id="eq-modelo"
                type="text"
                placeholder="Ex.: Dell OptiPlex 7010"
                class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                [formField]="eqForm.fabricanteModelo"
              />
              @if (
                eqForm.fabricanteModelo().touched() && eqForm.fabricanteModelo().errors().length
              ) {
                <p class="mt-1 text-xs font-medium text-rose-700">
                  {{ eqForm.fabricanteModelo().errors()[0].message }}
                </p>
              }
            </div>

            <div class="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                [disabled]="saving()"
                (click)="close.emit()"
              >
                Cancelar
              </button>
              <button
                type="submit"
                class="rounded-lg bg-ifce-700 px-5 py-2 text-sm font-semibold text-white transition hover:bg-ifce-800 disabled:opacity-50"
                [disabled]="saving()"
              >
                @if (saving()) {
                  Salvando...
                } @else if (isEdit()) {
                  Salvar Alterações
                } @else {
                  Cadastrar Equipamento
                }
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
})
export class EquipamentoFormModalComponent {
  readonly open = input.required<boolean>();
  readonly equipamento = input<Equipamento | null>(null);
  readonly laboratorios = input<readonly LaboratorioOption[]>([]);
  readonly saving = input(false);
  readonly serverError = input<string | null>(null);
  readonly fieldErrors = input<readonly ProblemViolation[]>([]);

  readonly save = output<EquipamentoFormValue>();
  readonly close = output<void>();

  protected readonly isEdit = computed(() => this.equipamento() !== null);
  protected readonly laboratoriosAtivos = computed(() =>
    this.laboratorios().filter((lab) => lab.statusLaboratorio === 'ATIVO'),
  );

  protected readonly model = signal({
    idLaboratorio: '',
    numeroPatrimonio: '',
    categoria: '',
    fabricanteModelo: '',
  });

  protected readonly eqForm = form(this.model, (schema) => {
    required(schema.idLaboratorio, {
      message: 'Selecione o laboratório do equipamento.',
      when: () => this.equipamento() === null,
    });
    maxLength(schema.numeroPatrimonio, 50, {
      message: 'Número de patrimônio deve ter no máximo 50 caracteres.',
    });
    required(schema.categoria, { message: 'Categoria do equipamento é obrigatória.' });
    maxLength(schema.categoria, 40, {
      message: 'Categoria deve ter no máximo 40 caracteres.',
    });
    maxLength(schema.fabricanteModelo, 100, {
      message: 'Fabricante/modelo deve ter no máximo 100 caracteres.',
    });
  });

  constructor() {
    effect(() => {
      const isOpen = this.open();
      const target = this.equipamento();
      if (!isOpen) {
        return;
      }

      untracked(() => {
        if (target) {
          this.eqForm().reset({
            idLaboratorio: String(target.idLaboratorio),
            numeroPatrimonio: target.numeroPatrimonio ?? '',
            categoria: target.categoria,
            fabricanteModelo: target.fabricanteModelo ?? '',
          });
        } else {
          this.eqForm().reset({
            idLaboratorio: '',
            numeroPatrimonio: '',
            categoria: '',
            fabricanteModelo: '',
          });
        }
      });
    });
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();

    void submit(this.eqForm, async () => {
      const current = this.model();
      this.save.emit({
        idLaboratorio: Number(current.idLaboratorio),
        numeroPatrimonio: current.numeroPatrimonio.trim() || null,
        categoria: current.categoria.trim(),
        fabricanteModelo: current.fabricanteModelo.trim() || null,
      });
    });
  }
}
