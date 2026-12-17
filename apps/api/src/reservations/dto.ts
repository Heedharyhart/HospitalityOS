import {
  IsDateString,
  IsEmail,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  Min,
  IsIn,
} from "class-validator";
import { Type } from "class-transformer";

export class SearchAvailabilityDto {
  @IsDateString() checkInDate!: string;
  @IsDateString() checkOutDate!: string;
  @Type(() => Number) @IsInt() @Min(1) @Max(20) guests!: number;
}

export class PublicAvailabilityDto extends SearchAvailabilityDto {
  @IsString() propertyId!: string;
}

export class CreateReservationDto extends SearchAvailabilityDto {
  @IsString() propertyId!: string;
  @IsString() roomId!: string;
  @IsString() @Length(1, 80) firstName!: string;
  @IsString() @Length(1, 80) lastName!: string;
  @IsEmail() email!: string;
  @IsOptional() @IsString() phone?: string;
}

export class UpdateReservationStatusDto {
  @IsString()
  @IsIn(["CONFIRMED", "CHECKED_IN", "CHECKED_OUT", "CANCELLED", "NO_SHOW"])
  status!: string;
}
