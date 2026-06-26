import { Body, Controller, Delete, Get, HttpStatus, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { CreateShiftDto } from './dto/create-shift.dto';
import { Request } from 'express';
import { TaxiService } from './taxi.service';
import { ApiResponse } from 'src/auth/auth.service';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { RoleEnum } from 'src/core/constants/decorator-role.enum';
import { JwtAuthGuard } from 'src/auth/gaurds/jwt-auth-guard';
import { RolesGuard } from 'src/auth/gaurds/role-gaurd';
import { CreateShiftRideDto } from './dto/shift-ride.dto';
import { GetRidesFiltersDto } from './dto/get-rides-filters.dto';
import { ShiftRidesFilters } from './dto/shift-rides-filters-dto';
import { GetShiftsFiltersDto } from './dto/get-shifts-filters.dto';
import { EditShiftDto } from './dto/edit-shift-dto';
import { SuggestionTypeEnum } from '../core/constants/suggestion-type.enum';

@Controller('taxi')
export class TaxiController {
    constructor(private readonly taxiService: TaxiService) {}

    @Roles(RoleEnum.USER)
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Post('create-shift')
    async createShiftStartInformation(
        @Body() createShiftDto: CreateShiftDto,
        @Req() req: Request,
    ): Promise<ApiResponse> {
        console.log('create shift called');
        console.log(createShiftDto);
        try {
            console.log('create shift called', createShiftDto);
            return await this.taxiService.createShift(createShiftDto, req);
        } catch (e: any) {
            console.log(e, 'error in controller');
            return {
                success: false,
                status: e.statusCode || HttpStatus.INTERNAL_SERVER_ERROR,
                message: e.message || 'something went wrong',
                data: null,
            };
        }
    }

    @Roles(RoleEnum.USER, RoleEnum.ADMIN)
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Post('create-shift-ride')
    async createRide(@Body() createShiftRideDto: CreateShiftRideDto, @Req() req: Request): Promise<ApiResponse> {
        try {
            return await this.taxiService.createShiftRide(createShiftRideDto, req);
        } catch (e: any) {
            return {
                success: false,
                status: e.statusCode || HttpStatus.INTERNAL_SERVER_ERROR,
                message: e.message || 'something went wrong',
                data: null,
            };
        }
    }

    @Roles(RoleEnum.USER, RoleEnum.ADMIN)
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Put('edit-shift-ride/:rideId')
    async editRide(
        @Body() editShiftRideDto: CreateShiftRideDto,
        @Param('rideId') rideId: string,
        @Req() req: Request,
    ): Promise<ApiResponse> {
        try {
            return await this.taxiService.editShiftRide(rideId, editShiftRideDto, req);
        } catch (e: any) {
            return {
                success: false,
                status: e.statusCode || HttpStatus.INTERNAL_SERVER_ERROR,
                message: e.message || 'something went wrong',
                data: null,
            };
        }
    }

    @Roles(RoleEnum.USER, RoleEnum.ADMIN)
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Delete('delete-shift-ride/:rideId')
    async deleteRide(@Param('rideId') rideId: string, @Req() req: Request): Promise<ApiResponse> {
        try {
            return await this.taxiService.deleteShiftRide(rideId, req);
        } catch (e: any) {
            return {
                success: false,
                status: e.statusCode || HttpStatus.INTERNAL_SERVER_ERROR,
                message: e.message || 'something went wrong',
                data: null,
            };
        }
    }

    @Roles(RoleEnum.ADMIN)
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Post('get-shifts')
    async getShifts(@Body() filtersDto: GetShiftsFiltersDto): Promise<ApiResponse> {
        try {
            console.log({ filtersDto }, 'controller', filtersDto.toDate);
            return await this.taxiService.getShifts(filtersDto);
        } catch (e: any) {
            return {
                success: false,
                status: e.statusCode || HttpStatus.INTERNAL_SERVER_ERROR,
                message: e.message || 'something went wrong',
                data: null,
            };
        }
    }

    @Roles(RoleEnum.ADMIN)
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Put('edit-shift/:id')
    async editShift(@Param('id') id: string, @Body() editShiftDto: EditShiftDto): Promise<ApiResponse> {
        console.log(editShiftDto);

        try {
            return await this.taxiService.editShift(id, editShiftDto);
        } catch (e: any) {
            return {
                success: false,
                status: e.statusCode || HttpStatus.INTERNAL_SERVER_ERROR,
                message: e.message || 'something went wrong',
                data: null,
            };
        }
    }

    @Roles(RoleEnum.ADMIN)
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Post('get-shift/:id')
    async getShift(@Param('id') id: string, @Body() editShiftDto: ShiftRidesFilters): Promise<ApiResponse> {
        console.log(editShiftDto);

        try {
            return await this.taxiService.getShift(id, editShiftDto);
        } catch (e: any) {
            return {
                success: false,
                status: e.statusCode || HttpStatus.INTERNAL_SERVER_ERROR,
                message: e.message || 'something went wrong',
                data: null,
            };
        }
    }

    @Roles(RoleEnum.ADMIN)
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Post('get-rides')
    async getRides(@Body() filtersDto: GetRidesFiltersDto): Promise<ApiResponse> {
        try {
            console.log(filtersDto, 'filtersDTO');
            return await this.taxiService.getRides(filtersDto);
        } catch (e: any) {
            return {
                success: false,
                status: e.statusCode || HttpStatus.INTERNAL_SERVER_ERROR,
                message: e.message || 'something went wrong',
                data: null,
            };
        }
    }

    @Roles(RoleEnum.USER, RoleEnum.ADMIN)
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Get('get-suggestions')
    async getSuggestions(@Query('type') type: SuggestionTypeEnum | 'All'): Promise<ApiResponse> {
        try {
            console.log(type, 'Suggestion Type');
            return await this.taxiService.getSuggestions(type);
        } catch (e: any) {
            return {
                success: false,
                status: e.statusCode || HttpStatus.INTERNAL_SERVER_ERROR,
                message: e.message || 'something went wrong',
                data: null,
            };
        }
    }

    @Roles(RoleEnum.USER)
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Post('push-changes')
    async pushChanges(@Body() changes: any, @Req() req: Request): Promise<ApiResponse> {
        try {
            console.log(JSON.stringify(changes), 'changes from watermelondb');
            return await this.taxiService.syncPushChanges(changes, req);
        } catch (e: any) {
            return {
                success: false,
                status: e.statusCode || HttpStatus.INTERNAL_SERVER_ERROR,
                message: e.message || 'something went wrong',
                data: null,
            };
        }
    }

    @Roles(RoleEnum.USER)
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Get('pull-changes')
    async syncShift(@Req() req: Request, @Query() query: any): Promise<any> {
        try {
            console.log(query, 'last pulled at timestamps');
            return await this.taxiService.syncPullChanges(req, query);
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
