import { BadRequestException } from "@nestjs/common";

import type { Prisma } from "../generated/prisma/client";

export function parseJobsQuery(query: Record<string, unknown>) {
  const text = (key: string) => {
    const value = query[key];
    if (value === null || value === undefined || value === "") {
      return undefined;
    }
    if (typeof value !== "string" || value.length > 200) {
      throw new BadRequestException(`${key} must be a string of at most 200 characters`);
    }
    return value.trim() || undefined;
  };
  const integer = (key: string, min: number, max: number, fallback?: number) => {
    const value = query[key];
    if (value === null || value === undefined || value === "") {
      return fallback;
    }
    if (
      typeof value !== "string" ||
      !/^\d+$/.test(value) ||
      !Number.isSafeInteger(Number(value)) ||
      Number(value) < min ||
      Number(value) > max
    ) {
      throw new BadRequestException(`${key} must be an integer between ${min} and ${max}`);
    }
    return Number(value);
  };
  const choice = <T extends string>(key: string, values: T[]) => {
    const value = text(key);
    if (value === undefined) {
      return undefined;
    }
    if (!values.includes(value as T)) {
      throw new BadRequestException(`Invalid ${key}`);
    }
    return value as T;
  };
  const minSalary = integer("minSalary", 0, 2147483647);
  const maxSalary = integer("maxSalary", 0, 2147483647);
  if (minSalary !== undefined && maxSalary !== undefined && minSalary > maxSalary) {
    throw new BadRequestException("Minimum salary must not exceed maximum salary");
  }
  return {
    page: integer("page", 1, 1000000, 1)!,
    limit: integer("limit", 1, 50, 20)!,
    keyword: text("keyword"),
    location: text("location"),
    minSalary,
    maxSalary,
    workplace: choice("workplace", ["REMOTE", "HYBRID", "ONSITE"] as const),
    employment: choice("employment", [
      "FULL_TIME",
      "PART_TIME",
      "CONTRACT",
      "INTERNSHIP",
      "TEMPORARY",
    ] as const),
    experience: choice("experience", [
      "ENTRY",
      "JUNIOR",
      "MID",
      "SENIOR",
      "LEAD",
      "EXECUTIVE",
    ] as const),
  };
}

export type JobsQuery = ReturnType<typeof parseJobsQuery>;

export function jobsWhere(query: JobsQuery, now = new Date()): Prisma.JobWhereInput {
  const and: Prisma.JobWhereInput[] = [
    { OR: [{ closingDate: null }, { closingDate: { gte: now } }] },
  ];
  if (query.keyword) {
    // Treat search input as literal text rather than SQL LIKE wildcards.
    const contains = query.keyword.replace(/[\\%_]/g, "\\$&");
    and.push({
      OR: [
        { title: { contains, mode: "insensitive" } },
        { description: { contains, mode: "insensitive" } },
        { requirements: { contains, mode: "insensitive" } },
        { company: { name: { contains, mode: "insensitive" } } },
      ],
    });
  }
  if (query.location) {
    const contains = query.location.replace(/[\\%_]/g, "\\$&");
    and.push({
      OR: [
        { location: { contains, mode: "insensitive" } },
        { country: { contains, mode: "insensitive" } },
      ],
    });
  }
  return {
    status: "PUBLISHED",
    AND: and,
    workplaceType: query.workplace,
    employmentType: query.employment,
    experienceLevel: query.experience,
    ...(query.minSalary !== undefined ? { salaryMax: { gte: query.minSalary } } : {}),
    ...(query.maxSalary !== undefined ? { salaryMin: { lte: query.maxSalary } } : {}),
  };
}
