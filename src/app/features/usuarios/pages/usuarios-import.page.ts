import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FileUploadReportComponent } from '../../../shared/components/file-upload-report.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { ImportacaoErro, extractProblemDetail } from '../../../shared/models/api.models';
import { ToastService } from '../../../shared/services/toast.service';
import { Usuario } from '../usuario.models';
import { UsuariosService } from '../usuarios.service';

@Component({
  selector: 'app-usuarios-import-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, FileUploadReportComponent, StatusBadgeComponent],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 class="text-2xl font-bold tracking-tight text-slate-900">
            Importação em Lote de Usuários
          </h1>
          <p class="mt-1 text-sm text-slate-600">
            Validação 100% atômica (UC01 Opção B / E2): se houver qualquer inconsistência na
            planilha CSV ou XLSX, nenhum usuário é inserido.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50"
            (click)="downloadTemplateCsv()"
          >
            Baixar modelo CSV
          </button>
          <a
            routerLink="/usuarios"
            class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50"
          >
            Voltar à listagem
          </a>
        </div>
      </div>

      <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 class="text-sm font-semibold text-slate-900">Estrutura esperada da planilha</h2>
        <p class="mt-1 text-xs leading-relaxed text-slate-600">
          Colunas obrigatórias:
          <code class="rounded bg-slate-100 px-1.5 py-0.5 text-slate-800">nome_completo</code>,
          <code class="rounded bg-slate-100 px-1.5 py-0.5 text-slate-800">matricula_siape</code>,
          <code class="rounded bg-slate-100 px-1.5 py-0.5 text-slate-800">email_institucional</code>,
          <code class="rounded bg-slate-100 px-1.5 py-0.5 text-slate-800">perfil_acesso</code>
          (<span class="font-medium">DOCENTE</span>, <span class="font-medium">TECNICO</span> ou
          <span class="font-medium">ALUNO</span>). Coluna opcional:
          <code class="rounded bg-slate-100 px-1.5 py-0.5 text-slate-800">senha</code> (mínimo 8
          caracteres; quando omitida, uma senha temporária aleatória é gerada).
        </p>
      </section>

      <section class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <app-file-upload-report
          [uploading]="uploading()"
          [errors]="importErrors()"
          [totalLinhas]="totalLinhas()"
          [errorSummary]="errorSummary()"
          [successTotal]="successTotal()"
          (fileSelected)="onImportFile($event)"
          (clear)="resetFeedback()"
        />
      </section>

      @if (importedUsers().length > 0) {
        <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div class="border-b border-slate-200 bg-slate-50 px-4 py-3">
            <h2 class="text-sm font-semibold text-slate-900">
              Usuários cadastrados nesta importação ({{ importedUsers().length }})
            </h2>
          </div>

          <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <tr>
                  <th class="px-4 py-2.5">Nome</th>
                  <th class="px-4 py-2.5">Matrícula / SIAPE</th>
                  <th class="px-4 py-2.5">E-mail</th>
                  <th class="px-4 py-2.5">Perfil</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                @for (user of importedUsers(); track user.id) {
                  <tr>
                    <td class="px-4 py-2.5 font-medium text-slate-900">{{ user.nomeCompleto }}</td>
                    <td class="px-4 py-2.5 font-mono text-xs text-slate-700">
                      {{ user.matriculaSiape }}
                    </td>
                    <td class="px-4 py-2.5 text-slate-600">{{ user.emailInstitucional }}</td>
                    <td class="px-4 py-2.5">
                      <app-status-badge [status]="user.perfilAcesso" />
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      }
    </div>
  `,
})
export class UsuariosImportPage {
  private readonly usuariosService = inject(UsuariosService);
  private readonly toastService = inject(ToastService);

  protected readonly uploading = signal(false);
  protected readonly importErrors = signal<readonly ImportacaoErro[]>([]);
  protected readonly totalLinhas = signal<number | null>(null);
  protected readonly errorSummary = signal<string | null>(null);
  protected readonly successTotal = signal<number | null>(null);
  protected readonly importedUsers = signal<readonly Usuario[]>([]);

  protected onImportFile(file: File): void {
    this.resetFeedback();
    this.uploading.set(true);

    this.usuariosService.importarLote(file).subscribe({
      next: (result) => {
        this.uploading.set(false);
        this.successTotal.set(result.totalImportados);
        this.importedUsers.set(result.usuarios);
        this.toastService.success(
          `${result.totalImportados} usuário(s) importado(s) com sucesso.`,
        );
      },
      error: (err: unknown) => {
        const problem = extractProblemDetail(err);
        this.uploading.set(false);
        this.errorSummary.set(
          problem.detail ||
            'Falha na validação da planilha de importação. Nenhum usuário foi inserido.',
        );
        this.totalLinhas.set(problem.totalLinhas ?? null);
        this.importErrors.set(problem.erros ?? []);
      },
    });
  }

  protected resetFeedback(): void {
    this.importErrors.set([]);
    this.totalLinhas.set(null);
    this.errorSummary.set(null);
    this.successTotal.set(null);
    this.importedUsers.set([]);
  }

  protected downloadTemplateCsv(): void {
    const csvContent = [
      'nome_completo,matricula_siape,email_institucional,perfil_acesso,senha',
      'Ana Paula Docente,102030,ana.docente@ifce.edu.br,DOCENTE,',
      'Lucas Silva Aluno,20260001,lucas.aluno@aluno.ifce.edu.br,ALUNO,SenhaSegura123',
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'modelo_importacao_usuarios_sglif.csv';
    link.click();
    URL.revokeObjectURL(url);
  }
}
