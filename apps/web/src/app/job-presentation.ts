import type { JobListing } from "./jobs-api.service";

export function jobLabel(value: string): string {
  return value
    .toLocaleLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toLocaleUpperCase());
}

export function jobSalary(job: JobListing): string {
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
