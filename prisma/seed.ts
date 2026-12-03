import "dotenv/config";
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
    update: {},
    create: {
      id: "demo-angular-engineer",
      title: "Angular Engineer",
      description: "Help build a modern job-search experience for candidates and employers.",
      requirements: "Angular, TypeScript, and a thoughtful approach to user experience.",
      location: "Tbilisi",
      workplaceType: "HYBRID",
      employmentType: "FULL_TIME",
      experienceLevel: "MID",
      salaryMin: 5000,
      salaryMax: 8000,
      salaryCurrency: "GEL",
      status: "PUBLISHED",
      postedByUserId: employer.id,
    },
  });
}

main().finally(async () => prisma.$disconnect());
