import { Inject, Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class JobsService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async list(page: number, limit: number) {
    const where = {
      status: "PUBLISHED" as const,
      OR: [{ closingDate: null }, { closingDate: { gte: new Date() } }],
    };

    const [jobs, total] = await Promise.all([
      this.prisma.job.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          title: true,
          description: true,
          requirements: true,
          location: true,
          country: true,
          workplaceType: true,
          employmentType: true,
          experienceLevel: true,
          salaryMin: true,
          salaryMax: true,
          salaryCurrency: true,
          createdAt: true,
          closingDate: true,
          company: { select: { name: true } },
        },
      }),
      this.prisma.job.count({ where }),
    ]);

    return {
      data: jobs.map(({ company, createdAt, closingDate, ...job }) => ({
        ...job,
        companyName: company?.name ?? null,
        createdAt: createdAt.toISOString(),
        closingDate: closingDate?.toISOString() ?? null,
      })),
      pagination: { total, page, limit },
    };
  }
}
