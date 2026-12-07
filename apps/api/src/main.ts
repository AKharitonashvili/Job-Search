import "reflect-metadata";

import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";

import type { NextFunction, Request, Response } from "express";
import { rateLimit } from "express-rate-limit";

import { AppModule } from "./app/app.module";
import { PrismaService } from "./prisma/prisma.service";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix("api");
  app.enableCors({ origin: process.env.WEB_ORIGIN ?? "http://localhost:4200", credentials: true });
  app.enableShutdownHooks();

  const prisma = app.get(PrismaService);
  const logger = new Logger("RequestLogger");
  app.use((request: Request, response: Response, next: NextFunction) => {
    const endpoint = `${request.method} ${request.path}`;

    response.on("finish", () => {
      void prisma.apiLog
        .create({
          data: {
            endpoint,
            message: response.statusCode >= 400 ? "Request failed" : "Request completed",
            statusCode: response.statusCode,
          },
        })
        .catch(() => logger.error(`Could not persist request log for ${endpoint}`));
    });

    next();
  });

  app.use("/api/auth", (_request: Request, response: Response, next: NextFunction) => {
    response.setHeader("Cache-Control", "no-store");
    next();
  });
  app.use(
    "/api/auth",
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 60,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      message: { message: "Too many authentication requests. Please try again later." },
    }),
  );

  await app.listen(process.env.API_PORT ?? 3000);
}

void bootstrap();
