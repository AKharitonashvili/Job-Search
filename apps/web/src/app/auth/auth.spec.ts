import "@angular/compiler";

import assert from "node:assert/strict";

import { DOCUMENT } from "@angular/common";
import { HttpClient, provideHttpClient, withInterceptors } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { BrowserTestingModule, platformBrowserTesting } from "@angular/platform-browser/testing";

import { firstValueFrom } from "rxjs";

import { environment } from "../../environments/environment";
import { localReturnUrl } from "./auth.guard";
import { authInterceptor } from "./auth.interceptor";
import { AuthStore } from "./auth.store";

async function checks() {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
  const injector = TestBed.configureTestingModule({
    providers: [
      { provide: DOCUMENT, useValue: { cookie: "" } },
      provideHttpClient(withInterceptors([authInterceptor])),
      provideHttpClientTesting(),
      { provide: AuthStore, useFactory: () => new AuthStore() },
    ],
  });
  const http = injector.inject(HttpClient);
  const requests = injector.inject(HttpTestingController);
  const auth = injector.inject(AuthStore);
  const base = `${environment.apiBaseUrl}/auth`;
  const user = { id: "demo", name: "Ada", email: "ada@example.com", role: "JOB_SEEKER" };
  const initialized = auth.initialize();
  const initialRefresh = requests.expectOne(`${base}/refresh`);
  assert.equal(initialRefresh.request.withCredentials, true);
  assert.equal(initialRefresh.request.headers.has("Authorization"), false);
  initialRefresh.flush({ accessToken: "first", user });
  await initialized;
  assert.equal(auth.user()?.name, "Ada");
  const profile = firstValueFrom(http.get(`${base}/me`));
  const first = requests.expectOne(`${base}/me`);
  assert.equal(first.request.headers.get("Authorization"), "Bearer first");
  first.flush({}, { status: 401, statusText: "Unauthorized" });
  const secondProfile = firstValueFrom(http.get(`${base}/me`));
  requests.expectOne(`${base}/me`).flush({}, { status: 401, statusText: "Unauthorized" });
  requests.expectOne(`${base}/refresh`).flush({ accessToken: "second", user });
  const retries = requests.match(`${base}/me`);
  assert.equal(retries.length, 2);
  for (const retry of retries) {
    assert.equal(retry.request.headers.get("Authorization"), "Bearer second");
    retry.flush(user);
  }
  await Promise.all([profile, secondProfile]);
  const external = firstValueFrom(http.get("https://untrusted.invalid/data"));
  const externalRequest = requests.expectOne("https://untrusted.invalid/data");
  assert.equal(externalRequest.request.headers.has("Authorization"), false);
  externalRequest.flush({});
  await external;
  const pendingRefresh = firstValueFrom(auth.refresh());
  const refreshingRequest = requests.expectOne(`${base}/refresh`);
  const logout = firstValueFrom(auth.logout());
  requests.expectNone(`${base}/logout`);
  assert.equal(auth.signingOut(), true);
  refreshingRequest.flush({ accessToken: "third", user });
  await pendingRefresh;
  requests.expectOne(`${base}/logout`).flush(null);
  await logout;
  assert.equal(auth.user(), null);
  assert.equal(auth.accessToken(), null);
  assert.equal(auth.signingOut(), false);
  for (const url of [
    null,
    "https://untrusted.invalid",
    "//untrusted.invalid",
    "/\\untrusted.invalid",
    "/\nredirect",
  ]) {
    assert.equal(localReturnUrl(url), "/account");
  }
  assert.equal(localReturnUrl("/jobs/demo?keyword=angular"), "/jobs/demo?keyword=angular");
  requests.verify();
  TestBed.resetTestingModule();
  console.log(
    "Frontend restoration, refresh coalescing, bearer scoping, logout, and redirect checks passed.",
  );
}
void checks().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
