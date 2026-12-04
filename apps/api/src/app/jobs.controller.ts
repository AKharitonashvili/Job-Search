import { Controller, Get, Inject, Query } from "@nestjs/common";
import { JobsService } from "./jobs.service";
import { parseJobsQuery } from "./jobs-query";

@Controller("jobs")
export class JobsController {
  constructor(@Inject(JobsService) private readonly jobs: JobsService) {}

  @Get()
  list(@Query() query: Record<string, unknown>) {
    return this.jobs.list(parseJobsQuery(query));
  }
}
