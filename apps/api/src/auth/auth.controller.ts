import {
  Body,
  Controller,
  Get,
  Post,
  Res,
  UseGuards,
  Req,
} from "@nestjs/common";
import { Request, Response } from "express";
import { AuthService } from "./auth.service";
import { LoginDto, RegisterDto } from "./dto";
import { AuthGuard } from "../common/auth.guard";
import { CurrentAuth, AuthenticatedRequest } from "../common/session.decorator";
import { PrismaService } from "../prisma/prisma.service";

@Controller("auth")
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly prisma: PrismaService,
  ) {}

  private cookieOptions() {
    const secure = process.env.SESSION_COOKIE_SECURE === "true";
    return {
      httpOnly: true,
      secure,
      sameSite: (secure ? "none" : "lax") as "none" | "lax",
      path: "/",
      maxAge: 1000 * 60 * 60 * 24 * 14,
    };
  }

  @Post("register")
  async register(
    @Body() dto: RegisterDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.auth.register(
      dto.email,
      dto.password,
      dto.organisationName,
    );
    response.cookie("hos_session", result.token, this.cookieOptions());
    return { user: result.user, organisation: result.organisation };
  }

  @Post("login")
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.auth.login(dto.email, dto.password);
    response.cookie("hos_session", result.token, this.cookieOptions());
    return { user: result.user, organisation: result.organisation };
  }

  @Post("logout")
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    await this.auth.logout(request.cookies?.hos_session);
    response.clearCookie("hos_session", { path: "/" });
    return { success: true };
  }

  @Get("me")
  @UseGuards(AuthGuard)
  async me(@CurrentAuth() auth: any) {
    const user = await (this.prisma as any).user.findUnique({
      where: { id: auth.userId },
      select: { id: true, email: true, firstName: true, lastName: true },
    });
    const organisation = await (this.prisma as any).organisation.findUnique({
      where: { id: auth.organisationId },
      select: { id: true, name: true, slug: true },
    });
    return { user, organisation, role: auth.roleKey };
  }
}
