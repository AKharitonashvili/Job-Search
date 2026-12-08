import { Module } from "@nestjs/common";

import { AuthModule } from "../auth/auth.module";
import { PrismaModule } from "../prisma/prisma.module";
import { ProfilesModule } from "../profiles/profiles.module";
import { HealthController } from "./health.controller";
import { JobsController } from "./jobs.controller";
import { JobsService } from "./jobs.service";

@Module({
  imports: [PrismaModule, AuthModule, ProfilesModule],
  controllers: [HealthController, JobsController],
  providers: [JobsService],
})
export class AppModule {}
