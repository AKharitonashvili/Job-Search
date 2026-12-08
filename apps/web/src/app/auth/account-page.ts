import { httpResource } from "@angular/common/http";
import { ChangeDetectionStrategy, Component, inject, signal } from "@angular/core";
import { Router, RouterLink } from "@angular/router";

import { firstValueFrom } from "rxjs";

import { environment } from "../../environments/environment";
import { AuthStore, AuthUser } from "./auth.store";

@Component({
  selector: "account-page",
  imports: [RouterLink],
  styleUrl: "./auth-page.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-shell">
      <header class="topbar">
        <a class="brand" routerLink="/"
          ><span class="brand-mark" aria-hidden="true">✳</span>goodwork.</a
        >
      </header>
      <main class="auth-layout">
        <div class="auth-intro">
          <div class="section-kicker">YOUR SPACE</div>
          <h1>A place for what’s next.</h1>
          <p>Your account is ready. Explore the latest opportunities.</p>
        </div>
        <section class="auth-card" aria-labelledby="account-title">
          <h2 id="account-title">Your account</h2>
          @if (profile.isLoading()) {
            <p role="status">Loading your account…</p>
          } @else if (profile.error()) {
            <p role="alert">Could not load your account.</p>
            <button class="clear-results" (click)="profile.reload()">Try again</button>
          } @else if (profile.hasValue()) {
            <p>{{ profile.value().name }}</p>
            <p>{{ profile.value().email }}</p>
            <p>
              {{
                profile.value().role === "EMPLOYER"
                  ? "Employer account"
                  : profile.value().role === "ADMIN"
                    ? "Administrator account"
                    : "Job seeker account"
              }}
            </p>
          }
          <a class="clear-results" routerLink="/">Browse jobs →</a>
          @if (auth.user()?.role !== "ADMIN") {
            <p>
              <a class="clear-results" routerLink="/profile"
                >Edit your profile{{
                  auth.user()?.role === "EMPLOYER" ? " and companies" : ""
                }}
                →</a
              >
            </p>
          }
          @if (error()) {
            <p class="auth-error" role="alert">{{ error() }}</p>
          }
          <button class="auth-submit" type="button" (click)="logout()" [disabled]="busy()">
            {{ busy() ? "Signing out…" : "Sign out" }}
          </button>
        </section>
      </main>
    </div>
  `,
})
export class AccountPage {
  private readonly router = inject(Router);
  public readonly auth = inject(AuthStore);
  public readonly profile = httpResource<AuthUser>(() => `${environment.apiBaseUrl}/auth/me`);
  public readonly busy = signal(false);
  public readonly error = signal("");
  public async logout(): Promise<void> {
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    this.error.set("");
    try {
      await firstValueFrom(this.auth.logout());
      await this.router.navigateByUrl("/");
    } catch {
      this.error.set("Could not sign out. Please try again.");
    } finally {
      this.busy.set(false);
    }
  }
}
