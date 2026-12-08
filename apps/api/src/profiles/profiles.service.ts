import { ForbiddenException, Inject, Injectable, NotFoundException } from "@nestjs/common";

import type { MyProfile } from "@job-search/shared-types";

import type { AuthUser } from "../auth/auth.service";
import { PrismaService } from "../prisma/prisma.service";
import { companyInput, profileInput } from "./profile-input";

const candidateSelect = {
  name: true,
  location: true,
  skills: true,
  experience: true,
  portfolioUrl: true,
  linkedinUrl: true,
} as const;
const companySelect = {
  id: true,
  name: true,
  description: true,
  website: true,
  location: true,
} as const;

@Injectable()
export class ProfilesService {
  public constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  public async mine(user: AuthUser): Promise<MyProfile> {
    if (user.role === "JOB_SEEKER") {
      const profile = await this.prisma.candidateProfile.findUnique({
        where: { userId: user.id },
        select: candidateSelect,
      });
      return {
        role: user.role,
        profile: profile ?? {
          name: user.name,
          location: null,
          skills: [],
          experience: null,
          portfolioUrl: null,
          linkedinUrl: null,
        },
      };
    }
    if (user.role !== "EMPLOYER") {
      throw new ForbiddenException();
    }
    const profile = await this.prisma.employerProfile.findUnique({
      where: { userId: user.id },
      select: { name: true },
    });
    return { role: user.role, profile: profile ?? { name: user.name } };
  }

  public async save(user: AuthUser, body: unknown): Promise<MyProfile> {
    if (user.role !== "JOB_SEEKER" && user.role !== "EMPLOYER") {
      throw new ForbiddenException();
    }
    const data = profileInput(body, user.role);
    if (user.role === "JOB_SEEKER") {
      const profile = await this.prisma.candidateProfile.upsert({
        where: { userId: user.id },
        update: data,
        create: { ...data, name: data.name ?? user.name, userId: user.id },
        select: candidateSelect,
      });
      return { role: user.role, profile };
    }
    const profile = await this.prisma.employerProfile.upsert({
      where: { userId: user.id },
      update: { name: data.name },
      create: { name: data.name ?? user.name, userId: user.id },
      select: { name: true },
    });
    return { role: user.role, profile };
  }

  public async companies(user: AuthUser) {
    this.employer(user);
    const memberships = await this.prisma.companyMember.findMany({
      where: { userId: user.id },
      orderBy: { companyId: "asc" },
      select: { role: true, company: { select: companySelect } },
    });
    return memberships.map(({ role, company }) => ({ ...company, membershipRole: role }));
  }

  public async company(id: string) {
    const company = await this.prisma.company.findUnique({ where: { id }, select: companySelect });
    if (!company) {
      throw new NotFoundException("Company not found");
    }
    return company;
  }

  public async createCompany(user: AuthUser, body: unknown) {
    this.employer(user);
    const data = companyInput(body, true);
    return this.prisma.company.create({
      data: { ...data, name: data.name!, members: { create: { userId: user.id, role: "OWNER" } } },
      select: companySelect,
    });
  }

  public async saveCompany(user: AuthUser, id: string, body: unknown) {
    this.employer(user);
    const data = companyInput(body, false);
    try {
      return await this.prisma.company.update({
        where: { id, members: { some: { userId: user.id, role: "OWNER" } } },
        data,
        select: companySelect,
      });
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "P2025") {
        throw new NotFoundException("Company not found or you are not its owner");
      }
      throw error;
    }
  }

  private employer(user: AuthUser): void {
    if (user.role !== "EMPLOYER") {
      throw new ForbiddenException("An employer account is required");
    }
  }
}
