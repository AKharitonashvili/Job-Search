import { Body, Controller, Get, HttpCode, Inject, Post, Req, Res, UseGuards } from "@nestjs/common";

import type { CookieOptions, Request, Response } from "express";

import { AuthOriginGuard, AuthRequest, Public } from "./auth.guard";
import { AuthService, refreshLifetime } from "./auth.service";

const cookieName = "job_search_refresh";
export function refreshCookie(request: Pick<Request, "headers">): string | undefined {
  const matches = (request.headers.cookie ?? "")
    .split(";")
    .map((part) => part.trim())
    .filter((part) => part.startsWith(`${cookieName}=`));
  return matches.length === 1 ? matches[0].slice(cookieName.length + 1) : undefined;
}

@Controller("auth")
@UseGuards(AuthOriginGuard)
export class AuthController {
  private readonly cookie: CookieOptions;
  public constructor(@Inject(AuthService) private readonly auth: AuthService) {
    const sameSite = process.env.AUTH_COOKIE_SAME_SITE ?? "lax";
    if (sameSite !== "lax" && sameSite !== "strict" && sameSite !== "none") {
      throw new Error("Invalid AUTH_COOKIE_SAME_SITE");
    }
    const secure =
      process.env.NODE_ENV === "production" || process.env.AUTH_COOKIE_SECURE === "true";
    if (sameSite === "none" && !secure) {
      throw new Error("SameSite=None requires a Secure refresh cookie");
    }
    this.cookie = { httpOnly: true, secure, sameSite, path: "/api/auth" };
  }

  @Public()
  @Post("register")
  public async register(@Body() body: unknown, @Res({ passthrough: true }) response: Response) {
    return this.send(response, await this.auth.register(body));
  }

  @Public()
  @Post("login")
  @HttpCode(200)
  public async login(@Body() body: unknown, @Res({ passthrough: true }) response: Response) {
    return this.send(response, await this.auth.login(body));
  }

  @Public()
  @Post("refresh")
  @HttpCode(200)
  public async refresh(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    try {
      return this.send(response, await this.auth.refresh(refreshCookie(request)));
    } catch (error) {
      response.clearCookie(cookieName, this.cookie);
      throw error;
    }
  }

  @Public()
  @Post("logout")
  @HttpCode(204)
  public async logout(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    await this.auth.logout(refreshCookie(request));
    response.clearCookie(cookieName, this.cookie);
  }

  @Get("me")
  public me(@Req() request: AuthRequest) {
    return request.user;
  }

  private send(response: Response, session: Awaited<ReturnType<AuthService["login"]>>) {
    const { refreshToken, ...body } = session;
    response.cookie(cookieName, refreshToken, { ...this.cookie, maxAge: refreshLifetime });
    return body;
  }
}
