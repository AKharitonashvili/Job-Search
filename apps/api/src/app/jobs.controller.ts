import { Controller, Get, Inject, Param, Query } from "@nestjs/common";
import { JobsService } from "./jobs.service";
import { parseJobsQuery } from "./jobs-query";

@Controller("jobs")
export class JobsController {
  constructor(@Inject(JobsService) private readonly jobs: JobsService) {}

  @Get(":id")
  detail(@Param("id") id: string) {
    return this.jobs.detail(id);
  }

  @Get()
  list(@Query() query: Record<string, unknown>) {
    return this.jobs.list(parseJobsQuery(query));
  }
}
