import { inject } from "@angular/core";
import type { CanActivateFn } from "@angular/router";
import { Router } from "@angular/router";

import { AuthStore } from "./auth.store";

export const signedInGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(AuthStore);
  const router = inject(Router);
  await auth.initialize();
  return (
    auth.signedIn() || router.createUrlTree(["/login"], { queryParams: { returnUrl: state.url } })
  );
};

export function localReturnUrl(value: string | null): string {
  return value?.startsWith("/") && !value.startsWith("//") && !/[\\\r\n]/.test(value)
    ? value
    : "/account";
}
