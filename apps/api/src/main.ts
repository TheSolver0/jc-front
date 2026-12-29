import "reflect-metadata";
import { ValidationPipe, Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger";
import { CatalogModule } from "./modules/catalog";
import { config } from "./config";
async function start() {
  const { origin, port } = config();
  const app = await NestFactory.create(CatalogModule);
  app.setGlobalPrefix("api/v1");
  app.enableCors({
    origin: [
      origin,
      new URL(process.env.GAME_ORIGIN ?? "http://localhost:5173").origin,
    ],
  });
  app.enableShutdownHooks();
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  const doc = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle("Division Chiffre")
      .setVersion("1")
      .addBearerAuth()
      .build(),
  );
  SwaggerModule.setup("api/docs", app, doc);
  await app.listen(port);
  Logger.log("API v1 sur " + port);
}
void start();
