import { BadRequestException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { User } from '../auth/schema/userSchema';
import { Model } from 'mongoose';
import { CreateUserDto } from '../auth/dto/create-user.dto';
import { RoleEnum } from '../core/constants/decorator-role.enum';
import { ApiResponse } from '../auth/auth.service';
import * as bcrypt from 'bcrypt';
import { Role } from '../auth/schema/roleSchema';
import { EditUserDto } from './dto/edit-user.dto';
import { GetUserDto } from './dto/get-user.dto';

@Injectable()
export class UserService {
    constructor(
        @InjectModel(User.name) private readonly userModel: Model<User>,
        @InjectModel(Role.name) private readonly roleModel: Model<Role>,
    ) {}

    async createUser(createUserDto: CreateUserDto): Promise<ApiResponse> {
        try {
            const { username, email } = createUserDto;

            const existingUser = await this.userModel.findOne({ username }).exec();

            if (existingUser) {
                return {
                    success: false,
                    status: HttpStatus.BAD_REQUEST,
                    message: 'User already exists',
                    data: null,
                };
            }
            const defaultRole = await this.roleModel.findOne({
                role: RoleEnum.USER,
            });
            if (!defaultRole) {
                throw new BadRequestException('Default role does not exist');
            }

            const hashedPassword = await bcrypt.hash(createUserDto.password, 10);

            const newUser = new this.userModel({
                username,
                email,
                password: hashedPassword,
                roles: [defaultRole._id],
            });

            const savedUser = await newUser.save();

            const response = await savedUser.populate('roles');

            // eslint-disable-next-line @typescript-eslint/no-unused-vars,@typescript-eslint/ban-ts-comment
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const { password, ...remaining } = (response as any)._doc;

            console.log(remaining);
            return {
                success: true,
                status: HttpStatus.CREATED,
                message: 'User successfully created',
                data: remaining,
            };
        } catch (error) {
            throw new BadRequestException('user creation process failed');
        }
    }

    async editUser(userId: string, editUserDto: EditUserDto): Promise<ApiResponse> {
        try {
            console.log({ editUserDto });
            const editUserDtoFields = Object.keys(editUserDto);

            if (editUserDtoFields.length === 0) {
                return {
                    success: false,
                    status: HttpStatus.BAD_REQUEST,
                    message: 'empty edit body',
                    data: null,
                };
            } else {
                // eslint-disable-next-line @typescript-eslint/no-unused-vars
                const { password, ...remainingRequestBody } = editUserDto;

                const userUpdateBody: any = { ...remainingRequestBody };

                const isPasswordFieldIncluded = editUserDtoFields.includes('password');

                if (isPasswordFieldIncluded) {
                    userUpdateBody['password'] = await bcrypt.hash(editUserDto.password, 10);
                }

                const userRecord = await this.userModel.findByIdAndUpdate(userId, userUpdateBody, { new: true });

                if (!userRecord) {
                    return {
                        success: false,
                        status: HttpStatus.NOT_FOUND,
                        message: 'invalid user id',
                        data: null,
                    };
                } else {
                    return {
                        success: true,
                        status: HttpStatus.OK,
                        message: 'user has been updated successfully',
                        data: userRecord,
                    };
                }
            }
        } catch (e: unknown) {
            throw e;
        }
    }

    async deleteUser(userId: string): Promise<ApiResponse> {
        try {
            const userRecord = await this.userModel.findByIdAndUpdate(userId, { isActive: false }, { new: true });

            if (!userRecord) {
                return {
                    success: false,
                    status: HttpStatus.NOT_FOUND,
                    message: 'invalid user id',
                    data: null,
                };
            } else {
                return {
                    success: true,
                    status: HttpStatus.OK,
                    message: 'user has been deleted',
                    data: null,
                };
            }
        } catch (e: unknown) {
            throw e;
        }
    }

    async getUsers(getUserDto: GetUserDto): Promise<ApiResponse> {
        try {
            const { searchQuery } = getUserDto;

            const adminRole = await this.roleModel.findOne({
                role: RoleEnum.ADMIN,
                isActive: true,
            });

            const matchStage: any = {};

            if (searchQuery) matchStage['username'] = { $regex: new RegExp(searchQuery, 'i') };

            const pipeline = [
                { $match: matchStage },
                {
                    $project: {
                        password: 0,
                    },
                },
                {
                    $lookup: {
                        from: 'roles',
                        localField: 'roles',
                        foreignField: '_id',
                        as: 'roles',
                    },
                },
                {
                    $unwind: '$roles',
                },
                {
                    $match: {
                        'roles._id': { $ne: adminRole._id },
                    },
                },
            ];

            const allUsers = await this.userModel.aggregate(pipeline);

            // const users = await this.userModel
            //     .find({ roles: { $ne: adminRole._id }, isActive: true })
            //     .populate('roles');
            return {
                success: true,
                status: HttpStatus.OK,
                message: 'users found',
                data: allUsers,
            };
        } catch (e: unknown) {
            throw e;
        }
    }
}
