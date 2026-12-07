import { Controller, Get, Inject, Param, Query } from "@nestjs/common";

import { Public } from "../auth/auth.guard";
import { JobsService } from "./jobs.service";
import { parseJobsQuery } from "./jobs-query";

@Controller("jobs")
export class JobsController {
  public constructor(@Inject(JobsService) private readonly jobs: JobsService) {}

  @Get(":id")
  @Public()
  public detail(@Param("id") id: string) {
    return this.jobs.detail(id);
  }

  @Get()
  @Public()
  public list(@Query() query: Record<string, unknown>) {
    return this.jobs.list(parseJobsQuery(query));
  }
}
