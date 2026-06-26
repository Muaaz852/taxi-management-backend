import { Controller, Get, UseGuards } from '@nestjs/common';
import { AppService } from './app.service';
import { ConfigService } from '@nestjs/config';
import { Roles } from './auth/decorators/roles.decorator';
import { JwtAuthGuard } from './auth/gaurds/jwt-auth-guard';
import { RolesGuard } from './auth/gaurds/role-gaurd';
import { RoleEnum } from './core/constants/decorator-role.enum';

@Controller()
export class AppController {
    constructor(
        private readonly appService: AppService,
        private configService: ConfigService,
    ) {}
    @Roles(RoleEnum.ADMIN)
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Get()
    getHello(): string {
        return this.appService.getHello();
    }
}
