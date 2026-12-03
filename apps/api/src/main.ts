import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app/app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix("api");
  app.enableCors({ origin: process.env.WEB_ORIGIN ?? "http://localhost:4200", credentials: true });
  app.enableShutdownHooks();
  await app.listen(process.env.API_PORT ?? 3000);
}

void bootstrap();
