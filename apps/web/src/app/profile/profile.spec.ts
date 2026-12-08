import "@angular/compiler";

import assert from "node:assert/strict";

import { DOCUMENT } from "@angular/common";
import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { signal, TransferState } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { BrowserTestingModule, platformBrowserTesting } from "@angular/platform-browser/testing";

import { firstValueFrom } from "rxjs";

import { environment } from "../../environments/environment";
import { AuthStore } from "../auth/auth.store";
import { ProfileStore } from "./profile.store";

async function checks() {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
  const user = signal({ role: "JOB_SEEKER" });
  TestBed.configureTestingModule({
    providers: [
      { provide: DOCUMENT, useValue: { cookie: "" } },
      { provide: TransferState, useValue: new TransferState() },
      provideHttpClient(),
      provideHttpClientTesting(),
      ProfileStore,
      { provide: AuthStore, useValue: { user } },
    ],
  });
  const store = TestBed.inject(ProfileStore);
  const requests = TestBed.inject(HttpTestingController);
  const base = environment.apiBaseUrl;
  const profile = {
    name: "Ada",
    location: null,
    skills: ["Angular"],
    experience: null,
    portfolioUrl: null,
    linkedinUrl: null,
  };
  TestBed.tick();
  requests.expectOne(`${base}/me/profile`).flush({ role: "JOB_SEEKER", profile });
  requests.expectNone(`${base}/me/companies`);
  await Promise.resolve();
  const save = firstValueFrom(store.saveProfile({ ...profile, name: "Ada Updated" }));
  const patch = requests.expectOne(`${base}/me/profile`);
  assert.equal(patch.request.method, "PATCH");
  assert.equal(patch.request.body.name, "Ada Updated");
  patch.flush({ role: "JOB_SEEKER", profile: { ...profile, name: "Ada Updated" } });
  await save;
  assert.equal(store.profile.value()?.profile.name, "Ada Updated");
  user.set({ role: "EMPLOYER" });
  TestBed.tick();
  requests.expectOne(`${base}/me/companies`).flush([]);
  await Promise.resolve();
  const company = { name: "Studio", location: null, description: null, website: null };
  const create = firstValueFrom(store.saveCompany(null, company));
  const post = requests.expectOne(`${base}/companies`);
  assert.equal(post.request.method, "POST");
  post.flush({ ...company, id: "studio" });
  await create;
  TestBed.tick();
  requests
    .expectOne(`${base}/me/companies`)
    .flush([{ ...company, id: "studio", membershipRole: "OWNER" }]);
  await Promise.resolve();
  const update = firstValueFrom(store.saveCompany("studio/id", company));
  const edit = requests.expectOne(`${base}/companies/studio%2Fid`);
  assert.equal(edit.request.method, "PATCH");
  edit.flush({ ...company, id: "studio/id" });
  await update;
  TestBed.tick();
  requests.expectOne(`${base}/me/companies`).flush([]);
  requests.verify();
  TestBed.resetTestingModule();
  console.log(
    "Profile saves, role-based loading, company creation, and list refresh checks passed",
  );
}

void checks().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
