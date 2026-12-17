import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { AuthGuard } from "../common/auth.guard";
import { CurrentAuth } from "../common/session.decorator";
import {
  CreateReservationDto,
  PublicAvailabilityDto,
  UpdateReservationStatusDto,
} from "./dto";
import { ReservationsService } from "./reservations.service";

@Controller()
export class ReservationsController {
  constructor(private readonly reservations: ReservationsService) {}

  @Get("public/availability")
  availability(@Query() query: PublicAvailabilityDto) {
    return this.reservations.availability(
      query.propertyId,
      query.checkInDate,
      query.checkOutDate,
      Number(query.guests),
    );
  }

  @Post("public/reservations")
  createPublic(@Body() dto: CreateReservationDto) {
    return this.reservations.create(dto);
  }

  @Get("reservations")
  @UseGuards(AuthGuard)
  list(@CurrentAuth() auth: any) {
    return this.reservations.listForOrganisation(auth.organisationId);
  }

  @Patch("reservations/:id/status")
  @UseGuards(AuthGuard)
  updateStatus(
    @CurrentAuth() auth: any,
    @Param("id") id: string,
    @Body() body: UpdateReservationStatusDto,
  ) {
    return this.reservations.updateStatus(auth.organisationId, id, body.status);
  }
}
