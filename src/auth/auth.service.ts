import {
    HttpException,
    HttpStatus,
    Injectable,
    UnauthorizedException,
} from '@nestjs/common';
import { LoginUserDto } from './dto/login-user.dto';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { User } from './schema/userSchema';
import { ConfigService } from '@nestjs/config';
import { Role } from './schema/roleSchema';
import { Shift } from 'src/taxi/schema/shift.schema';
import { ShiftStatusEnum } from '../core/constants/shift-status.enum';
import { EditShiftDto } from '../cars/dto/edit-shift.dto';
import { CreateShiftDto } from '../taxi/dto/create-shift.dto';
import { ResetPasswordDto } from './dto/reset-password-dto';

export interface ApiResponse {
    status: HttpStatus;
    success: boolean;
    token?: string;
    message?: string;
    data?: any | any[];
}

@Injectable()
export class AuthService {
    constructor(
        private jwtService: JwtService,
        private configService: ConfigService,
        @InjectModel(User.name) private readonly userModel: Model<User>,
        @InjectModel(Role.name) private readonly roleModel: Model<Role>,
        @InjectModel(Shift.name)
        private readonly shiftModel: Model<Shift>,
    ) {}

    async login(loginUserDto: LoginUserDto): Promise<ApiResponse> {
        try {
            const user = await this.userModel
                .findOne({
                    username: loginUserDto.username,
                    isActive: true,
                })
                .populate('roles');
            if (!user) {
                return {
                    success: false,
                    status: HttpStatus.NOT_FOUND,
                    message: 'Invalid Username',
                    data: null,
                };
            }

            const isPasswordValid = await bcrypt.compare(
                loginUserDto.password,
                user.password,
            );
            console.log(isPasswordValid, loginUserDto);
            if (!isPasswordValid) {
                return {
                    success: false,
                    status: HttpStatus.BAD_REQUEST,
                    message: 'Invalid Password',
                    data: null,
                };
            }

            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const { password, ...remaining } = user.toObject();
            const token = this.jwtService.sign(user.toObject());
            // res.cookie('token', token, { httpOnly: true });
            return {
                success: true,
                status: HttpStatus.OK,
                message: 'Successfully logged in',
                data: {
                    user: remaining,
                    token,
                },
            };
        } catch (error: any) {
            throw new UnauthorizedException(error);
        }
    }

    async logout(
        editShiftDto: EditShiftDto,
        req: Request,
    ): Promise<ApiResponse> {
        try {
            const { _id } = req.user;

            const activeRide = await this.shiftModel.findOne({
                user: _id,
                status: ShiftStatusEnum.OPEN,
            });

            if (!activeRide) {
                // throw new HttpException(
                //     'No active ride found for the user.',
                //     HttpStatus.NOT_FOUND,
                // );
                return {
                    success: false,
                    status: HttpStatus.NOT_FOUND,
                    message: 'No open shift found',
                    data: null,
                };
            }

            const updatedRecord = await this.shiftModel.findOneAndUpdate(
                {
                    user: req.user._id,
                    status: ShiftStatusEnum.OPEN,
                },
                {
                    endInformation: editShiftDto,
                    status: ShiftStatusEnum.CLOSED,
                },
                { new: true },
            );

            return {
                success: true,
                status: HttpStatus.OK,
                message: 'logout successfully',
                data: updatedRecord,
            };
        } catch (error) {
            throw new HttpException(
                {
                    success: false,
                    status: HttpStatus.INTERNAL_SERVER_ERROR,
                    message: 'Failed to logout and end the ride session',
                    error: error.message,
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    async resetPassword(resetPasswordDto: ResetPasswordDto, req: Request): Promise<ApiResponse> {
        try {
        const user = req.user as any; 
        const findUser = await this.userModel.findById(user._id).exec();
        if (!findUser) {
            throw new UnauthorizedException('User not found');
        }
        const isSamePassword = await bcrypt.compare(resetPasswordDto.newPassword, findUser.password);
        if (isSamePassword) {
            throw new UnauthorizedException("New password can't be the same as the old password");
        }
        const hashedPassword = await bcrypt.hash(resetPasswordDto.newPassword, 10);
        const updatedRecord = await this.userModel.findByIdAndUpdate(
            user._id,
            { password: hashedPassword, updatedAt: new Date() },
            { new: true }
        )
        return {
            success: true,
            status: HttpStatus.OK,
            message: 'Successfully reset password',
            data: updatedRecord,
        };
        } catch (error) {
        throw new UnauthorizedException(error.message || 'Failed to reset password');
        }
    }
}
