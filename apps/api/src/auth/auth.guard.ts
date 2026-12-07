import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  SetMetadata,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";

import type { Request } from "express";

import { AuthService, AuthUser } from "./auth.service";

export const Public = () => SetMetadata("auth.public", true);
export const Roles = (...roles: AuthUser["role"][]) => SetMetadata("auth.roles", roles);
export type AuthRequest = Request & { user: AuthUser };

@Injectable()
export class AuthGuard implements CanActivate {
  public constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(AuthService) private readonly auth: AuthService,
  ) {}
  public async canActivate(context: ExecutionContext) {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>("auth.public", targets)) {
      return true;
    }
    const request = context.switchToHttp().getRequest<AuthRequest>();
    request.user = await this.auth.authenticate(request.headers.authorization);
    const roles = this.reflector.getAllAndOverride<AuthUser["role"][]>("auth.roles", targets);
    if (roles && !roles.includes(request.user.role)) {
      throw new ForbiddenException("You do not have permission to perform this action");
    }
    return true;
  }
}

@Injectable()
export class AuthOriginGuard implements CanActivate {
  public canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<Request>();
    if (request.method === "GET") {
      return true;
    }
    if (
      request.headers.origin !== (process.env.WEB_ORIGIN ?? "http://localhost:4200") ||
      !request.is("application/json")
    ) {
      throw new ForbiddenException(
        "Authentication requests must be JSON from the configured frontend origin",
      );
    }
    return true;
  }
}
