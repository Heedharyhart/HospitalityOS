import { IsInt, IsOptional, IsString, Length, Max, Min } from "class-validator";

export class CreatePropertyDto {
  @IsString() @Length(2, 100) name!: string;
  @IsString() @Length(2, 2) countryCode!: string;
  @IsString() @Length(3, 3) currencyCode!: string;
  @IsString() @Length(3, 80) timeZone!: string;
  @IsOptional() @IsString() defaultLocale?: string;
}

export class CreateRoomTypeDto {
  @IsString() @Length(2, 80) name!: string;
  @IsInt() @Min(1) @Max(20) maxGuests!: number;
  @IsOptional() @IsString() description?: string;
}

export class CreateRoomDto {
  @IsString() @Length(1, 30) roomNumber!: string;
  @IsOptional() @IsString() floor?: string;
}

export class CreateRoomTypeWithRoomDto extends CreateRoomTypeDto {
  @IsString() @Length(1, 30) roomNumber!: string;
  @IsOptional() @IsString() floor?: string;
}
