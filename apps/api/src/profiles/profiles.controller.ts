import { Body, Controller, Get, Header, Inject, Param, Patch, Post, Req } from "@nestjs/common";

import { AuthRequest, Public, Roles } from "../auth/auth.guard";
import { ProfilesService } from "./profiles.service";

@Controller("me")
@Roles("JOB_SEEKER", "EMPLOYER")
export class ProfilesController {
  public constructor(@Inject(ProfilesService) private readonly profiles: ProfilesService) {}
  @Get("profile")
  @Header("Cache-Control", "no-store")
  public mine(@Req() request: AuthRequest) {
    return this.profiles.mine(request.user);
  }
  @Patch("profile")
  public save(@Req() request: AuthRequest, @Body() body: unknown) {
    return this.profiles.save(request.user, body);
  }
  @Get("companies")
  @Header("Cache-Control", "no-store")
  @Roles("EMPLOYER")
  public companies(@Req() request: AuthRequest) {
    return this.profiles.companies(request.user);
  }
}

@Controller("companies")
export class CompaniesController {
  public constructor(@Inject(ProfilesService) private readonly profiles: ProfilesService) {}
  @Public()
  @Get(":id")
  public company(@Param("id") id: string) {
    return this.profiles.company(id);
  }
  @Post()
  @Roles("EMPLOYER")
  public create(@Req() request: AuthRequest, @Body() body: unknown) {
    return this.profiles.createCompany(request.user, body);
  }
  @Patch(":id")
  @Roles("EMPLOYER")
  public save(@Req() request: AuthRequest, @Param("id") id: string, @Body() body: unknown) {
    return this.profiles.saveCompany(request.user, id, body);
  }
}
