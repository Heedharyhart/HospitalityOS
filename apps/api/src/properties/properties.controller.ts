import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { AuthGuard } from "../common/auth.guard";
import { CurrentAuth } from "../common/session.decorator";
import { PropertiesService } from "./properties.service";
import {
  CreatePropertyDto,
  CreateRoomDto,
  CreateRoomTypeDto,
  CreateRoomTypeWithRoomDto,
} from "./dto";

@Controller()
export class PropertiesController {
  constructor(private readonly properties: PropertiesService) {}

  @Get("public/properties")
  publicProperties() {
    return this.properties.listPublic();
  }

  @Get("properties")
  @UseGuards(AuthGuard)
  list(@CurrentAuth() auth: any) {
    return this.properties.list(auth.organisationId);
  }

  @Post("properties")
  @UseGuards(AuthGuard)
  create(@CurrentAuth() auth: any, @Body() dto: CreatePropertyDto) {
    return this.properties.create(auth.organisationId, dto);
  }

  @Get("properties/:propertyId/room-types")
  @UseGuards(AuthGuard)
  roomTypes(@CurrentAuth() auth: any, @Param("propertyId") propertyId: string) {
    return this.properties.listRoomTypes(auth.organisationId, propertyId);
  }

  @Post("properties/:propertyId/room-types")
  @UseGuards(AuthGuard)
  createRoomType(
    @CurrentAuth() auth: any,
    @Param("propertyId") propertyId: string,
    @Body() dto: CreateRoomTypeDto,
  ) {
    return this.properties.createRoomType(auth.organisationId, propertyId, dto);
  }

  @Post("properties/:propertyId/room-types-with-room")
  @UseGuards(AuthGuard)
  createRoomTypeWithRoom(
    @CurrentAuth() auth: any,
    @Param("propertyId") propertyId: string,
    @Body() dto: CreateRoomTypeWithRoomDto,
  ) {
    return this.properties.createRoomTypeWithRoom(
      auth.organisationId,
      propertyId,
      dto,
    );
  }

  @Get("properties/:propertyId/rooms")
  @UseGuards(AuthGuard)
  rooms(@CurrentAuth() auth: any, @Param("propertyId") propertyId: string) {
    return this.properties.listRooms(auth.organisationId, propertyId);
  }

  @Post("properties/:propertyId/room-types/:roomTypeId/rooms")
  @UseGuards(AuthGuard)
  createRoom(
    @CurrentAuth() auth: any,
    @Param("propertyId") propertyId: string,
    @Param("roomTypeId") roomTypeId: string,
    @Body() dto: CreateRoomDto,
  ) {
    return this.properties.createRoom(
      auth.organisationId,
      propertyId,
      roomTypeId,
      dto,
    );
  }
}
