import assert from "node:assert/strict";

import { NotFoundException } from "@nestjs/common";

import type { Prisma } from "../generated/prisma/client";
import type { PrismaService } from "../prisma/prisma.service";
import { JobsService } from "./jobs.service";

async function check() {
  let query: Prisma.JobFindFirstArgs | undefined;
  let available = true;
  const createdAt = new Date("2026-12-04T00:00:00Z");
  const prisma = {
    job: {
      findFirst: async (args: Prisma.JobFindFirstArgs) => {
        query = args;
        return available
          ? {
              id: "demo-job",
              title: "Frontend Engineer",
              description: "Build accessible products.",
              requirements: "TypeScript",
              createdAt,
              closingDate: null,
              company: { name: "Demo Studio", description: "A fictional company." },
            }
          : null;
      },
    },
  } as unknown as PrismaService;
  const service = new JobsService(prisma);
  const result = await service.detail("demo-job");
  assert.equal(result.companyName, "Demo Studio");
  assert.equal(result.companyDescription, "A fictional company.");
  assert.equal(result.createdAt, createdAt.toISOString());
  assert.equal(result.closingDate, null);
  assert.equal(query?.where?.id, "demo-job");
  assert.equal(query?.where?.status, "PUBLISHED");
  assert.equal(query?.select?.postedByUserId, undefined);
  const visibility = query?.where?.OR;
  assert.ok(Array.isArray(visibility));
  assert.equal(visibility[0].closingDate, null);
  const closing = visibility[1].closingDate;
  assert.ok(
    closing &&
      typeof closing === "object" &&
      !(closing instanceof Date) &&
      closing.gte instanceof Date,
  );
  available = false;
  await assert.rejects(service.detail("missing-or-unavailable"), NotFoundException);
  console.log("Job detail visibility, response, and not-found checks passed");
}

void check().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
