export interface JobFilters {
  keyword: string;
  location: string;
  workplace: string;
  employment: string;
  experience: string;
  minSalary: number | null;
  maxSalary: number | null;
}

export function parseFilters(params: { get(name: string): string | null }): JobFilters {
  const choice = (key: string, allowed: string[]) => {
    const value = params.get(key) || "";
    return allowed.includes(value) ? value : "";
  };
  const salary = (key: string) => {
    const value = params.get(key);
    return value?.trim() && Number.isFinite(Number(value)) && Number(value) >= 0
      ? Number(value)
      : null;
  };
  return {
    keyword: params.get("keyword")?.trim() || "",
    location: params.get("location")?.trim() || "",
    workplace: choice("workplace", ["REMOTE", "HYBRID", "ONSITE"]),
    employment: choice("employment", [
      "FULL_TIME",
      "PART_TIME",
      "CONTRACT",
      "INTERNSHIP",
      "TEMPORARY",
    ]),
    experience: choice("experience", ["ENTRY", "JUNIOR", "MID", "SENIOR", "LEAD", "EXECUTIVE"]),
    minSalary: salary("minSalary"),
    maxSalary: salary("maxSalary"),
  };
}

export function filterParams(filters: JobFilters): Record<string, string | number | null> {
  return Object.fromEntries(
    Object.entries(filters).map(([key, value]) => [key, value === "" ? null : value]),
  );
}
