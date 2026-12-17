import { IsEmail, IsString, Length, MinLength } from "class-validator";

export class RegisterDto {
  @IsEmail() email!: string;
  @IsString() @MinLength(10) password!: string;
  @IsString() @Length(2, 100) organisationName!: string;
}

export class LoginDto {
  @IsEmail() email!: string;
  @IsString() @MinLength(10) password!: string;
}
