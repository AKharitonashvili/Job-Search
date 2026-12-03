import { Controller, Get, Inject, Query } from "@nestjs/common";
import { JobsService } from "./jobs.service";

@Controller("jobs")
export class JobsController {
  constructor(@Inject(JobsService) private readonly jobs: JobsService) {}

  @Get()
  list(@Query("page") pageParam?: string, @Query("limit") limitParam?: string) {
    const page = Math.max(1, Number.parseInt(pageParam ?? "1", 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(limitParam ?? "20", 10) || 20));

    return this.jobs.list(page, limit);
  }
}
