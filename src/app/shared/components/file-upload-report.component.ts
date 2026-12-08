import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { ImportacaoErro } from '../models/api.models';

@Component({
  selector: 'app-file-upload-report',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-5">
      <div
        class="rounded-2xl border-2 border-dashed p-6 text-center transition"
        [class]="
          isDragging()
            ? 'border-ifce-700 bg-ifce-50/70'
            : 'border-slate-300 bg-slate-50/60 hover:border-ifce-600'
        "
        (dragover)="onDragOver($event)"
        (dragleave)="onDragLeave()"
        (drop)="onDrop($event)"
      >
        <div class="mx-auto flex max-w-md flex-col items-center">
          <div
            class="flex h-12 w-12 items-center justify-center rounded-xl bg-ifce-100 text-ifce-800"
          >
            <svg
              class="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="1.8"
              aria-hidden="true"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M12 16V4m0 0-4 4m4-4 4 4M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"
              />
            </svg>
          </div>

          <p class="mt-3 text-sm font-medium text-slate-900">
            Arraste e solte a planilha CSV ou XLSX aqui
          </p>
          <p class="mt-1 text-xs text-slate-500">
            Formatos aceitos: {{ accept() }} • Tamanho máximo: {{ maxSizeMb() }} MB
          </p>

          <label
            class="mt-4 inline-flex cursor-pointer items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50"
          >
            Selecionar arquivo
            <input
              type="file"
              class="sr-only"
              [accept]="accept()"
              [disabled]="uploading()"
              (change)="onFileInputChange($event)"
            />
          </label>
        </div>
      </div>

      @if (localError()) {
        <div
          class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          role="alert"
        >
          {{ localError() }}
        </div>
      }

      @if (selectedFile(); as file) {
        <div
          class="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between"
        >
          <div class="min-w-0">
            <p class="truncate text-sm font-semibold text-slate-900">{{ file.name }}</p>
            <p class="text-xs text-slate-500">{{ formattedSize() }}</p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              class="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              [disabled]="uploading()"
              (click)="resetSelection()"
            >
              Limpar
            </button>
            <button
              type="button"
              class="rounded-lg bg-ifce-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-ifce-800 disabled:opacity-50"
              [disabled]="uploading()"
              (click)="submitFile()"
            >
              @if (uploading()) {
                Validando e importando...
              } @else {
                Importar Planilha
              }
            </button>
          </div>
        </div>
      }

      @if (successTotal() !== null) {
        <div
          class="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
          role="status"
        >
          <p class="font-semibold">
            Importação concluída com sucesso: {{ successTotal() }} usuário(s) cadastrado(s).
          </p>
        </div>
      }

      @if (errorSummary() || errors().length > 0) {
        <div class="overflow-hidden rounded-xl border border-rose-200 bg-white shadow-xs">
          <div class="border-b border-rose-200 bg-rose-50 px-4 py-3" role="alert">
            <p class="text-sm font-semibold text-rose-900">
              {{ errorSummary() || 'Falha na validação da planilha (nenhum registro foi inserido).' }}
            </p>
            @if (totalLinhas() !== null) {
              <p class="mt-0.5 text-xs text-rose-700">
                Linhas analisadas: {{ totalLinhas() }} • Ocorrências encontradas: {{ errors().length }}
              </p>
            }
          </div>

          @if (errors().length > 0) {
            <div class="overflow-x-auto">
              <table class="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th class="px-4 py-2.5">Linha</th>
                    <th class="px-4 py-2.5">Coluna</th>
                    <th class="px-4 py-2.5">Valor informado</th>
                    <th class="px-4 py-2.5">Motivo da rejeição</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100 bg-white">
                  @for (err of errors(); track $index) {
                    <tr>
                      <td class="whitespace-nowrap px-4 py-2.5 font-mono text-xs font-semibold text-rose-700">
                        Linha {{ err.linha }}
                      </td>
                      <td class="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-slate-700">
                        {{ err.coluna }}
                      </td>
                      <td class="max-w-xs truncate px-4 py-2.5 text-xs text-slate-600">
                        {{ err.valor || '—' }}
                      </td>
                      <td class="px-4 py-2.5 text-sm text-rose-800">
                        {{ err.mensagem }}
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class FileUploadReportComponent {
  readonly accept = input('.csv,.xlsx');
  readonly maxSizeMb = input(5);
  readonly uploading = input(false);
  readonly errors = input<readonly ImportacaoErro[]>([]);
  readonly totalLinhas = input<number | null>(null);
  readonly errorSummary = input<string | null>(null);
  readonly successTotal = input<number | null>(null);

  readonly fileSelected = output<File>();
  readonly clear = output<void>();

  protected readonly isDragging = signal(false);
  protected readonly selectedFile = signal<File | null>(null);
  protected readonly localError = signal<string | null>(null);

  protected readonly formattedSize = computed(() => {
    const file = this.selectedFile();
    if (!file) {
      return '';
    }
    if (file.size < 1024) {
      return `${file.size} B`;
    }
    if (file.size < 1024 * 1024) {
      return `${(file.size / 1024).toFixed(1)} KB`;
    }
    return `${(file.size / (1024 * 1024)).toFixed(2)} MB`;
  });

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    if (!this.uploading()) {
      this.isDragging.set(true);
    }
  }

  protected onDragLeave(): void {
    this.isDragging.set(false);
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
    if (this.uploading()) {
      return;
    }

    const file = event.dataTransfer?.files?.item(0);
    if (file) {
      this.selectFile(file);
    }
  }

  protected onFileInputChange(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    const file = target?.files?.item(0) ?? null;
    if (file) {
      this.selectFile(file);
    }
    if (target) {
      target.value = '';
    }
  }

  protected submitFile(): void {
    const file = this.selectedFile();
    if (file && !this.uploading()) {
      this.fileSelected.emit(file);
    }
  }

  protected resetSelection(): void {
    this.selectedFile.set(null);
    this.localError.set(null);
    this.clear.emit();
  }

  private selectFile(file: File): void {
    this.localError.set(null);

    const allowedExtensions = this.accept()
      .split(',')
      .map((ext) => ext.trim().toLowerCase())
      .filter(Boolean);

    const fileNameLower = file.name.toLowerCase();
    const hasValidExtension =
      allowedExtensions.length === 0 ||
      allowedExtensions.some((ext) => fileNameLower.endsWith(ext));

    if (!hasValidExtension) {
      this.selectedFile.set(null);
      this.localError.set(
        `Formato de arquivo inválido. Envie apenas planilhas ${this.accept()}.`,
      );
      return;
    }

    const maxBytes = this.maxSizeMb() * 1024 * 1024;
    if (file.size > maxBytes) {
      this.selectedFile.set(null);
      this.localError.set(
        `O arquivo excede o tamanho máximo permitido de ${this.maxSizeMb()} MB.`,
      );
      return;
    }

    this.selectedFile.set(file);
  }
}
