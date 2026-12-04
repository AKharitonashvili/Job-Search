import { Inject, Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { JobsQuery, jobsWhere } from "./jobs-query";

@Injectable()
export class JobsService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async list(query: JobsQuery) {
    const { page, limit } = query;
    const where = jobsWhere(query);

    const [jobs, total] = await Promise.all([
      this.prisma.job.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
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
