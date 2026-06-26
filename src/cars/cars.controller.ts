import {
    Body,
    Controller,
    Delete,
    Get,
    HttpStatus,
    Param,
    Patch,
    Post,
    Put,
    Req,
    UseGuards,
} from '@nestjs/common';
import { CarsService } from './cars.service';
import { Roles } from '../auth/decorators/roles.decorator';
import { RoleEnum } from '../core/constants/decorator-role.enum';
import { JwtAuthGuard } from '../auth/gaurds/jwt-auth-guard';
import { RolesGuard } from '../auth/gaurds/role-gaurd';
import { CreateCarDto } from './dto/create-car-dto';
import { ApiResponse } from '../auth/auth.service';
import { UpdateCarDto } from './dto/update-car-dto';
import { Request } from 'express';

@Controller('car')
export class CarsController {
    constructor(private readonly carsService: CarsService) {}

    @Roles(RoleEnum.ADMIN)
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Post('create-car')
    async createCar(@Body() createCarDto: CreateCarDto): Promise<ApiResponse> {
        try {
            return await this.carsService.createCar(createCarDto);
        } catch (e: any) {
            return {
                success: false,
                status: HttpStatus.INTERNAL_SERVER_ERROR,
                message: e.message || 'something went wrong',
                data: null,
            };
        }
    }

    @Roles(RoleEnum.ADMIN)
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Put('edit-car/:id')
    async updateCar(
        @Param('id') id: string,
        @Body() updateCarDto: UpdateCarDto,
    ): Promise<ApiResponse> {
        return await this.carsService.updateCar(id, updateCarDto);
    }

    @Roles(RoleEnum.USER, RoleEnum.ADMIN)
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Get('get-cars')
    async getCars(@Req() req: Request): Promise<ApiResponse> {
        try {
            console.log('get cars request in controller');
            return await this.carsService.getCars(req);
        } catch (e: any) {
            return {
                success: false,
                status: HttpStatus.INTERNAL_SERVER_ERROR,
                message: e.message || 'something went wrong',
                data: null,
            };
        }
    }

    @Roles(RoleEnum.ADMIN)
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Delete('delete-car/:id')
    async deleteCar(@Param('id') id: string): Promise<ApiResponse> {
        return await this.carsService.deleteCar(id);
    }
}
