import { httpResource } from "@angular/common/http";
import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { ActivatedRoute, RouterLink } from "@angular/router";

import type { CompanyProfile } from "@job-search/shared-types";

import { environment } from "../../environments/environment";

@Component({
  selector: "company-page",
  imports: [RouterLink],
  styleUrl: "./profile-page.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-shell">
      <header class="topbar">
        <a class="brand" routerLink="/">goodwork.</a
        ><a routerLink="/profile">Manage your profile →</a>
      </header>
      <main class="profile-page">
        @if (company.isLoading()) {
          <div class="results-message" role="status">Loading company…</div>
        } @else if (company.error()) {
          <div class="results-message" role="alert">
            <strong>Company unavailable.</strong>
            <p>This profile could not be found or loaded.</p>
            <button class="clear-results" type="button" (click)="company.reload()">
              Try again
            </button>
          </div>
        } @else if (company.hasValue()) {
          <div class="section-kicker">MEET THE TEAM</div>
          <h1>{{ company.value().name }}</h1>
          <section class="profile-panel" aria-label="Company profile">
            <div>
              <h2>At a glance</h2>
              <p>{{ company.value().location || "Location not listed" }}</p>
              @if (company.value().website) {
                <a
                  class="clear-results"
                  [href]="company.value().website!"
                  target="_blank"
                  rel="noopener noreferrer"
                  >Visit website ↗</a
                >
              }
            </div>
            <div>
              <h2>About us</h2>
              <p class="company-description">
                {{ company.value().description || "This company has not added a description yet." }}
              </p>
              <a routerLink="/" [queryParams]="{ keyword: company.value().name }"
                >Explore opportunities →</a
              >
            </div>
          </section>
        }
      </main>
    </div>
  `,
})
export class CompanyPage {
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);
  public readonly company = httpResource<CompanyProfile>(() => {
    const id = this.params()?.get("id");
    return id ? `${environment.apiBaseUrl}/companies/${encodeURIComponent(id)}` : undefined;
  });
}
