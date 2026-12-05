import { Controller, Get } from "@nestjs/common";

import { Public } from "../auth/auth.guard";

@Controller("health")
@Public()
export class HealthController {
  @Get()
  public check() {
    return { status: "ok", service: "job-search-api" };
  }
}
