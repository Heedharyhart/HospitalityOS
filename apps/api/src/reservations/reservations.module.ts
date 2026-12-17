import { Module } from "@nestjs/common";
import { ReservationsController } from "./reservations.controller";
import { ReservationsService } from "./reservations.service";
import { AuthGuard } from "../common/auth.guard";

@Module({
  controllers: [ReservationsController],
  providers: [ReservationsService, AuthGuard],
})
export class ReservationsModule {}
