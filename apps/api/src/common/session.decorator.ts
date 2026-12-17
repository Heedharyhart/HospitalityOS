import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import { Request } from "express";

export type AuthenticatedRequest = Request & {
  auth?: {
    userId: string;
    organisationId: string;
    membershipId: string;
    roleKey: string;
  };
};

export const CurrentAuth = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    return request.auth;
  },
);
