import { Routes } from "@angular/router";
import { JobSearch } from "./job-search";

export const routes: Routes = [
  { path: "", component: JobSearch, title: "Find your next role | Job-Search" },
  {
    path: "jobs/:id",
    loadComponent: () => import("./job-detail").then((module) => module.JobDetailPage),
    title: "Job details | Job-Search",
  },
  { path: "**", redirectTo: "" },
];
