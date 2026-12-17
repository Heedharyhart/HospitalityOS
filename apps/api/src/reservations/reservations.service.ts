import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { randomBytes } from "node:crypto";
import { PrismaService } from "../prisma/prisma.service";

interface DateRange {
  checkIn: Date;
  checkOut: Date;
}

interface CreateReservationDto {
  propertyId: string;
  roomId: string;
  guests: number;
  checkInDate: string;
  checkOutDate: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}

interface SerializedRoomAllocation {
  nightlyRateMinor: string;
}

interface ReservationStatusUpdate {
  id: string;
  status:
    | "PENDING"
    | "CONFIRMED"
    | "CHECKED_IN"
    | "CHECKED_OUT"
    | "CANCELLED"
    | "NO_SHOW"
    | "DRAFT";
  subtotalMinor: bigint;
  taxMinor: bigint;
  totalMinor: bigint;
}

@Injectable()
export class ReservationsService {
  constructor(private readonly prisma: PrismaService) {}

  private validateDates(start: string, end: string) {
    const datePattern = /^\d{4}-\d{2}-\d{2}$/;
    if (!datePattern.test(start) || !datePattern.test(end)) {
      throw new BadRequestException("Dates must use YYYY-MM-DD format.");
    }
    const checkIn = new Date(`${start}T00:00:00.000Z`);
    const checkOut = new Date(`${end}T00:00:00.000Z`);
    const isValidCalendarDate = (date: Date, value: string) =>
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value;
    if (
      !isValidCalendarDate(checkIn, start) ||
      !isValidCalendarDate(checkOut, end)
    ) {
      throw new BadRequestException("Dates must be valid calendar dates.");
    }
    if (checkOut <= checkIn) {
      throw new BadRequestException("Check-out must be after check-in.");
    }
    return { checkIn, checkOut };
  }

  async availability(
    propertyId: string,
    start: string,
    end: string,
    guests: number,
  ) {
    const { checkIn, checkOut } = this.validateDates(start, end);
    const property = await (this.prisma as any).property.findUnique({
      where: { id: propertyId },
    });
    if (!property) throw new NotFoundException("Property not found.");
    return (this.prisma as any).room.findMany({
      where: {
        propertyId,
        isActive: true,
        roomType: { maxGuests: { gte: guests } },
        allocations: {
          none: {
            reservation: {
              status: { in: ["PENDING", "CONFIRMED", "CHECKED_IN"] },
              checkInDate: { lt: checkOut },
              checkOutDate: { gt: checkIn },
            },
          },
        },
      },
      include: { roomType: true },
      orderBy: { roomNumber: "asc" },
    });
  }

  async create(dto: any) {
    const { checkIn, checkOut } = this.validateDates(
      dto.checkInDate,
      dto.checkOutDate,
    );
    const property = await (this.prisma as any).property.findUnique({
      where: { id: dto.propertyId },
    });
    if (!property) throw new NotFoundException("Property not found.");
    const room = await (this.prisma as any).room.findFirst({
      where: {
        id: dto.roomId,
        propertyId: dto.propertyId,
        isActive: true,
        roomType: { maxGuests: { gte: dto.guests } },
      },
    });
    if (!room) throw new NotFoundException("Selected room is unavailable.");
    try {
      return await (this.prisma as any).$transaction(
        async (tx: any) => {
          const conflicting = await tx.reservationRoom.findFirst({
            where: {
              roomId: dto.roomId,
              reservation: {
                status: { in: ["PENDING", "CONFIRMED", "CHECKED_IN"] },
                checkInDate: { lt: checkOut },
                checkOutDate: { gt: checkIn },
              },
            },
          });
          if (conflicting)
            throw new ConflictException(
              "This room has just been booked. Please search again.",
            );
          const guest = await tx.guest.create({
            data: {
              propertyId: dto.propertyId,
              firstName: dto.firstName.trim(),
              lastName: dto.lastName.trim(),
              email: dto.email.trim().toLowerCase(),
              phone: dto.phone,
            },
          });
          const reference = `HOS-${randomBytes(6).toString("hex").toUpperCase()}`;
          const reservation = await tx.reservation.create({
            data: {
              propertyId: dto.propertyId,
              reference,
              status: "PENDING",
              checkInDate: checkIn,
              checkOutDate: checkOut,
              guestCount: dto.guests,
              currencyCode: property.currencyCode,
              subtotalMinor: BigInt(0),
              taxMinor: BigInt(0),
              totalMinor: BigInt(0),
              rooms: {
                create: { roomId: room.id, nightlyRateMinor: BigInt(0) },
              },
              guests: { create: { guestId: guest.id, isPrimary: true } },
            },
            include: {
              rooms: { include: { room: { include: { roomType: true } } } },
              guests: { include: { guest: true } },
              property: true,
            },
          });
          return {
            ...reservation,
            subtotalMinor: reservation.subtotalMinor.toString(),
            taxMinor: reservation.taxMinor.toString(),
            totalMinor: reservation.totalMinor.toString(),
            rooms: reservation.rooms.map((item: { nightlyRateMinor: bigint }) => ({
              ...item,
              nightlyRateMinor: item.nightlyRateMinor.toString(),
            })),
          };
        },
        { isolationLevel: "Serializable" },
      );
    } catch (error: any) {
      if (error?.code === "P2034" || error?.code === "P2004")
        throw new ConflictException(
          "Availability changed while booking. Please search again.",
        );
      throw error;
    }
  }

  async listForOrganisation(organisationId: string) {
    const properties = await (this.prisma as any).property.findMany({
      where: { organisationId },
      select: { id: true },
    });
    const propertyIds = properties.map((p: { id: string }) => p.id);
    const reservations = await (this.prisma as any).reservation.findMany({
      where: { propertyId: { in: propertyIds } },
      include: {
        property: { select: { name: true } },
        rooms: { include: { room: { include: { roomType: true } } } },
        guests: { include: { guest: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return reservations.map((item: any) => ({
      ...item,
      subtotalMinor: item.subtotalMinor.toString(),
      taxMinor: item.taxMinor.toString(),
      totalMinor: item.totalMinor.toString(),
      rooms: item.rooms.map((room: any) => ({
        ...room,
        nightlyRateMinor: room.nightlyRateMinor.toString(),
      })),
    }));
  }

  async updateStatus(
    organisationId: string,
    reservationId: string,
    status: string,
  ) {
    const allowed = [
      "CONFIRMED",
      "CHECKED_IN",
      "CHECKED_OUT",
      "CANCELLED",
      "NO_SHOW",
    ];
    if (!allowed.includes(status))
      throw new BadRequestException("Unsupported reservation status.");
    const reservation = await (this.prisma as any).reservation.findFirst({
      where: { id: reservationId, property: { organisationId } },
    });
    if (!reservation) throw new NotFoundException("Reservation not found.");
    const transitions: Record<string, string[]> = {
      PENDING: ["CONFIRMED", "CANCELLED"],
      CONFIRMED: ["CHECKED_IN", "CANCELLED", "NO_SHOW"],
      CHECKED_IN: ["CHECKED_OUT"],
      CHECKED_OUT: [],
      CANCELLED: [],
      NO_SHOW: [],
      DRAFT: ["CONFIRMED", "CANCELLED"],
    };
    if (!transitions[reservation.status]?.includes(status))
      throw new BadRequestException(
        `Cannot change reservation from ${reservation.status} to ${status}.`,
      );
    const updated = await (this.prisma as any).reservation.update({
      where: { id: reservationId },
      data: { status: status as any },
    });
    return {
      ...updated,
      subtotalMinor: updated.subtotalMinor.toString(),
      taxMinor: updated.taxMinor.toString(),
      totalMinor: updated.totalMinor.toString(),
    };
  }
}
