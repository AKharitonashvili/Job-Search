import { Module } from "@nestjs/common";
import { HealthController } from "./health.controller";
import { JobsController } from "./jobs.controller";
import { JobsService } from "./jobs.service";
import { PrismaModule } from "../prisma/prisma.module";

@Module({
  imports: [PrismaModule],
  controllers: [HealthController, JobsController],
  providers: [JobsService],
})
export class AppModule {}
