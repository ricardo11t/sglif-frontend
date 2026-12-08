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
import { FormField, disabled, form, maxLength, required, submit } from '@angular/forms/signals';
import {
  AbrirChamadoPayload,
  CATEGORIA_PROBLEMA_OPTIONS,
  CategoriaProblema,
  DocenteChamadoOption,
  EquipamentoOpcaoChamado,
  LaboratorioChamadoOption,
} from '../chamado.models';

interface NovoChamadoModel {
  idLabOrigem: string;
  idEquipamento: string;
  idDocentePresente: string;
  categoriaProblema: CategoriaProblema;
  descricaoJustificativa: string;
}

@Component({
  selector: 'app-novo-chamado-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField],
  template: `
    @if (open()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px] animate-fade-in"
        role="dialog"
        aria-modal="true"
        aria-labelledby="novo-chamado-title"
      >
        <div
          class="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl animate-slide-up"
        >
          <div class="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div>
              <h2 id="novo-chamado-title" class="text-lg font-semibold text-slate-900">
                Abrir Chamado de Manutenção (UC11)
              </h2>
              <p class="text-xs text-slate-500">
                Relate defeitos em equipamentos ou na infraestrutura do laboratório.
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

            <div>
              <label for="chm-lab" class="block text-sm font-medium text-slate-700">
                Laboratório *
              </label>
              <select
                id="chm-lab"
                class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                [formField]="chamadoForm.idLabOrigem"
                (change)="onLabChange($event)"
              >
                <option value="">Selecione o laboratório...</option>
                @for (lab of laboratorios(); track lab.id) {
                  <option [value]="lab.id">
                    {{ lab.nomeIdentificacao }} ({{ lab.bloco }} • Sala {{ lab.sala }})
                  </option>
                }
              </select>
              @if (chamadoForm.idLabOrigem().touched() && chamadoForm.idLabOrigem().errors().length) {
                <p class="mt-1 text-xs font-medium text-rose-700">
                  {{ chamadoForm.idLabOrigem().errors()[0].message }}
                </p>
              }
            </div>

            <div>
              <label for="chm-eq" class="block text-sm font-medium text-slate-700">
                Equipamento Afetado
              </label>
              <select
                id="chm-eq"
                class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none disabled:bg-slate-100"
                [formField]="chamadoForm.idEquipamento"
                (change)="onEquipamentoChange($event)"
              >
                <option value="">Infraestrutura Geral do Laboratório</option>
                @for (eq of equipamentos(); track eq.idEquipamento) {
                  <option [value]="eq.idEquipamento">
                    {{ eq.categoria }} — {{ eq.numeroPatrimonio || eq.tagInterna }}
                    @if (!eq.disponivelParaChamado) {
                      [Indisponível{{ eq.protocoloChamadoAtivo ? ': #' + eq.protocoloChamadoAtivo : '' }}]
                    }
                  </option>
                }
              </select>

              @if (loadingEquipamentos()) {
                <p class="mt-1 text-xs text-slate-500">Carregando ativos do laboratório...</p>
              }

              @if (equipamentoIndisponivel(); as eq) {
                <div
                  class="mt-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900"
                  role="alert"
                >
                  Atenção (UC11-E2): Este equipamento já possui chamado ativo ou manutenção em
                  andamento
                  @if (eq.protocoloChamadoAtivo) {
                    (Protocolo #{{ eq.protocoloChamadoAtivo }})
                  }
                  — status atual: <strong>{{ eq.statusOperacional }}</strong>.
                </div>
              }
            </div>

            @if (isAluno() || docentes().length > 0) {
              <div>
                <label for="chm-docente" class="block text-sm font-medium text-slate-700">
                  Docente Presente na Aula (RF-24)
                  @if (isAluno()) {
                    <span class="text-rose-700">*</span>
                  } @else {
                    <span class="font-normal text-slate-500">(opcional)</span>
                  }
                </label>
                <select
                  id="chm-docente"
                  class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                  [formField]="chamadoForm.idDocentePresente"
                >
                  <option value="">Selecione o docente presente...</option>
                  @for (doc of docentes(); track doc.id) {
                    <option [value]="doc.id">
                      {{ doc.nomeCompleto }} (SIAPE {{ doc.matriculaSiape }})
                    </option>
                  }
                </select>
                @if (isAluno()) {
                  <p class="mt-1 text-xs text-slate-500">
                    Obrigatório para chamados abertos por discentes durante a aula (notificação RF-24).
                  </p>
                }
              </div>
            }

            <div>
              <label for="chm-cat" class="block text-sm font-medium text-slate-700">
                Categoria do Problema *
              </label>
              <select
                id="chm-cat"
                class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                [formField]="chamadoForm.categoriaProblema"
              >
                @for (opt of categoriaOptions; track opt.value) {
                  <option [value]="opt.value">{{ opt.label }}</option>
                }
              </select>
            </div>

            <div>
              <label for="chm-desc" class="block text-sm font-medium text-slate-700">
                Descrição do Problema *
              </label>
              <textarea
                id="chm-desc"
                rows="4"
                placeholder="Descreva os sintomas observados, bancada/posição e contexto..."
                class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                [formField]="chamadoForm.descricaoJustificativa"
              ></textarea>
              @if (
                chamadoForm.descricaoJustificativa().touched() &&
                chamadoForm.descricaoJustificativa().errors().length
              ) {
                <p class="mt-1 text-xs font-medium text-rose-700">
                  {{ chamadoForm.descricaoJustificativa().errors()[0].message }}
                </p>
              }
            </div>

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
                  Enviando...
                } @else {
                  Registrar Chamado
                }
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
})
export class NovoChamadoModalComponent {
  readonly open = input.required<boolean>();
  readonly isAluno = input.required<boolean>();
  readonly laboratorios = input.required<LaboratorioChamadoOption[]>();
  readonly docentes = input.required<DocenteChamadoOption[]>();
  readonly equipamentos = input.required<EquipamentoOpcaoChamado[]>();
  readonly loadingEquipamentos = input(false);
  readonly saving = input(false);
  readonly serverError = input<string | null>(null);

  readonly close = output<void>();
  readonly labSelected = output<number | null>();
  readonly submitForm = output<AbrirChamadoPayload>();

  protected readonly categoriaOptions = CATEGORIA_PROBLEMA_OPTIONS;

  protected readonly chamadoModel = signal<NovoChamadoModel>({
    idLabOrigem: '',
    idEquipamento: '',
    idDocentePresente: '',
    categoriaProblema: 'HARDWARE',
    descricaoJustificativa: '',
  });

  protected readonly chamadoForm = form(this.chamadoModel, (f) => {
    required(f.idLabOrigem, { message: 'Selecione o laboratório onde ocorreu o problema.' });
    disabled(f.idEquipamento, () => !this.chamadoModel().idLabOrigem || this.loadingEquipamentos());
    required(f.descricaoJustificativa, { message: 'Descreva o problema identificado.' });
    maxLength(f.descricaoJustificativa, 2000, {
      message: 'A descrição deve ter no máximo 2000 caracteres.',
    });
  });

  protected readonly equipamentoIndisponivel = computed<EquipamentoOpcaoChamado | null>(() => {
    const selectedId = Number(this.chamadoModel().idEquipamento);
    if (!selectedId) {
      return null;
    }
    const found = this.equipamentos().find((eq) => eq.idEquipamento === selectedId);
    if (!found || found.disponivelParaChamado) {
      return null;
    }
    return found;
  });

  constructor() {
    effect(() => {
      if (this.open()) {
        untracked(() => {
          this.chamadoModel.set({
            idLabOrigem: '',
            idEquipamento: '',
            idDocentePresente: '',
            categoriaProblema: 'HARDWARE',
            descricaoJustificativa: '',
          });
          this.chamadoForm().reset();
          this.labSelected.emit(null);
        });
      }
    });
  }

  protected onLabChange(event: Event): void {
    const labStr = (event.target as HTMLSelectElement).value;
    this.chamadoModel.update((prev) => ({
      ...prev,
      idLabOrigem: labStr,
      idEquipamento: '',
    }));
    const parsed = Number(labStr);
    this.labSelected.emit(parsed > 0 ? parsed : null);
  }

  protected onEquipamentoChange(event: Event): void {
    const eqStr = (event.target as HTMLSelectElement).value;
    this.chamadoModel.update((prev) => ({
      ...prev,
      idEquipamento: eqStr,
    }));
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    await submit(this.chamadoForm, async () => {
      const value = this.chamadoModel();
      this.submitForm.emit({
        idLabOrigem: Number(value.idLabOrigem),
        idEquipamento: value.idEquipamento ? Number(value.idEquipamento) : null,
        idDocentePresente: value.idDocentePresente ? Number(value.idDocentePresente) : null,
        categoriaProblema: value.categoriaProblema,
        descricaoJustificativa: value.descricaoJustificativa.trim(),
      });
    });
  }
}
