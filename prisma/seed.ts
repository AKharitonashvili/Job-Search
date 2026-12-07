import "dotenv/config";

import assert from "node:assert/strict";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../apps/api/src/generated/prisma/client.js";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  const employer = await prisma.user.upsert({
    where: { email: "demo-employer@job-search.local" },
    update: {},
    create: {
      email: "demo-employer@job-search.local",
      passwordHash: "seed-only-not-for-login",
      role: "EMPLOYER",
      employerProfile: { create: { name: "Job-Search Demo Hiring" } },
    },
  });

  await prisma.job.upsert({
    where: { id: "demo-angular-engineer" },
    update: { location: "New York, NY", country: "United States", salaryCurrency: "USD" },
    create: {
      id: "demo-angular-engineer",
      title: "Angular Engineer",
      description: "Help build a modern job-search experience for candidates and employers.",
      requirements: "Angular, TypeScript, and a thoughtful approach to user experience.",
      location: "New York, NY",
      country: "United States",
      workplaceType: "HYBRID",
      employmentType: "FULL_TIME",
      experienceLevel: "MID",
      salaryMin: 5000,
      salaryMax: 8000,
      salaryCurrency: "USD",
      status: "PUBLISHED",
      postedByUserId: employer.id,
    },
  });

  const roles = [
    [
      "Frontend Engineer",
      "Build accessible Angular interfaces for growing product teams.",
      "Angular, TypeScript, accessibility",
    ],
    [
      "Backend Engineer",
      "Develop reliable APIs and data models for our core platform.",
      "NestJS, PostgreSQL, Prisma",
    ],
    [
      "Product Designer",
      "Turn customer research into clear, thoughtful product experiences.",
      "Figma, prototyping, user research",
    ],
    [
      "Marketing Specialist",
      "Create campaigns that connect useful products with the right people.",
      "Content strategy, analytics, SEO",
    ],
    [
      "Data Analyst",
      "Help teams make better decisions with actionable reporting.",
      "SQL, dashboards, data storytelling",
    ],
    [
      "QA Engineer",
      "Improve release confidence through focused automated and exploratory testing.",
      "Playwright, API testing, test planning",
    ],
    [
      "DevOps Engineer",
      "Keep our delivery pipelines and cloud infrastructure dependable.",
      "Docker, Linux, CI/CD",
    ],
    [
      "Customer Support Specialist",
      "Help customers solve problems and share their feedback with the team.",
      "Communication, troubleshooting, customer empathy",
    ],
    [
      "Product Manager",
      "Guide cross-functional teams from discovery to delivery.",
      "Roadmaps, product discovery, stakeholder communication",
    ],
    [
      "UX Researcher",
      "Understand how people work and shape better product decisions.",
      "Interviews, usability testing, research synthesis",
    ],
    [
      "Engineering Lead",
      "Support engineers and guide pragmatic architecture decisions.",
      "TypeScript, mentoring, system design",
    ],
    [
      "Operations Director",
      "Build sustainable processes that help a growing organization thrive.",
      "Leadership, operations, strategic planning",
    ],
  ] as const;
  const locations = [
    "New York, NY",
    "San Francisco, CA",
    "Austin, TX",
    "Seattle, WA",
    "Chicago, IL",
  ];
  // Retain existing record IDs so updating demo locations preserves references.
  const locationKeys = ["tbilisi", "batumi", "kutaisi", "rustavi", "zugdidi"];
  const companies = [
    "demo-moss-studio",
    "demo-orbit-labs",
    "demo-fieldwork",
    "demo-northstar",
    "demo-kindred",
  ];
  const companyNames = [
    "Moss Studio (Demo)",
    "Orbit Labs (Demo)",
    "Fieldwork (Demo)",
    "Northstar (Demo)",
    "Kindred (Demo)",
  ];
  for (const [index, id] of companies.entries()) {
    await prisma.company.upsert({
      where: { id },
      update: { location: locations[index] },
      create: {
        id,
        name: companyNames[index],
        location: locations[index],
        description: "Fictional company for local Job-Search demos.",
      },
    });
  }

  const workplaces = ["REMOTE", "HYBRID", "ONSITE"] as const;
  const employmentTypes = [
    "FULL_TIME",
    "PART_TIME",
    "CONTRACT",
    "INTERNSHIP",
    "TEMPORARY",
  ] as const;
  const levels = ["ENTRY", "JUNIOR", "MID", "SENIOR", "LEAD", "EXECUTIVE"] as const;
  const jobs = locations.flatMap((location, locationIndex) =>
    roles.map(([title, description, requirements], roleIndex) => {
      const index = locationIndex * roles.length + roleIndex;
      const salaryMin = index % 7 === 0 ? null : 1500 + (index % 12) * 700;
      return {
        id: `demo-job-${locationKeys[locationIndex]}-${title.toLowerCase().replaceAll(" ", "-")}`,
        title,
        description,
        requirements,
        location,
        country: "United States",
        workplaceType: workplaces[(roleIndex + locationIndex) % workplaces.length],
        employmentType: employmentTypes[(roleIndex + locationIndex) % employmentTypes.length],
        experienceLevel: levels[roleIndex % levels.length],
        salaryMin,
        salaryMax: salaryMin === null ? null : salaryMin + 2000,
        salaryCurrency: salaryMin === null ? null : "USD",
        status: "PUBLISHED" as const,
        postedByUserId: employer.id,
        companyId: companies[(roleIndex + locationIndex) % companies.length],
        createdAt: new Date(Date.now() - index * 60 * 60 * 1000),
      };
    }),
  );
  assert.equal(jobs.length, 60);
  assert.equal(new Set(jobs.map((job) => job.id)).size, jobs.length);
  assert.ok(jobs.every((job) => job.salaryMin === null || job.salaryMax! >= job.salaryMin));
  assert.ok(
    jobs.every(
      (job) =>
        job.country === "United States" &&
        (job.salaryCurrency === null || job.salaryCurrency === "USD"),
    ),
  );
  await prisma.$transaction(
    jobs.map((job) =>
      prisma.job.upsert({
        where: { id: job.id },
        create: job,
        update: {
          location: job.location,
          country: job.country,
          salaryCurrency: job.salaryCurrency,
        },
      }),
    ),
  );
  console.log("Seeded 60 demo jobs with US cities and USD salaries.");
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
