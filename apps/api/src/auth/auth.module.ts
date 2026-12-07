import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { JwtModule } from "@nestjs/jwt";

import { PrismaModule } from "../prisma/prisma.module";
import { AuthController } from "./auth.controller";
import { AuthGuard, AuthOriginGuard } from "./auth.guard";
import { AuthService } from "./auth.service";

@Module({
  imports: [PrismaModule, JwtModule.register({})],
  controllers: [AuthController],
  providers: [AuthService, AuthOriginGuard, { provide: APP_GUARD, useClass: AuthGuard }],
})
export class AuthModule {}
