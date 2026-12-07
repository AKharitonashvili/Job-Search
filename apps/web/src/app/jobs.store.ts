import { computed, inject, Injectable, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ActivatedRoute, Router } from "@angular/router";

import { filterParams, JobFilters, parseFilters, parsePage } from "./job-filters";
import { jobLabel, jobSalary } from "./job-presentation";
import { JobsApiService } from "./jobs-api.service";

const emptyFilters = (): JobFilters => ({
  keyword: "",
  location: "",
  workplace: "",
  employment: "",
  experience: "",
  minSalary: null,
  maxSalary: null,
});

@Injectable({ providedIn: "root" })
export class JobsStore {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  public readonly keyword = signal("");
  public readonly location = signal("");
  public readonly workplace = signal("");
  public readonly employment = signal("");
  public readonly experience = signal("");
  public readonly minSalary = signal<number | null>(null);
  public readonly maxSalary = signal<number | null>(null);
  public readonly appliedFilters = signal<JobFilters>(emptyFilters());
  public readonly page = signal(1);
  public readonly limit = 20;
  public readonly jobsResource = inject(JobsApiService).load(() => ({
    ...Object.fromEntries(
      Object.entries(filterParams(this.appliedFilters())).filter(
        (entry): entry is [string, string | number] => entry[1] !== null,
      ),
    ),
    page: this.page(),
    limit: this.limit,
  }));
  public readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.totalAvailable() / this.limit)),
  );
  public readonly requestError = computed(() => {
    const error = this.jobsResource.error();
    if (
      error &&
      "error" in error &&
      typeof error.error === "object" &&
      error.error !== null &&
      "message" in error.error &&
      typeof error.error.message === "string"
    ) {
      return error.error.message;
    }
    return "Please try again shortly.";
  });
  public readonly totalAvailable = computed(() =>
    this.jobsResource.hasValue() ? this.jobsResource.value().pagination.total : 0,
  );
  public readonly visibleJobs = computed(() => {
    if (!this.jobsResource.hasValue()) {
      return [];
    }
    return this.jobsResource.value().data;
  });

  public readonly label = jobLabel;
  public readonly salary = jobSalary;

  public constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const filters = parseFilters(params);
      this.appliedFilters.set(filters);
      this.page.set(parsePage(params.get("page")));
      this.keyword.set(filters.keyword);
      this.location.set(filters.location);
      this.workplace.set(filters.workplace);
      this.employment.set(filters.employment);
      this.experience.set(filters.experience);
      this.minSalary.set(filters.minSalary);
      this.maxSalary.set(filters.maxSalary);
    });
  }

  public changePage(page: number): void {
    if (page < 1 || page > this.totalPages() || this.jobsResource.isLoading()) {
      return;
    }
    this.navigate(this.appliedFilters(), page);
  }

  public applyFilters(event: SubmitEvent): void {
    event.preventDefault();
    this.navigate({
      keyword: this.keyword().trim().toLocaleLowerCase(),
      location: this.location().trim().toLocaleLowerCase(),
      workplace: this.workplace(),
      employment: this.employment(),
      experience: this.experience(),
      minSalary: this.minSalary(),
      maxSalary: this.maxSalary(),
    });
  }

  public quickSearch(term: string): void {
    this.keyword.set(term);
    this.navigate({ ...this.appliedFilters(), keyword: term });
  }

  public clearFilters(): void {
    this.keyword.set("");
    this.location.set("");
    this.workplace.set("");
    this.employment.set("");
    this.experience.set("");
    this.minSalary.set(null);
    this.maxSalary.set(null);
    this.navigate(emptyFilters());
  }

  public setText(field: "keyword" | "location", event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    if (field === "keyword") {
      this.keyword.set(value);
    } else {
      this.location.set(value);
    }
  }

  public setChoice(field: "workplace" | "employment" | "experience", event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (field === "workplace") {
      this.workplace.set(value);
    } else if (field === "employment") {
      this.employment.set(value);
    } else {
      this.experience.set(value);
    }
  }

  public setSalary(field: "minSalary" | "maxSalary", event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    const amount = value ? Number(value) : null;
    if (field === "minSalary") {
      this.minSalary.set(amount);
    } else {
      this.maxSalary.set(amount);
    }
  }

  private navigate(filters: JobFilters, page = 1): void {
    void this.router.navigate([], {
      queryParams: { ...filterParams(filters), page: page > 1 ? page : null },
      preserveFragment: true,
    });
  }
}
