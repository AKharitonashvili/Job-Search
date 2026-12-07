import type { Routes } from "@angular/router";

import { signedInGuard } from "./auth/auth.guard";
import { JobSearch } from "./job-search";

export const routes: Routes = [
  {
    path: "login",
    loadComponent: () => import("./auth/auth-page").then((module) => module.AuthPage),
    title: "Sign in | Job-Search",
  },
  {
    path: "register",
    loadComponent: () => import("./auth/auth-page").then((module) => module.AuthPage),
    data: { registering: true },
    title: "Create account | Job-Search",
  },
  {
    path: "account",
    canActivate: [signedInGuard],
    loadComponent: () => import("./auth/account-page").then((module) => module.AccountPage),
    title: "Your account | Job-Search",
  },
  { path: "", component: JobSearch, title: "Find your next role | Job-Search" },
  {
    path: "jobs/:id",
    loadComponent: () => import("./job-detail").then((module) => module.JobDetailPage),
    title: "Job details | Job-Search",
  },
  { path: "**", redirectTo: "" },
];
