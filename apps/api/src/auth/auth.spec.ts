import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { after, before, describe, mock, test } from "node:test";

import {
  BadRequestException,
  ConflictException,
  type ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";

import { compare, hash } from "bcryptjs";

import type { Prisma } from "../generated/prisma/client";
import type { PrismaService } from "../prisma/prisma.service";
import { refreshCookie } from "./auth.controller";
import { AuthGuard, AuthOriginGuard, Public, Roles } from "./auth.guard";
import type { userSelect } from "./auth.service";
import { AuthService } from "./auth.service";
import { credentials, registration } from "./auth-input";

const input = {
  name: "Ada",
  email: " Ada@Example.com ",
  password: "StrongPassword123!",
  role: "JOB_SEEKER",
};
const refreshToken = "r".repeat(64);
const accessSecret = "test-access-secret-".repeat(4);
const refreshSecret = "test-refresh-secret-".repeat(4);
const tokenHash = createHmac("sha256", refreshSecret).update(refreshToken).digest("hex");
type User = Prisma.UserGetPayload<{ select: typeof userSelect }> & { passwordHash: string };
let passwordHash: string;

function setup(role: "JOB_SEEKER" | "EMPLOYER" = "JOB_SEEKER") {
  const user: User = {
    id: "user-1",
    email: "ada@example.com",
    passwordHash,
    role,
    status: "ACTIVE",
    candidateProfile: role === "JOB_SEEKER" ? { name: "Ada" } : null,
    employerProfile: role === "EMPLOYER" ? { name: "Ada" } : null,
  };
  const stored = {
    id: "session-1",
    userId: user.id,
    tokenHash,
    expiresAt: new Date(Date.now() + 60000),
    revokedAt: null as Date | null,
    user,
  };
  const db = {
    user: {
      create: mock.fn<(query: Prisma.UserCreateArgs) => Promise<User>>(async () => user),
      findUnique: mock.fn<(query: Prisma.UserFindUniqueArgs) => Promise<User | null>>(
        async () => user,
      ),
    },
    refreshToken: {
      create: mock.fn<(query: Prisma.RefreshTokenCreateArgs) => Promise<typeof stored>>(
        async () => stored,
      ),
      findUnique: mock.fn<
        (query: Prisma.RefreshTokenFindUniqueArgs) => Promise<typeof stored | null>
      >(async () => stored),
      findFirst: mock.fn<
        (query: Prisma.RefreshTokenFindFirstArgs) => Promise<{ user: User } | null>
      >(async () => ({ user })),
      updateMany: mock.fn<(query: Prisma.RefreshTokenUpdateManyArgs) => Promise<{ count: number }>>(
        async () => ({ count: 1 }),
      ),
    },
  };
  const prisma = {
    ...db,
    $transaction: async (operation: (tx: typeof db) => unknown) => operation(db),
  } as unknown as PrismaService;
  return { service: new AuthService(prisma, new JwtService()), db, user, stored };
}

void describe("Authentication", { concurrency: false }, () => {
  const originalAccessSecret = process.env.JWT_ACCESS_SECRET;
  const originalRefreshSecret = process.env.JWT_REFRESH_SECRET;
  before(async () => {
    process.env.JWT_ACCESS_SECRET = accessSecret;
    process.env.JWT_REFRESH_SECRET = refreshSecret;
    passwordHash = await hash(input.password, 12);
  });
  after(() => {
    if (originalAccessSecret === undefined) {
      delete process.env.JWT_ACCESS_SECRET;
    } else {
      process.env.JWT_ACCESS_SECRET = originalAccessSecret;
    }
    if (originalRefreshSecret === undefined) {
      delete process.env.JWT_REFRESH_SECRET;
    } else {
      process.env.JWT_REFRESH_SECRET = originalRefreshSecret;
    }
  });

  void test("normalizes emails and rejects invalid registration input and admin roles", () => {
    assert.equal(credentials(input).email, "ada@example.com");
    for (const body of [
      null,
      {},
      { ...input, role: "ADMIN" },
      { ...input, password: "short" },
      { ...input, password: "\u{1F600}".repeat(19) },
      { ...input, name: " " },
    ]) {
      assert.throws(() => registration(body), BadRequestException);
    }
  });

  for (const role of ["JOB_SEEKER", "EMPLOYER"] as const) {
    void test(`registers a ${role} with a profile and hashed credentials`, async () => {
      const { service, db } = setup(role);
      const session = await service.register({ ...input, role });
      const data = db.user.create.mock.calls[0].arguments[0].data;
      assert.equal(data.email, "ada@example.com");
      assert.equal(await compare(input.password, data.passwordHash), true);
      assert.notEqual(data.passwordHash, input.password);
      assert.deepEqual(role === "JOB_SEEKER" ? data.candidateProfile : data.employerProfile, {
        create: { name: "Ada" },
      });
      assert.deepEqual(session.user, { id: "user-1", email: "ada@example.com", name: "Ada", role });
      assert.notEqual(
        db.refreshToken.create.mock.calls[0].arguments[0].data.tokenHash,
        session.refreshToken,
      );
    });
  }

  void test("reports duplicate email addresses", async () => {
    const { service, db } = setup();
    db.user.create.mock.mockImplementation(async () => {
      throw Object.assign(new Error("Duplicate email"), { code: "P2002" });
    });
    await assert.rejects(service.register(input), ConflictException);
  });

  void test("accepts valid login and rejects wrong passwords, missing users, and suspended users", async () => {
    const { service, db, user } = setup();
    assert.equal((await service.login(input)).user.id, user.id);
    await assert.rejects(
      service.login({ ...input, password: "WrongPassword123!" }),
      UnauthorizedException,
    );
    db.user.findUnique.mock.mockImplementation(async () => null);
    await assert.rejects(service.login(input), UnauthorizedException);
    db.user.findUnique.mock.mockImplementation(async () => ({ ...user, status: "SUSPENDED" }));
    await assert.rejects(service.login(input), UnauthorizedException);
  });

  void test("atomically claims a refresh token before issuing its replacement", async () => {
    const { service, db, stored } = setup();
    const rotated = await service.refresh(refreshToken);
    assert.notEqual(rotated.refreshToken, refreshToken);
    assert.deepEqual(db.refreshToken.findUnique.mock.calls[0].arguments[0].where, { tokenHash });
    const claim = db.refreshToken.updateMany.mock.calls[0].arguments[0];
    assert.equal(claim.where?.id, stored.id);
    assert.equal(claim.where?.revokedAt, null);
    assert.ok(claim.data.revokedAt instanceof Date);
    assert.equal(db.refreshToken.create.mock.callCount(), 1);
    db.refreshToken.updateMany.mock.mockImplementation(async () => ({ count: 0 }));
    await assert.rejects(service.refresh(refreshToken), UnauthorizedException);
    assert.equal(db.refreshToken.create.mock.callCount(), 1);
  });

  void test("revokes the account's active sessions when a revoked token is reused", async () => {
    const { service, db, stored } = setup();
    stored.revokedAt = new Date();
    await assert.rejects(service.refresh(refreshToken), UnauthorizedException);
    assert.deepEqual(db.refreshToken.updateMany.mock.calls[0].arguments[0].where, {
      userId: stored.userId,
      revokedAt: null,
    });
    assert.equal(db.refreshToken.create.mock.callCount(), 0);
  });

  void test("rejects expired, missing, malformed, and suspended-account refresh tokens", async () => {
    const { service, db, stored, user } = setup();
    stored.expiresAt = new Date(0);
    await assert.rejects(service.refresh(refreshToken), UnauthorizedException);
    stored.expiresAt = new Date(Date.now() + 60000);
    user.status = "SUSPENDED";
    await assert.rejects(service.refresh(refreshToken), UnauthorizedException);
    db.refreshToken.findUnique.mock.mockImplementation(async () => null);
    for (const token of [refreshToken, undefined, "malformed"]) {
      await assert.rejects(service.refresh(token), UnauthorizedException);
    }
    assert.equal(db.refreshToken.create.mock.callCount(), 0);
  });

  void test("logout revokes the hashed cookie token", async () => {
    const { service, db } = setup();
    await service.logout(refreshToken);
    const revoke = db.refreshToken.updateMany.mock.calls[0].arguments[0];
    assert.deepEqual(revoke.where, { tokenHash, revokedAt: null });
    assert.ok(revoke.data.revokedAt instanceof Date);
  });

  void test("verifies access JWTs and requires an active, unrevoked database session", async () => {
    const { service, db } = setup();
    const session = await service.login(input);
    assert.deepEqual(await service.authenticate(`Bearer ${session.accessToken}`), session.user);
    const where = db.refreshToken.findFirst.mock.calls[0].arguments[0].where;
    assert.equal(where?.userId, session.user.id);
    assert.equal(where?.id, "session-1");
    assert.equal(where?.revokedAt, null);
    assert.deepEqual(where?.user, { status: "ACTIVE" });
    db.refreshToken.findFirst.mock.mockImplementation(async () => null);
    await assert.rejects(
      service.authenticate(`Bearer ${session.accessToken}`),
      UnauthorizedException,
    );
    await assert.rejects(service.authenticate("Bearer invalid"), UnauthorizedException);
    await assert.rejects(service.authenticate(undefined), UnauthorizedException);
  });

  void test("enforces roles and allows explicitly public handlers", async () => {
    const { service, db } = setup();
    const session = await service.login(input);
    const handler = () => undefined;
    const request = { headers: { authorization: `Bearer ${session.accessToken}` } };
    const context = {
      getHandler: () => handler,
      getClass: () => class {},
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;
    const guard = new AuthGuard(new Reflector(), service);
    Roles("EMPLOYER")(handler);
    await assert.rejects(guard.canActivate(context), ForbiddenException);
    Roles("JOB_SEEKER")(handler);
    assert.equal(await guard.canActivate(context), true);
    Public()(handler);
    db.refreshToken.findFirst.mock.mockImplementation(async () => null);
    assert.equal(await guard.canActivate(context), true);
  });

  void test("rejects auth mutations without the frontend origin", () => {
    const request = { method: "POST", headers: {}, is: () => "application/json" };
    const context = {
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;
    assert.throws(() => new AuthOriginGuard().canActivate(context), ForbiddenException);
  });

  void test("reads a single refresh cookie and rejects ambiguous duplicate cookies", () => {
    assert.equal(refreshCookie({ headers: { cookie: "job_search_refresh=abc" } }), "abc");
    assert.equal(
      refreshCookie({ headers: { cookie: "job_search_refresh=a; job_search_refresh=b" } }),
      undefined,
    );
  });
});
