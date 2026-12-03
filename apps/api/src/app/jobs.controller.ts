import { Controller, Get, Query } from "@nestjs/common";

@Controller("jobs")
export class JobsController {
  @Get()
  list(@Query("page") pageParam?: string, @Query("limit") limitParam?: string) {
    const page = Math.max(1, Number.parseInt(pageParam ?? "1", 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(limitParam ?? "20", 10) || 20));

    return { data: [], pagination: { total: 0, page, limit } };
  }
}
