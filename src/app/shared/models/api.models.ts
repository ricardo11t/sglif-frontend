import { HttpErrorResponse } from '@angular/common/http';

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface ProblemViolation {
  field: string;
  message: string;
}

export interface ImportacaoErro {
  linha: number;
  coluna: string;
  valor: string;
  mensagem: string;
}

export interface ProblemDetailResponse {
  type?: string;
  title: string;
  status: number;
  detail: string;
  instance?: string;
  code?: string;
  timestamp?: string;
  violations?: ProblemViolation[];
  erros?: ImportacaoErro[];
  totalLinhas?: number;
}

export function extractProblemDetail(error: unknown): ProblemDetailResponse {
  if (isProblemDetailResponse(error)) {
    return error;
  }

  if (error instanceof HttpErrorResponse) {
    if (isProblemDetailResponse(error.error)) {
      return error.error;
    }

    if (error.status === 0) {
      return {
        status: 0,
        title: 'Falha de comunicação',
        detail: 'Não foi possível conectar ao servidor do SGLIF. Verifique sua rede.',
        code: 'NETWORK_ERROR',
      };
    }

    const fallbackDetail =
      typeof error.error === 'string' && error.error.trim().length > 0
        ? error.error
        : error.message || 'Ocorreu uma falha ao processar a solicitação.';

    return {
      status: error.status,
      title: error.statusText || 'Erro HTTP',
      detail: fallbackDetail,
      code: `HTTP_${error.status}`,
    };
  }

  return {
    status: 500,
    title: 'Erro inesperado',
    detail: 'Ocorreu uma falha inesperada na aplicação.',
    code: 'UNEXPECTED_ERROR',
  };
}

function isProblemDetailResponse(value: unknown): value is ProblemDetailResponse {
  return (
    typeof value === 'object' &&
    value !== null &&
    'detail' in value &&
    typeof (value as ProblemDetailResponse).detail === 'string' &&
    'status' in value &&
    typeof (value as ProblemDetailResponse).status === 'number'
  );
}
