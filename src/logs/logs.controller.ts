import { Body, Controller, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { LogsService } from './logs.service';
import { RoleEnum } from 'src/core/constants/decorator-role.enum';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { JwtAuthGuard } from 'src/auth/gaurds/jwt-auth-guard';
import { RolesGuard } from 'src/auth/gaurds/role-gaurd';
import { ApiResponse } from 'src/auth/auth.service';
import { GetLogsFiltersDto } from './get-logs-filters.dto';

@Controller('logs')
export class LogsController {
    constructor(private readonly logService: LogsService) {}

    @Roles(RoleEnum.USER, RoleEnum.ADMIN)
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Post('get-logs')
    async getLogs(@Body() filtersDto: GetLogsFiltersDto): Promise<ApiResponse> {
        try {
            return this.logService.getLogs(filtersDto);
        } catch (e: any) {
            return {
                success: false,
                status: e.statusCode || HttpStatus.INTERNAL_SERVER_ERROR,
                message: e.message || 'something went wrong',
                data: null,
            };
        }
    }


}
