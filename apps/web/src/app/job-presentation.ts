import type { JobListing } from "./jobs-api.service";

export function jobLabel(value: string): string {
  return value
    .toLocaleLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toLocaleUpperCase());
}

export function jobSalary(job: JobListing): string {
  if (
    (job.salaryMin === null || job.salaryMin === undefined) &&
    (job.salaryMax === null || job.salaryMax === undefined)
  ) {
    return "Salary not listed";
  }
  const currency = job.salaryCurrency || "USD";
  const format = (amount: number) =>
    new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  if (
    job.salaryMin !== null &&
    job.salaryMin !== undefined &&
    job.salaryMax !== null &&
    job.salaryMax !== undefined
  ) {
    return `${format(job.salaryMin)} – ${format(job.salaryMax)}`;
  }
  return `${job.salaryMin !== null && job.salaryMin !== undefined ? format(job.salaryMin) : format(job.salaryMax!)}${job.salaryMin !== null && job.salaryMin !== undefined ? "+" : " max"}`;
}
