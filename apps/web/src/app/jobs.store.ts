import { Injectable, computed, inject, signal } from "@angular/core";
import { JobListing, JobsApiService } from "./jobs-api.service";

import { ActivatedRoute, Router } from "@angular/router";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { JobFilters, parseFilters, filterParams } from "./job-filters";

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
  readonly jobsResource = inject(JobsApiService).jobs;
  readonly keyword = signal("");
  readonly location = signal("");
  readonly workplace = signal("");
  readonly employment = signal("");
  readonly experience = signal("");
  readonly minSalary = signal<number | null>(null);
  readonly maxSalary = signal<number | null>(null);
  readonly appliedFilters = signal<JobFilters>(emptyFilters());
  readonly totalAvailable = computed(() =>
    this.jobsResource.hasValue() ? this.jobsResource.value().pagination.total : 0,
  );
  readonly visibleJobs = computed(() => {
    if (!this.jobsResource.hasValue()) return [];
    const filters = this.appliedFilters();
    return this.jobsResource.value().data.filter((job) => this.matches(job, filters));
  });

  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const filters = parseFilters(params);
      this.appliedFilters.set(filters);
      this.keyword.set(filters.keyword);
      this.location.set(filters.location);
      this.workplace.set(filters.workplace);
      this.employment.set(filters.employment);
      this.experience.set(filters.experience);
      this.minSalary.set(filters.minSalary);
      this.maxSalary.set(filters.maxSalary);
    });
  }

  private navigate(filters: JobFilters): void {
    void this.router.navigate([], { queryParams: filterParams(filters), preserveFragment: true });
  }

  applyFilters(event: SubmitEvent): void {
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

  quickSearch(term: string): void {
    this.keyword.set(term);
    this.navigate({ ...this.appliedFilters(), keyword: term });
  }

  clearFilters(): void {
    this.keyword.set("");
    this.location.set("");
    this.workplace.set("");
    this.employment.set("");
    this.experience.set("");
    this.minSalary.set(null);
    this.maxSalary.set(null);
    this.navigate(emptyFilters());
  }

  setText(field: "keyword" | "location", event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    if (field === "keyword") this.keyword.set(value);
    else this.location.set(value);
  }

  setChoice(field: "workplace" | "employment" | "experience", event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (field === "workplace") this.workplace.set(value);
    else if (field === "employment") this.employment.set(value);
    else this.experience.set(value);
  }

  setSalary(field: "minSalary" | "maxSalary", event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    const amount = value ? Number(value) : null;
    if (field === "minSalary") this.minSalary.set(amount);
    else this.maxSalary.set(amount);
  }

  label(value: string): string {
    return value
      .toLocaleLowerCase()
      .replaceAll("_", " ")
      .replace(/\b\w/g, (letter) => letter.toLocaleUpperCase());
  }

  salary(job: JobListing): string {
    if (job.salaryMin == null && job.salaryMax == null) return "Salary not listed";
    const currency = job.salaryCurrency || "USD";
    const format = (amount: number) =>
      new Intl.NumberFormat(undefined, {
        style: "currency",
        currency,
        maximumFractionDigits: 0,
      }).format(amount);
    if (job.salaryMin != null && job.salaryMax != null)
      return `${format(job.salaryMin)} – ${format(job.salaryMax)}`;
    return `${job.salaryMin != null ? format(job.salaryMin) : format(job.salaryMax!)}${job.salaryMin != null ? "+" : " max"}`;
  }

  private matches(job: JobListing, filters: JobFilters): boolean {
    const keywordText = [job.title, job.companyName, job.description, job.requirements]
      .filter(Boolean)
      .join(" ")
      .toLocaleLowerCase();
    const locationText = [job.location, job.country].filter(Boolean).join(" ").toLocaleLowerCase();
    if (filters.keyword && !keywordText.includes(filters.keyword.toLocaleLowerCase())) return false;
    if (filters.location && !locationText.includes(filters.location.toLocaleLowerCase()))
      return false;
    if (filters.workplace && job.workplaceType !== filters.workplace) return false;
    if (filters.employment && job.employmentType !== filters.employment) return false;
    if (filters.experience && job.experienceLevel !== filters.experience) return false;
    if (filters.minSalary != null && (job.salaryMax == null || job.salaryMax < filters.minSalary))
      return false;
    if (filters.maxSalary != null && (job.salaryMin == null || job.salaryMin > filters.maxSalary))
      return false;
    return true;
  }
}
