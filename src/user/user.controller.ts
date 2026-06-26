import { Body, Controller, Delete, Get, HttpStatus, Param, Post, Put, UseGuards } from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { RoleEnum } from '../core/constants/decorator-role.enum';
import { JwtAuthGuard } from '../auth/gaurds/jwt-auth-guard';
import { RolesGuard } from '../auth/gaurds/role-gaurd';
import { CreateUserDto } from './dto/create-user.dto';
import { ApiResponse } from '../auth/auth.service';
import { UserService } from './user.service';
import { EditUserDto } from './dto/edit-user.dto';
import { GetUserDto } from './dto/get-user.dto';

@Controller('user')
export class UserController {
    constructor(private userService: UserService) {}

    @Roles(RoleEnum.ADMIN)
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Post('create-user')
    async createUser(@Body() createUserDto: CreateUserDto): Promise<ApiResponse> {
        try {
            return await this.userService.createUser(createUserDto);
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
    @Put('edit-user/:userId')
    async editUser(@Body() editUserDto: EditUserDto, @Param('userId') userId: string): Promise<ApiResponse> {
        try {
            return await this.userService.editUser(userId, editUserDto);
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
    @Delete('delete-user/:userId')
    async deleteUser(@Param('userId') userId: string): Promise<ApiResponse> {
        try {
            return await this.userService.deleteUser(userId);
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
    @Post('get-users')
    async getUsers(@Body() getUserDto: GetUserDto): Promise<ApiResponse> {
        try {
            return await this.userService.getUsers(getUserDto);
        } catch (e: any) {
            return {
                success: false,
                status: HttpStatus.INTERNAL_SERVER_ERROR,
                message: e?.message || 'something went wrong',
                data: null,
            };
        }
    }
}
