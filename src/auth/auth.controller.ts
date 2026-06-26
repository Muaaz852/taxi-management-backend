import { Body, Controller, HttpStatus, Post, Req, UseGuards, ValidationPipe } from '@nestjs/common';
import { LoginUserDto } from './dto/login-user.dto';
import { ApiResponse, AuthService } from './auth.service';
import { Request } from 'express';
import { JwtAuthGuard } from './gaurds/jwt-auth-guard';
import { RolesGuard } from './gaurds/role-gaurd';
import { EditShiftDto } from '../cars/dto/edit-shift.dto';
import { RoleEnum } from '../core/constants/decorator-role.enum';
import { Roles } from './decorators/roles.decorator';
import { CreateShiftDto } from '../taxi/dto/create-shift.dto';
import { ResetPasswordDto } from './dto/reset-password-dto';

@Controller('auth')
export class AuthController {
    constructor(private readonly authService: AuthService) {}

    @Post('login')
    async login(@Body(ValidationPipe) loginUserDto: LoginUserDto): Promise<ApiResponse> {
        try {
            console.log('controller called', loginUserDto);
            return await this.authService.login(loginUserDto);
        } catch (e: any) {
            return {
                success: false,
                status: HttpStatus.INTERNAL_SERVER_ERROR,
                message: e.message || 'something went wrong',
                data: null,
            };
        }
    }

    @Post('logout')
    @UseGuards(JwtAuthGuard, RolesGuard)
    async logout(@Body() editShiftDto: EditShiftDto, @Req() req: Request): Promise<ApiResponse> {
        try {
            return await this.authService.logout(editShiftDto, req);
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
    @Post('reset-password')
    async resetPassword(@Body() resetPasswordDto: ResetPasswordDto, @Req() req: Request): Promise<ApiResponse> {
        try {
            return await this.authService.resetPassword(resetPasswordDto, req);
        } catch (e: any) {
            return {
                success: false,
                status: HttpStatus.INTERNAL_SERVER_ERROR,
                message: e.message || 'something went wrong',
                data: null,
            };
        }
    }
}
