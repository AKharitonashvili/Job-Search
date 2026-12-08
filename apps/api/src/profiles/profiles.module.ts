import { Module } from "@nestjs/common";

import { PrismaModule } from "../prisma/prisma.module";
import { CompaniesController, ProfilesController } from "./profiles.controller";
import { ProfilesService } from "./profiles.service";

@Module({
  imports: [PrismaModule],
  controllers: [ProfilesController, CompaniesController],
  providers: [ProfilesService],
})
export class ProfilesModule {}
