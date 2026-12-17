import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { createHash, randomBytes } from "node:crypto";
import * as bcrypt from "bcryptjs";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  private get db(): any {
    return this.prisma;
  }

  async register(email: string, password: string, organisationName: string) {
    const normalizedEmail = email.trim().toLowerCase();
    if (
      await this.db.user.findUnique({ where: { email: normalizedEmail } })
    ) {
      throw new ConflictException("An account with this email already exists.");
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const baseSlug =
      organisationName
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "organisation";
    const slug = `${baseSlug}-${randomBytes(3).toString("hex")}`;
    let user;
    try {
      user = await this.db.user.create({
        data: {
          email: normalizedEmail,
          passwordHash,
          memberships: {
            create: {
              roleKey: "OWNER",
              organisation: { create: { name: organisationName.trim(), slug } },
            },
          },
        },
        include: { memberships: { include: { organisation: true }, take: 1 } },
      });
    } catch (error: any) {
      if (error?.code === "P2002")
        throw new ConflictException("An account with this email already exists.");
      throw error;
    }
    const token = randomBytes(32).toString("base64url");
    const session = await this.db.session.create({
      data: {
        userId: user.id,
        tokenHash: createHash("sha256").update(token).digest("hex"),
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 14),
      },
    });
    return {
      token,
      sessionId: session.id,
      user: { id: user.id, email: user.email },
      organisation: user.memberships[0].organisation,
    };
  }

  async login(email: string, password: string) {
    const user = await this.db.user.findUnique({
      where: { email: email.trim().toLowerCase() },
      include: {
        memberships: {
          where: { status: "ACTIVE" },
          include: { organisation: true },
          take: 1,
        },
      },
    });
    if (
      !user ||
      !(await bcrypt.compare(password, user.passwordHash)) ||
      !user.memberships[0]
    ) {
      throw new UnauthorizedException("Email or password is incorrect.");
    }
    const token = randomBytes(32).toString("base64url");
    const session = await this.db.session.create({
      data: {
        userId: user.id,
        tokenHash: createHash("sha256").update(token).digest("hex"),
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 14),
      },
    });
    return {
      token,
      sessionId: session.id,
      user: { id: user.id, email: user.email },
      organisation: user.memberships[0].organisation,
    };
  }

  async logout(token?: string) {
    if (token) {
      const tokenHash = createHash("sha256").update(token).digest("hex");
      await this.db.session.deleteMany({ where: { tokenHash } });
    }
    return { success: true };
  }
}
