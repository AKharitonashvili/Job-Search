import assert from "node:assert/strict";

import { BadRequestException, ForbiddenException, NotFoundException } from "@nestjs/common";

import type { AuthUser } from "../auth/auth.service";
import type { Prisma } from "../generated/prisma/client";
import type { PrismaService } from "../prisma/prisma.service";
import { companyInput, profileInput } from "./profile-input";
import { ProfilesService } from "./profiles.service";

async function checks() {
  const candidate: AuthUser = {
    id: "candidate",
    email: "candidate@example.com",
    name: "Ada",
    role: "JOB_SEEKER",
  };
  const employer: AuthUser = { ...candidate, id: "employer", role: "EMPLOYER" };
  const profile = {
    name: "Ada",
    location: null,
    skills: ["Angular"],
    experience: null,
    portfolioUrl: null,
    linkedinUrl: null,
  };
  const company = {
    id: "company",
    name: "Studio",
    description: null,
    location: null,
    website: null,
  };
  for (const input of [
    null,
    [],
    {},
    { name: " " },
    { name: null },
    { userId: "other" },
    { role: "ADMIN" },
    { skills: [""] },
    { skills: Array<string>(31).fill("Angular") },
    { portfolioUrl: "javascript:alert(1)" },
    { portfolioUrl: "https://user:pass@example.com" },
    { linkedinUrl: "https://linkedin.com.evil.example" },
    { experience: "x".repeat(5001) },
  ]) {
    assert.throws(() => profileInput(input, "JOB_SEEKER"), BadRequestException);
  }
  assert.throws(() => profileInput({ skills: [] }, "EMPLOYER"), BadRequestException);
  assert.deepEqual(
    profileInput({ skills: [" Angular ", "Angular", "TypeScript"], location: " " }, "JOB_SEEKER"),
    {
      name: undefined,
      skills: ["Angular", "TypeScript"],
      location: null,
      experience: undefined,
      portfolioUrl: undefined,
      linkedinUrl: undefined,
    },
  );
  assert.equal(
    profileInput({ linkedinUrl: "https://www.linkedin.com/in/ada" }, "JOB_SEEKER").linkedinUrl,
    "https://www.linkedin.com/in/ada",
  );
  assert.throws(() => companyInput({ description: "Test" }, true), BadRequestException);
  assert.throws(() => companyInput({ name: "Studio", members: [] }, true), BadRequestException);
  assert.equal(companyInput({ website: null }, false).website, null);

  let profileQuery: Prisma.CandidateProfileUpsertArgs | undefined;
  let companyCreate: Prisma.CompanyCreateArgs | undefined;
  let companyUpdate: Prisma.CompanyUpdateArgs | undefined;
  let companyRead: Prisma.CompanyFindUniqueArgs | undefined;
  let memberships: Prisma.CompanyMemberFindManyArgs | undefined;
  let failure: unknown;
  const prisma = {
    candidateProfile: {
      upsert: async (args: Prisma.CandidateProfileUpsertArgs) => {
        profileQuery = args;
        return profile;
      },
    },
    company: {
      create: async (args: Prisma.CompanyCreateArgs) => {
        companyCreate = args;
        return company;
      },
      update: async (args: Prisma.CompanyUpdateArgs) => {
        companyUpdate = args;
        if (failure) {
          throw failure;
        }
        return company;
      },
      findUnique: async (args: Prisma.CompanyFindUniqueArgs) => {
        companyRead = args;
        return null;
      },
    },
    companyMember: {
      findMany: async (args: Prisma.CompanyMemberFindManyArgs) => {
        memberships = args;
        return [{ role: "OWNER", company }];
      },
    },
  } as unknown as PrismaService;
  const service = new ProfilesService(prisma);
  assert.deepEqual(await service.save(candidate, { skills: ["Angular"] }), {
    role: "JOB_SEEKER",
    profile,
  });
  assert.deepEqual(profileQuery?.where, { userId: candidate.id });
  assert.equal(profileQuery?.create.userId, candidate.id);
  assert.equal(profileQuery?.select?.userId, undefined);
  await assert.rejects(
    service.save({ ...candidate, role: "ADMIN" }, { name: "Admin" }),
    ForbiddenException,
  );
  await assert.rejects(service.createCompany(candidate, { name: "Studio" }), ForbiddenException);
  await service.createCompany(employer, { name: " Studio " });
  assert.deepEqual(companyCreate?.data.members, { create: { userId: employer.id, role: "OWNER" } });
  assert.equal(companyCreate?.data.name, "Studio");
  await service.saveCompany(employer, company.id, { website: null });
  assert.deepEqual(companyUpdate?.where, {
    id: company.id,
    members: { some: { userId: employer.id, role: "OWNER" } },
  });
  failure = { code: "P2025" };
  await assert.rejects(
    service.saveCompany(employer, company.id, { name: "Studio" }),
    NotFoundException,
  );
  failure = new Error("Database unavailable");
  await assert.rejects(
    service.saveCompany(employer, company.id, { name: "Studio" }),
    failure as Error,
  );
  assert.deepEqual(await service.companies(employer), [{ ...company, membershipRole: "OWNER" }]);
  assert.deepEqual(memberships?.where, { userId: employer.id });
  await assert.rejects(service.companies(candidate), ForbiddenException);
  await assert.rejects(service.company("missing"), NotFoundException);
  assert.equal(companyRead?.select?.members, undefined);
  assert.equal(companyRead?.select?.jobs, undefined);
  console.log(
    "Profile validation, actor scoping, public fields, and company ownership checks passed",
  );
}

void checks().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
