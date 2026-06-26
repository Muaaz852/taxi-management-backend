import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { CreateCarDto } from './dto/create-car-dto';
import { ApiResponse } from '../auth/auth.service';
import { UpdateCarDto } from './dto/update-car-dto';
import { Model, Types } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { Car } from './schema/car.schema';
import { Request } from 'express';
import { RoleEnum } from '../core/constants/decorator-role.enum';

@Injectable()
export class CarsService {
    constructor(@InjectModel(Car.name) private readonly carModel: Model<Car>) {}

    private getRoles(userRoles: any[]) {
        return userRoles.map((currentRole: any) => currentRole.role);
    }

    async createCar(createCarDto: CreateCarDto): Promise<ApiResponse> {
        try {
            const car = await this.carModel.findOne({
                carName: { $regex: `/${createCarDto.carName}/i` },
            });

            if (car) {
                return {
                    success: false,
                    status: HttpStatus.CONFLICT,
                    message: 'car already exist with this name',
                    data: null,
                };
            }

            const carRecord = await this.carModel.create(createCarDto);

            return {
                success: true,
                status: HttpStatus.CREATED,
                message: 'car has been created',
                data: carRecord,
            };
        } catch (error) {
            throw new HttpException(
                {
                    success: false,
                    status: HttpStatus.INTERNAL_SERVER_ERROR,
                    message: 'Failed to create car',
                    error: error.message,
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    async updateCar(id, updateCarDto: UpdateCarDto): Promise<ApiResponse> {
        try {
            const carObjectId = new Types.ObjectId(id);

            const updatedCar = await this.carModel.findByIdAndUpdate(
                { _id: id },
                updateCarDto,
                { new: true },
            );

            if (!updatedCar) {
                return {
                    success: false,
                    status: HttpStatus.NOT_FOUND,
                    message: 'car not found',
                    data: null,
                };
            }

            return {
                success: true,
                status: HttpStatus.OK,
                message: 'Successfully updated car',
                data: updatedCar,
            };
        } catch (error) {
            throw new HttpException(
                {
                    success: false,
                    status: HttpStatus.INTERNAL_SERVER_ERROR,
                    message: 'Failed to Update car',
                    error: error.message,
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    async deleteCar(id): Promise<ApiResponse> {
        try {
            // const deleteCar = await this.carModel.deleteOne({ _id: id });
            // console.log(deleteCar);
            //
            // if (!deleteCar) {
            //     throw new HttpException('Car not found', HttpStatus.NOT_FOUND);
            // }

            await this.carModel.findByIdAndUpdate(id, {
                isActive: false,
                inUse: false,
            });

            return {
                success: true,
                status: HttpStatus.OK,
                message: 'Successfully Deleted car',
                data: null,
            };
        } catch (error) {
            throw new HttpException(
                {
                    success: false,
                    status: HttpStatus.INTERNAL_SERVER_ERROR,
                    message: 'Failed to Delete car',
                    error: error.message,
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    async getCars(req: Request): Promise<ApiResponse> {
        try {
            const isAdmin = this.getRoles(req.user.roles).includes(
                RoleEnum.ADMIN,
            );

            if (isAdmin) {
                const cars = await this.carModel.find();
                return {
                    success: true,
                    status: HttpStatus.OK,
                    message: 'cars found',
                    data: cars,
                };
            } else {
                const cars = await this.carModel.find({
                    isActive: true,
                    inUse: false,
                });
                return {
                    success: true,
                    status: HttpStatus.OK,
                    message: 'cars found',
                    data: cars,
                };
            }
        } catch (e: unknown) {
            throw e;
        }
    }
}
