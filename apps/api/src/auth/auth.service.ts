import { createHmac, randomBytes, randomUUID } from "node:crypto";

import { ConflictException, Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";

import { compare, hash } from "bcryptjs";

import type { Prisma } from "../generated/prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { credentials, registration } from "./auth-input";

export const userSelect = {
  id: true,
  email: true,
  role: true,
  status: true,
  candidateProfile: { select: { name: true } },
  employerProfile: { select: { name: true } },
} as const;
type Account = Prisma.UserGetPayload<{ select: typeof userSelect }>;
export type AuthUser = { id: string; email: string; role: Account["role"]; name: string };
const identity = (user: Account): AuthUser => ({
  id: user.id,
  email: user.email,
  role: user.role,
  name: user.candidateProfile?.name ?? user.employerProfile?.name ?? "",
});
export const refreshLifetime = 30 * 24 * 60 * 60 * 1000;

@Injectable()
export class AuthService {
  private readonly accessSecret: string;
  private readonly refreshSecret: string;
  // Use an equal-cost comparison even when the email does not exist.
  private readonly dummyHash = hash(randomBytes(32).toString("hex"), 12);

  public constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(JwtService) private readonly jwt: JwtService,
  ) {
    this.accessSecret = this.secret("JWT_ACCESS_SECRET");
    this.refreshSecret = this.secret("JWT_REFRESH_SECRET");
    if (this.accessSecret === this.refreshSecret) {
      throw new Error("JWT secrets must be different");
    }
  }

  public async register(body: unknown) {
    const input = registration(body);
    const passwordHash = await hash(input.password, 12);
    try {
      return await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            email: input.email,
            passwordHash,
            role: input.role,
            ...(input.role === "JOB_SEEKER"
              ? { candidateProfile: { create: { name: input.name } } }
              : { employerProfile: { create: { name: input.name } } }),
          },
          select: userSelect,
        });
        return this.session(tx, user);
      });
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
        throw new ConflictException("An account with that email already exists");
      }
      throw error;
    }
  }

  public async login(body: unknown) {
    const input = credentials(body);
    const user = await this.prisma.user.findUnique({
      where: { email: input.email },
      select: { ...userSelect, passwordHash: true },
    });
    const valid = await compare(input.password, user?.passwordHash ?? (await this.dummyHash));
    if (!user || !valid || user.status !== "ACTIVE") {
      throw new UnauthorizedException("Invalid email or password");
    }
    return this.prisma.$transaction((tx) => this.session(tx, user));
  }

  public async refresh(token: string | undefined) {
    if (!token || !/^[A-Za-z0-9_-]{64}$/.test(token)) {
      throw new UnauthorizedException("Session expired. Please sign in again.");
    }
    const result = await this.prisma.$transaction(async (tx) => {
      const stored = await tx.refreshToken.findUnique({
        where: { tokenHash: this.tokenHash(token) },
        include: { user: { select: userSelect } },
      });
      if (!stored || stored.expiresAt <= new Date() || stored.user.status !== "ACTIVE") {
        return null;
      }
      if (stored.revokedAt) {
        await tx.refreshToken.updateMany({
          where: { userId: stored.userId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
        return null;
      }
      const claimed = await tx.refreshToken.updateMany({
        where: { id: stored.id, revokedAt: null, expiresAt: { gt: new Date() } },
        data: { revokedAt: new Date() },
      });
      if (claimed.count !== 1) {
        return null;
      }
      return this.session(tx, stored.user);
    });
    if (!result) {
      throw new UnauthorizedException("Session expired. Please sign in again.");
    }
    return result;
  }

  public async logout(token: string | undefined) {
    if (token) {
      await this.prisma.refreshToken.updateMany({
        where: { tokenHash: this.tokenHash(token), revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
  }

  public async authenticate(authorization: string | undefined): Promise<AuthUser> {
    if (!authorization?.startsWith("Bearer ")) {
      throw new UnauthorizedException();
    }
    let claims: { sub?: string; sid?: string };
    try {
      claims = await this.jwt.verifyAsync(authorization.slice(7), {
        secret: this.accessSecret,
        algorithms: ["HS256"],
        issuer: "job-search-api",
        audience: "job-search-web",
      });
    } catch {
      throw new UnauthorizedException();
    }
    if (typeof claims.sub !== "string" || typeof claims.sid !== "string") {
      throw new UnauthorizedException();
    }
    const session = await this.prisma.refreshToken.findFirst({
      where: {
        id: claims.sid,
        userId: claims.sub,
        revokedAt: null,
        expiresAt: { gt: new Date() },
        user: { status: "ACTIVE" },
      },
      select: { user: { select: userSelect } },
    });
    if (!session) {
      throw new UnauthorizedException();
    }
    return identity(session.user);
  }

  private secret(name: string): string {
    const value = process.env[name];
    if (!value || value.length < 32 || value.startsWith("replace-with")) {
      throw new Error(`${name} must be a private secret of at least 32 characters`);
    }
    return value;
  }

  private tokenHash(token: string): string {
    return createHmac("sha256", this.refreshSecret).update(token).digest("hex");
  }

  private async session(tx: Prisma.TransactionClient, user: Account) {
    const refreshToken = randomBytes(48).toString("base64url");
    const session = await tx.refreshToken.create({
      data: {
        id: randomUUID(),
        userId: user.id,
        tokenHash: this.tokenHash(refreshToken),
        expiresAt: new Date(Date.now() + refreshLifetime),
      },
    });
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, sid: session.id },
      {
        secret: this.accessSecret,
        algorithm: "HS256",
        expiresIn: "15m",
        issuer: "job-search-api",
        audience: "job-search-web",
      },
    );
    return { accessToken, user: identity(user), refreshToken };
  }
}
