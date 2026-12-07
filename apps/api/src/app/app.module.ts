import { Module } from "@nestjs/common";

import { AuthModule } from "../auth/auth.module";
import { PrismaModule } from "../prisma/prisma.module";
import { HealthController } from "./health.controller";
import { JobsController } from "./jobs.controller";
import { JobsService } from "./jobs.service";

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [HealthController, JobsController],
  providers: [JobsService],
})
export class AppModule {}
