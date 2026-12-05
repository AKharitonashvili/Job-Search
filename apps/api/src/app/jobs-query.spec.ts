import assert from "node:assert/strict";

import { BadRequestException } from "@nestjs/common";

import { jobsWhere, parseJobsQuery } from "./jobs-query";

assert.equal(parseJobsQuery({}).page, 1);
assert.equal(parseJobsQuery({}).limit, 20);
for (const query of [
  { page: "0" },
  { page: "1abc" },
  { page: "Infinity" },
  { limit: "51" },
  { keyword: ["one", "two"] },
  { keyword: "a".repeat(201) },
  { workplace: "INVALID" },
  { employment: "INVALID" },
  { experience: "INVALID" },
  { minSalary: "-1" },
  { minSalary: "1.5" },
  { maxSalary: "2147483648" },
  { minSalary: "200", maxSalary: "100" },
]) {
  assert.throws(() => parseJobsQuery(query), BadRequestException);
}

const now = new Date("2026-12-04T00:00:00Z");
const where = jobsWhere(
  parseJobsQuery({
    keyword: " Angular ",
    location: "Tbilisi",
    workplace: "REMOTE",
    employment: "FULL_TIME",
    experience: "SENIOR",
    minSalary: "0",
    maxSalary: "90000",
  }),
  now,
);
assert.equal(where.status, "PUBLISHED");
assert.equal(where.workplaceType, "REMOTE");
assert.equal(where.employmentType, "FULL_TIME");
assert.equal(where.experienceLevel, "SENIOR");
assert.deepEqual(where.salaryMax, { gte: 0 });
assert.deepEqual(where.salaryMin, { lte: 90000 });
assert.deepEqual(where.AND, [
  { OR: [{ closingDate: null }, { closingDate: { gte: now } }] },
  {
    OR: [
      { title: { contains: "Angular", mode: "insensitive" } },
      { description: { contains: "Angular", mode: "insensitive" } },
      { requirements: { contains: "Angular", mode: "insensitive" } },
      { company: { name: { contains: "Angular", mode: "insensitive" } } },
    ],
  },
  {
    OR: [
      { location: { contains: "Tbilisi", mode: "insensitive" } },
      { country: { contains: "Tbilisi", mode: "insensitive" } },
    ],
  },
]);
assert.ok(JSON.stringify(jobsWhere(parseJobsQuery({ keyword: "%_" }))).includes("\\\\%\\\\_"));
console.log("Jobs query validation and filtering checks passed");
