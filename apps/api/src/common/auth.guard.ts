import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { createHash } from "node:crypto";
import { Request } from "express";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<Request & { auth?: any }>();
    const token = request.cookies?.hos_session;
    if (!token || typeof token !== "string")
      throw new UnauthorizedException("Please sign in.");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const session = await (this.prisma as any).session.findFirst({
      where: { tokenHash, expiresAt: { gt: new Date() } },
      include: {
        user: {
          include: {
            memberships: {
              where: { status: "ACTIVE" },
              orderBy: { createdAt: "asc" },
              take: 1,
            },
          },
        },
      },
    });
    const membership = session?.user.memberships[0];
    if (!session || !membership)
      throw new UnauthorizedException("Your session is invalid or expired.");
    request.auth = {
      userId: session.userId,
      organisationId: membership.organisationId,
      membershipId: membership.id,
      roleKey: membership.roleKey,
    };
    await (this.prisma as any).session.update({
      where: { id: session.id },
      data: { lastSeenAt: new Date() },
    });
    return true;
  }
}
