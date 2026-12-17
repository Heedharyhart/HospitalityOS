import { Module } from "@nestjs/common";
import { PropertiesController } from "./properties.controller";
import { PropertiesService } from "./properties.service";
import { AuthGuard } from "../common/auth.guard";

@Module({
  controllers: [PropertiesController],
  providers: [PropertiesService, AuthGuard],
})
export class PropertiesModule {}
