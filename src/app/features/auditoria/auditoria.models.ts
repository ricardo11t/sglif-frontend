export type AcaoAuditoria =
  | 'INSERT'
  | 'UPDATE'
  | 'SOFT_DELETE'
  | 'LOGIN'
  | 'LOGOUT'
  | 'IMPORT_BATCH';

export interface LogAuditoria {
  id: number;
  idUsuario: number;
  nomeUsuario: string;
  emailUsuario: string;
  acaoRealizada: AcaoAuditoria;
  entidadeAfetada: string;
  idRegistroAfetado: number | null;
  detalhes: Record<string, unknown> | null;
  timestampExato: string;
  ipOrigem: string;
}

export interface FiltroAuditoria {
  entidade?: string;
  acao?: AcaoAuditoria | '';
  idUsuario?: string;
  inicio?: string;
  fim?: string;
  page: number;
  size: number;
}
