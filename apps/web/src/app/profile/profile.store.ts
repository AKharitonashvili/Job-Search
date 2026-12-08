import { HttpClient, httpResource } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";

import type {
  CandidateProfile,
  CompanyInput,
  CompanyProfile,
  EmployerProfile,
  MyCompany,
  MyProfile,
} from "@job-search/shared-types";
import { tap } from "rxjs";

import { environment } from "../../environments/environment";
import { AuthStore } from "../auth/auth.store";

@Injectable()
export class ProfileStore {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthStore);
  private readonly base = environment.apiBaseUrl;
  public readonly profile = httpResource<MyProfile>(() => `${this.base}/me/profile`);
  public readonly companies = httpResource<MyCompany[]>(() =>
    this.auth.user()?.role === "EMPLOYER" ? `${this.base}/me/companies` : undefined,
  );

  public saveProfile(profile: CandidateProfile | EmployerProfile) {
    return this.http
      .patch<MyProfile>(`${this.base}/me/profile`, profile)
      .pipe(tap((saved) => this.profile.set(saved)));
  }

  public saveCompany(id: string | null, data: CompanyInput) {
    const request = id
      ? this.http.patch<CompanyProfile>(`${this.base}/companies/${encodeURIComponent(id)}`, data)
      : this.http.post<CompanyProfile>(`${this.base}/companies`, data);
    return request.pipe(tap(() => this.companies.reload()));
  }
}
