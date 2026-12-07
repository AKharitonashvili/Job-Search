import { HttpClient } from "@angular/common/http";
import { computed, inject, Injectable, signal } from "@angular/core";

import {
  catchError,
  defer,
  finalize,
  firstValueFrom,
  Observable,
  of,
  shareReplay,
  switchMap,
  tap,
  throwError,
  timeout,
} from "rxjs";

import { environment } from "../../environments/environment";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: "JOB_SEEKER" | "EMPLOYER" | "ADMIN";
}
interface Session {
  accessToken: string;
  user: AuthUser;
}

@Injectable({ providedIn: "root" })
export class AuthStore {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/auth`;
  private readonly token = signal<string | null>(null);
  private readonly currentUser = signal<AuthUser | null>(null);
  private readonly endingSession = signal(false);
  private refreshing?: Observable<Session>;
  private initialization?: Promise<void>;
  public readonly accessToken = this.token.asReadonly();
  public readonly user = this.currentUser.asReadonly();
  public readonly signedIn = computed(() => this.user() !== null);
  public readonly ready = signal(false);
  public readonly signingOut = this.endingSession.asReadonly();

  public clear(): void {
    this.token.set(null);
    this.currentUser.set(null);
  }

  public initialize(): Promise<void> {
    return (this.initialization ??= firstValueFrom(this.refresh())
      .then(
        () => undefined,
        () => undefined,
      )
      .finally(() => this.ready.set(true)));
  }

  public refresh(): Observable<Session> {
    if (!this.refreshing) {
      this.refreshing = this.http
        .post<Session>(`${this.base}/refresh`, {}, { withCredentials: true })
        .pipe(
          timeout(10000),
          tap((session) => this.accept(session)),
          catchError((error: unknown) => {
            this.clear();
            return throwError(() => error);
          }),
          finalize(() => {
            this.refreshing = undefined;
          }),
          shareReplay({ bufferSize: 1, refCount: false }),
        );
    }
    return this.refreshing;
  }

  public login(input: { email: string; password: string }) {
    return this.http
      .post<Session>(`${this.base}/login`, input, { withCredentials: true })
      .pipe(tap((session) => this.accept(session)));
  }

  public register(input: { email: string; password: string; name: string; role: string }) {
    return this.http
      .post<Session>(`${this.base}/register`, input, { withCredentials: true })
      .pipe(tap((session) => this.accept(session)));
  }

  public logout() {
    return defer(() => {
      this.endingSession.set(true);
      const pending: Observable<Session | null> = this.refreshing ?? of(null);
      return pending.pipe(
        catchError(() => of(null)),
        switchMap(() => this.http.post<void>(`${this.base}/logout`, {}, { withCredentials: true })),
        tap(() => this.clear()),
        finalize(() => this.endingSession.set(false)),
      );
    });
  }

  private accept(session: Session): void {
    this.token.set(session.accessToken);
    this.currentUser.set(session.user);
  }
}
