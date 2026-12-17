import { Module } from "@nestjs/common";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./auth/auth.module";
import { PropertiesModule } from "./properties/properties.module";
import { ReservationsModule } from "./reservations/reservations.module";
import { HealthController } from "./health.controller";

@Module({
  imports: [PrismaModule, AuthModule, PropertiesModule, ReservationsModule],
  controllers: [HealthController],
})
export class AppModule {}
