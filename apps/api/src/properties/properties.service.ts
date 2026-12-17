import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class PropertiesService {
  constructor(private readonly prisma: PrismaService) {}

  listPublic() {
    return (this.prisma as any).property.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        countryCode: true,
        currencyCode: true,
        timeZone: true,
        defaultLocale: true,
      },
      orderBy: { name: "asc" },
    });
  }

  list(organisationId: string) {
    return (this.prisma as any).property.findMany({
      where: { organisationId },
      include: { _count: { select: { rooms: true, reservations: true } } },
      orderBy: { createdAt: "desc" },
    });
  }

  async create(organisationId: string, dto: any) {
    const baseSlug =
      dto.name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "property";
    const slug = `${baseSlug}-${Math.random().toString(36).slice(2, 7)}`;
    return (this.prisma as any).property.create({
      data: {
        organisationId,
        name: dto.name.trim(),
        slug,
        countryCode: dto.countryCode.toUpperCase(),
        currencyCode: dto.currencyCode.toUpperCase(),
        timeZone: dto.timeZone,
        defaultLocale: dto.defaultLocale ?? "en",
      },
    });
  }

  async createRoomType(organisationId: string, propertyId: string, dto: any) {
    await this.assertProperty(organisationId, propertyId);
    return (this.prisma as any).roomType.create({
      data: {
        propertyId,
        name: dto.name,
        maxGuests: dto.maxGuests,
        description: dto.description,
      },
    });
  }

  async createRoomTypeWithRoom(
    organisationId: string,
    propertyId: string,
    dto: any,
  ) {
    await this.assertProperty(organisationId, propertyId);
    return (this.prisma as any).$transaction(async (tx: any) => {
      const roomType = await tx.roomType.create({
        data: {
          propertyId,
          name: dto.name,
          maxGuests: dto.maxGuests,
          description: dto.description,
        },
      });
      const room = await (tx as any).room.create({
        data: {
          propertyId,
          roomTypeId: roomType.id,
          roomNumber: dto.roomNumber,
          floor: dto.floor,
        },
      });
      return { ...roomType, room };
    });
  }

  async createRoom(
    organisationId: string,
    propertyId: string,
    roomTypeId: string,
    dto: any,
  ) {
    await this.assertProperty(organisationId, propertyId);
    const roomType = await (this.prisma as any).roomType.findFirst({
      where: { id: roomTypeId, propertyId },
    });
    if (!roomType)
      throw new NotFoundException("Room type not found for this property.");
    return (this.prisma as any).room.create({
      data: {
        propertyId,
        roomTypeId,
        roomNumber: dto.roomNumber,
        floor: dto.floor,
      },
    });
  }

  async assertProperty(organisationId: string, propertyId: string) {
    const property = await (this.prisma as any).property.findFirst({
      where: { id: propertyId, organisationId },
    });
    if (!property) throw new NotFoundException("Property not found.");
    return property;
  }

  async listRoomTypes(organisationId: string, propertyId: string) {
    await this.assertProperty(organisationId, propertyId);
    return (this.prisma as any).roomType.findMany({
      where: { propertyId },
      include: { _count: { select: { rooms: true } } },
      orderBy: { name: "asc" },
    });
  }

  async listRooms(organisationId: string, propertyId: string) {
    await this.assertProperty(organisationId, propertyId);
    return (this.prisma as any).room.findMany({
      where: { propertyId },
      include: { roomType: true },
      orderBy: { roomNumber: "asc" },
    });
  }
}
