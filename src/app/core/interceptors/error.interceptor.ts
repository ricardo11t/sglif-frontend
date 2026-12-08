import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { extractProblemDetail } from '../../shared/models/api.models';
import { ToastService } from '../../shared/services/toast.service';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const toastService = inject(ToastService);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse)) {
        return throwError(() => error);
      }

      const normalizedProblem = extractProblemDetail(error);
      const isLoginRequest = req.url.includes('/api/v1/auth/login');
      const isRefreshRequest = req.url.includes('/api/v1/auth/refresh');

      if (error.status === 403 && !isLoginRequest && !isRefreshRequest) {
        if (!router.url.startsWith('/acesso-negado')) {
          void router.navigate(['/acesso-negado']);
        }
      } else if (error.status === 0 || error.status >= 500) {
        toastService.error(normalizedProblem.detail, normalizedProblem.title);
      }

      const normalizedError = new HttpErrorResponse({
        error: normalizedProblem,
        headers: error.headers,
        status: error.status,
        statusText: error.statusText,
        url: error.url ?? undefined,
      });

      return throwError(() => normalizedError);
    }),
  );
};
