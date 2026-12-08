import {
  HttpContextToken,
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpRequest,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';

export const IS_RETRY_REQUEST = new HttpContextToken<boolean>(() => false);

const PUBLIC_AUTH_ENDPOINTS = [
  '/api/v1/auth/login',
  '/api/v1/auth/refresh',
  '/api/v1/auth/primeiro-acesso/',
  '/api/v1/homolog/',
];
const PUBLIC_API_PREFIX = '/api/v1/public/';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith('/api/v1/')) {
    return next(req);
  }

  const authService = inject(AuthService);
  const router = inject(Router);
  const isPublicAuthEndpoint = PUBLIC_AUTH_ENDPOINTS.some((endpoint) => req.url.includes(endpoint));
  const isPublicEndpoint = isPublicAuthEndpoint || req.url.startsWith(PUBLIC_API_PREFIX);

  const authReq = isPublicEndpoint ? req : attachBearerToken(req, authService.getAccessToken());

  return next(authReq).pipe(
    catchError((error: unknown) => {
      const isLogoutEndpoint = req.url.includes('/api/v1/auth/logout');
      const alreadyRetried = req.context.get(IS_RETRY_REQUEST);

      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        !isPublicEndpoint &&
        !isLogoutEndpoint &&
        !alreadyRetried
      ) {
        return authService.refresh().pipe(
          switchMap((response) => {
            const retriedRequest = attachBearerToken(req, response.accessToken).clone({
              context: req.context.set(IS_RETRY_REQUEST, true),
            });
            return next(retriedRequest);
          }),
          catchError((refreshError: unknown) => {
            authService.clearSession();
            if (!router.url.startsWith('/login')) {
              void router.navigate(['/login']);
            }
            return throwError(() => refreshError);
          }),
        );
      }

      return throwError(() => error);
    }),
  );
};

function attachBearerToken(req: HttpRequest<unknown>, token: string | null): HttpRequest<unknown> {
  if (!token) {
    return req;
  }

  return req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`,
    },
  });
}
