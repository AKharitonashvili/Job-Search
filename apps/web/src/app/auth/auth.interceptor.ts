import type { HttpInterceptorFn } from "@angular/common/http";
import { HttpErrorResponse } from "@angular/common/http";
import { inject } from "@angular/core";

import { catchError, switchMap, throwError } from "rxjs";

import { environment } from "../../environments/environment";
import { AuthStore } from "./auth.store";

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const base = `${environment.apiBaseUrl}/`;
  if (
    !request.url.startsWith(base) ||
    /\/auth\/(login|register|refresh|logout)$/.test(request.url)
  ) {
    return next(request);
  }
  const auth = inject(AuthStore);
  const token = auth.accessToken();
  const authenticated = token
    ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : request;
  return next(authenticated).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401 || auth.signingOut()) {
        return throwError(() => error);
      }
      return auth.refresh().pipe(
        switchMap((session) =>
          next(request.clone({ setHeaders: { Authorization: `Bearer ${session.accessToken}` } })),
        ),
        catchError((retryError: unknown) => {
          if (retryError instanceof HttpErrorResponse && retryError.status === 401) {
            auth.clear();
          }
          return throwError(() => retryError);
        }),
      );
    }),
  );
};
