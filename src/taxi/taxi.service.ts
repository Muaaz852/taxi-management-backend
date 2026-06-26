import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
import { CreateShiftDto } from './dto/create-shift.dto';
import { Request } from 'express';
import { Shift } from './schema/shift.schema';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ApiResponse } from 'src/auth/auth.service';
import { CreateShiftRideDto } from './dto/shift-ride.dto';
import { ShiftRide } from './schema/shift-rides.schema';
import { ConfigService } from '@nestjs/config';
import { generateRideId } from 'src/services/generate-ride-id';
import { ShiftStatusEnum } from '../core/constants/shift-status.enum';
import { RoleEnum } from '../core/constants/decorator-role.enum';
import { GetRidesFiltersDto } from './dto/get-rides-filters.dto';
import { Car } from '../cars/schema/car.schema';
import { WatermelonDBTablesEnum } from '../core/constants/watermelon-tables.enum';
import { ShiftRidesFilters } from './dto/shift-rides-filters-dto';
import { GetShiftsFiltersDto } from './dto/get-shifts-filters.dto';
import { EditShiftDto } from './dto/edit-shift-dto';
import { WINSTON_MODULE_PROVIDER } from 'nest-winston';
import { Logger } from 'winston';
import { Log } from '../logs/schema/log.schema';
import { SuggestionTypeEnum } from '../core/constants/suggestion-type.enum';
import { Suggestion } from './schema/notice-suggestion.schema';

@Injectable()
export class TaxiService {
    constructor(
        @InjectModel(Shift.name)
        private readonly shiftModel: Model<Shift>,
        @InjectModel(ShiftRide.name)
        private readonly rideModel: Model<ShiftRide>,
        @InjectModel(Car.name)
        private readonly carModel: Model<Car>,
        @InjectModel(Suggestion.name)
        private readonly suggestionModel: Model<Suggestion>,
        private readonly configService: ConfigService,
        @InjectModel('Log') private readonly logModel: Model<Log>,
        @Inject(WINSTON_MODULE_PROVIDER) private readonly logger: Logger,
    ) {}

    private getRoles(userRoles: any[]) {
        return userRoles.map((currentRole: any) => currentRole.role);
    }

    private async getTotalPaymentAmountForShift(shiftId: string) {
        const shift: any = await this.shiftModel.findById(shiftId).populate('rides');

        let totalRideAmount = 0;
        if (shift.rides && shift.rides.length > 0) {
            for (const ride of shift.rides) {
                console.log({ ride });
                for (const paymentMethod of ride.paymentMethods) {
                    totalRideAmount += paymentMethod.price;
                }
            }
        }
        return totalRideAmount;
    }

    async createShift(createShiftDto: CreateShiftDto, req: Request): Promise<ApiResponse> {
        try {
            const openShift = await this.shiftModel.findOne({
                status: ShiftStatusEnum.OPEN,
                user: req.user._id,
            });
            if (openShift) {
                return {
                    success: false,
                    status: HttpStatus.CONFLICT,
                    message: 'Shift is already open',
                    data: null,
                };
            }

            const previousShiftId = await this.shiftModel.aggregate([{ $sort: { _id: -1 } }, { $limit: 1 }]);

            let newShiftId = 1;
            if (previousShiftId.length > 0 && previousShiftId[0].shiftId) {
                newShiftId = previousShiftId[0].shiftId + 1;
            }

            const result = await this.shiftModel
                .aggregate([
                    { $match: { user: req.user._id } },
                    { $unwind: '$paymentMethods' },
                    {
                        $group: {
                            _id: null,
                            total: { $sum: '$paymentMethods.price' },
                        },
                    },
                    {
                        $project: {
                            _id: 0,
                            total: 1,
                        },
                    },
                ])
                .exec();

            console.log(result, 'payment method aggregate result');

            const totalPayment = result.length ? result[0].total : 0;

            console.log({ createShiftDto });

            const newShift = await this.shiftModel.create({
                totalPayment,
                shiftId: newShiftId,
                startInformation: {
                    kilometerStand: createShiftDto.kilometerStand,
                    f01Start: createShiftDto.f01Start,
                    f02Start: createShiftDto.f02Start,
                    f03Start: createShiftDto.f03Start,
                    f12Start: createShiftDto.f12Start,
                    a01Start: createShiftDto.a01Start,
                    a02Start: createShiftDto.a02Start,
                    a03Start: createShiftDto.a03Start,
                    a12Start: createShiftDto.a12Start,
                    schicht: createShiftDto.schicht,
                    car: createShiftDto.car,
                },
                user: req.user._id,
                status: ShiftStatusEnum.OPEN,
                car: createShiftDto.car,
            });

            await this.carModel.findByIdAndUpdate(createShiftDto.car, {
                inUse: true,
            });

            return {
                success: true,
                status: HttpStatus.CREATED,
                message: 'shift has been created successfully',
                data: newShift,
            };
        } catch (error: any) {
            console.log(error, 'error while creating shift');
            throw new HttpException(
                {
                    success: false,
                    status: HttpStatus.INTERNAL_SERVER_ERROR,
                    message: 'Failed to create taxi ride',
                    error: error.message,
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    async createShiftRide(createShiftRideDto: CreateShiftRideDto, req: Request): Promise<ApiResponse> {
        console.log(createShiftRideDto);

        try {
            const { _id } = req.user;
            const shiftId = new Types.ObjectId(createShiftRideDto.shiftId);
            const rideId = `FA-${generateRideId(this.configService)}`;
            const newRide: any = await this.rideModel.create({
                ...createShiftRideDto,
                startTime: 0,
                endTime: 0,
                isActive: false,
                isCancelled: false,
                isDeleted: false,
                rideId,
                user: _id,
                shift: shiftId,
            });

            console.log({ newRide });

            await this.shiftModel.findByIdAndUpdate(
                shiftId,
                {
                    $push: { rides: newRide._id },
                },
                { new: true },
            );

            const totalRideAmount = await this.getTotalPaymentAmountForShift(createShiftRideDto.shiftId);

            await this.shiftModel.findByIdAndUpdate(createShiftRideDto.shiftId, {
                totalPayment: totalRideAmount,
            });

            const logPaymentMethods = JSON.stringify(newRide.paymentMethods);
            const parsedPaymentMethods = JSON.parse(logPaymentMethods);

            this.logger.info('Ride has been Created', {
                created_at: new Date(),
                created_by: req.user._id,
                local_shift_id: newRide.localShiftId,
                local_ride_id: newRide.localId,
                old_value: null,
                new_value: {
                    rideId: newRide.rideId,
                    pickupLocation: newRide.pickupLocation,
                    destinationLocation: newRide.destination,
                    createdAt: newRide.createdAt,
                    updatedAt: newRide.updatedAt,
                    startTime: newRide.startTime,
                    endTime: newRide.endTime,
                    isActive: newRide.isActive,
                    isCancelled: newRide.isCancelled,
                    isDeleted: newRide.isDeleted,
                    note: newRide.note,
                    paymentMethods: parsedPaymentMethods,
                    userId: req.user._id,
                },
            });
            // this.logger.info(`Ride Created by Admin`, {
            //     created_at: new Date(),
            //     created_by: req.user._id,
            //     shift_id: newRide.shift.toString(),
            //     ride_id: newRide._id.toString(),
            // });

            return {
                success: true,
                status: HttpStatus.CREATED,
                message: 'Ride has been created',
                data: newRide,
            };
        } catch (error) {
            throw new HttpException(
                {
                    success: false,
                    status: HttpStatus.INTERNAL_SERVER_ERROR,
                    message: 'Failed to create shift ride',
                    error: error.message,
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    private isPaymentMethodChanged(prev: any, current: any) {
        return (
            prev.paymentMethod !== current.paymentMethod ||
            prev.price !== current.price ||
            prev.isDeleted !== current.isDeleted
        );
    }

    private getUpdatedPaymentMethods(previous: any[], updated: any[], newItems: any[], deletedItems: any[]) {
        console.log({ previous }, { updated });
        // const updatedMap = new Map(updated.map((pm: any) => [pm.localId, pm]));
        // const previousMap = new Map(previous.map((pm: any) => [pm.paymentId, pm]));
        //
        // // const newPaymentMethods = updated.filter((pm: any) => !previousMap.has(pm.paymentId));
        //
        //
        // const changedPaymentMethods = updated.filter((pm: any) => {
        //     const prevPm = previousMap.get(pm.paymentId);
        //     if (prevPm) return this.isPaymentMethodChanged(prevPm, pm);
        //     return false;
        // });

        return [...updated, ...newItems, ...deletedItems];
    }

    async editShiftRide(rideId: string, shiftRideDto: CreateShiftRideDto, req: Request): Promise<ApiResponse> {
        try {
            const isAdmin = this.getRoles(req.user.roles).includes(RoleEnum.ADMIN);
            if (isAdmin) {
                console.log({ shiftRideDto });
                console.log(shiftRideDto.paymentMethods, 'payment methods');

                const { updatedPaymentMethods, newPaymentMethods, deletedPaymentMethods, ...remaining } = shiftRideDto;

                const updatedRecord: any = await this.rideModel.findByIdAndUpdate(
                    rideId,
                    {
                        ...remaining,
                    },
                    {
                        new: true,
                    },
                );

                const previousLogRecord: any = await this.logModel.findOne(
                    {
                        'meta.new_value.rideId': updatedRecord.rideId,
                    },
                    {},
                    { sort: { timestamp: -1 } },
                );

                console.log(JSON.stringify(previousLogRecord), 'previousLogRecord');

                const finalUpdatedPaymentMethods = this.getUpdatedPaymentMethods(
                    previousLogRecord.meta?.new_value?.paymentMethods,
                    updatedPaymentMethods,
                    newPaymentMethods,
                    deletedPaymentMethods,
                );

                console.log({ finalUpdatedPaymentMethods });
                const stringifyPaymentMethods = JSON.stringify(finalUpdatedPaymentMethods);
                const parsedPaymentMethods = JSON.parse(stringifyPaymentMethods);

                this.logger.info('Ride has been Updated', {
                    created_at: new Date(),
                    created_by: req.user._id,
                    local_shift_id: previousLogRecord.meta?.local_shift_id,
                    local_ride_id: previousLogRecord.meta?.local_ride_id,
                    old_value: previousLogRecord.meta.new_value,
                    new_value: {
                        rideId: updatedRecord.rideId,
                        pickupLocation: updatedRecord.pickupLocation,
                        destinationLocation: updatedRecord.destination,
                        createdAt: updatedRecord.createdAt,
                        updatedAt: updatedRecord.updatedAt,
                        startTime: updatedRecord.startTime,
                        endTime: updatedRecord.endTime,
                        isActive: updatedRecord.isActive,
                        isCancelled: updatedRecord.isCancelled,
                        isDeleted: updatedRecord.isDeleted,
                        note: updatedRecord.note,
                        paymentMethods: parsedPaymentMethods,
                        userId: req.user._id,
                    },
                });

                const totalRideAmount = await this.getTotalPaymentAmountForShift(shiftRideDto.shiftId);

                await this.shiftModel.findByIdAndUpdate(
                    shiftRideDto.shiftId,
                    {
                        totalPayment: totalRideAmount,
                    },
                    { new: true },
                );

                return {
                    success: true,
                    status: HttpStatus.OK,
                    message: 'ride information updated successfully',
                    data: null,
                };
            } else {
                const record = await this.rideModel.findOne({
                    user: req.user._id,
                });

                if (!record) {
                    return {
                        success: false,
                        status: HttpStatus.NOT_FOUND,
                        message: 'unauthorized to perform action',
                        data: null,
                    };
                }

                const totalRideAmount = await this.getTotalPaymentAmountForShift(shiftRideDto.shiftId);

                await this.shiftModel.findByIdAndUpdate(
                    shiftRideDto.shiftId,
                    {
                        totalPayment: totalRideAmount,
                    },
                    { new: true },
                );

                const updatedRecord = await this.rideModel.findOneAndUpdate(
                    {
                        _id: rideId,
                        user: req.user._id,
                    },
                    shiftRideDto,
                    { new: true },
                );

                await this.shiftModel.findByIdAndUpdate(
                    shiftRideDto.shiftId,
                    { totalPayment: totalRideAmount },
                    { new: true },
                );

                return {
                    success: true,
                    status: HttpStatus.OK,
                    message: 'ride information updated successfully',
                    data: updatedRecord,
                };
            }
        } catch (e: unknown) {
            throw e;
        }
    }

    async deleteShiftRide(rideId: string, req: Request): Promise<ApiResponse> {
        try {
            const isAdmin = this.getRoles(req.user.roles).includes(RoleEnum.ADMIN);
            if (isAdmin) {
                const updatedRecord: any = await this.rideModel.findByIdAndUpdate(
                    rideId,
                    {
                        isActive: false,
                    },
                    { new: true },
                );

                const totalRideAmount = updatedRecord.paymentMethods.reduce((acc: any, curr: any) => {
                    return acc + curr.price;
                }, 0);

                await this.shiftModel.findByIdAndUpdate(
                    updatedRecord.shift,
                    { $inc: { totalPayment: -totalRideAmount } },
                    { new: true },
                );

                const previousLogRecord: any = await this.logModel.findOne(
                    {
                        'meta.new_value.rideId': updatedRecord.rideId,
                    },
                    {},
                    { sort: { timestamp: -1 } },
                );

                const stringifyPaymentMethods = JSON.stringify(previousLogRecord.meta.new_value.paymentMethods);
                const parsedPaymentMethods = JSON.parse(stringifyPaymentMethods);

                console.log(req.user._id, 'userId');
                this.logger.info('Ride has been Deleted', {
                    created_at: new Date(),
                    created_by: req.user._id,
                    local_shift_id: updatedRecord.localShiftId,
                    local_ride_id: updatedRecord.localId,
                    old_value: previousLogRecord.meta.new_value,
                    new_value: {
                        rideId: updatedRecord.rideId,
                        pickupLocation: updatedRecord.pickupLocation,
                        destinationLocation: updatedRecord.destination,
                        createdAt: updatedRecord.createdAt,
                        updatedAt: updatedRecord.updatedAt,
                        startTime: updatedRecord.startTime,
                        endTime: updatedRecord.endTime,
                        isActive: updatedRecord.isActive,
                        isCancelled: updatedRecord.isCancelled,
                        isDeleted: updatedRecord.isDeleted,
                        note: updatedRecord.note,
                        paymentMethods: parsedPaymentMethods,
                        userId: req.user._id,
                    },
                });
                return {
                    success: true,
                    status: HttpStatus.OK,
                    message: 'ride has been deleted successfully',
                    data: null,
                };
            } else {
                const record = await this.rideModel.findOne({
                    user: req.user._id,
                    isActive: true,
                });

                if (!record) {
                    return {
                        success: false,
                        status: HttpStatus.NOT_FOUND,
                        message: 'unauthorized to perform action',
                        data: null,
                    };
                }

                await this.rideModel.findOneAndUpdate(
                    { _id: rideId, user: req.user._id },
                    {
                        isActive: false,
                    },
                    { new: true },
                );

                const updatedRecord = await this.rideModel.findByIdAndUpdate(
                    rideId,
                    {
                        isActive: false,
                    },
                    { new: true },
                );

                const totalRideAmount = updatedRecord.paymentMethods.reduce((acc: any, curr: any) => {
                    return acc + curr.price;
                }, 0);

                await this.shiftModel.findByIdAndUpdate(
                    updatedRecord.shift,
                    { $inc: { totalPayment: -totalRideAmount } },
                    { new: true },
                );

                return {
                    success: true,
                    status: HttpStatus.OK,
                    message: 'ride has been deleted successfully',
                    data: null,
                };
            }
        } catch (e: unknown) {
            throw e;
        }
    }

    async getShifts(filtersDto: GetShiftsFiltersDto): Promise<ApiResponse> {
        try {
            const { searchQuery, fromDate, toDate, car, shiftType, user, sortBy, sortOrder } = filtersDto;
            const matchStage: any = {};
            if (fromDate?.length > 0 && toDate?.length > 0) {
                console.log(new Date(fromDate).toISOString());

                const end = new Date(new Date(toDate).setDate(new Date(toDate).getDate() + 1));

                matchStage['createdAt'] = {
                    $gte: new Date(fromDate),
                    $lt: end,
                };
            }
            console.log({ filtersDto });
            const pipeline: any[] = [
                {
                    $addFields: {
                        shiftIdStr: { $toString: '$shiftId' },
                    },
                },
                {
                    $match: matchStage,
                },
                {
                    $lookup: {
                        from: 'cars',
                        localField: 'car',
                        foreignField: '_id',
                        as: 'carDetails',
                    },
                },
                {
                    $unwind: '$carDetails',
                },
                {
                    $lookup: {
                        from: 'users',
                        localField: 'user',
                        foreignField: '_id',
                        as: 'userDetails',
                    },
                },
                {
                    $unwind: '$userDetails',
                },
                {
                    $sort: { [sortBy]: 1 },
                },
                {
                    $match: {
                        $or: [
                            { 'userDetails.username': { $regex: new RegExp(searchQuery, 'i') } },
                            { 'carDetails.carName': { $regex: new RegExp(searchQuery, 'i') } },
                            { shiftIdStr: { $regex: new RegExp(searchQuery, 'i') } },
                            { 'startInformation.schicht': { $regex: new RegExp(searchQuery, 'i') } },
                        ],
                    },
                },
                {
                    $match: shiftType ? { 'startInformation.schicht': shiftType } : {},
                },
                {
                    $match: car ? { 'carDetails.carName': car } : {},
                },
                {
                    $match: user ? { 'userDetails.username': user } : {},
                },
                {
                    $project: {
                        _id: 1,
                        shiftId: 1,
                        startInformation: 1,
                        carDetails: 1,
                        userDetails: 1,
                        username: '$userDetails.username',
                        carName: '$carDetails.carName',
                        createdAt: 1,
                        updatedAt: 1,
                    },
                },
            ];
            if (sortBy) {
                const sortStage = {
                    $sort: {
                        [sortBy]: sortOrder,
                    },
                };
                pipeline.push(sortStage);
            } else {
                const sortStage = {
                    $sort: {
                        createdAt: -1,
                    },
                };
                pipeline.push(sortStage);
            }

            console.log({ pipeline }, JSON.stringify(pipeline));
            const response = await this.shiftModel.aggregate(pipeline);
            return {
                success: true,
                status: HttpStatus.OK,
                message: 'shifts found',
                data: response,
            };
        } catch (error: unknown) {
            throw error;
        }
    }

    async getShift(id: string, shiftRidesFilters: ShiftRidesFilters): Promise<ApiResponse> {
        try {
            const shiftId = new Types.ObjectId(id);
            const { searchQuery } = shiftRidesFilters;
            const matchStage: any = { _id: shiftId };
            const response = await this.shiftModel.aggregate([
                {
                    $match: matchStage,
                },
                {
                    $lookup: {
                        from: 'shiftrides',
                        localField: '_id',
                        foreignField: 'shift',
                        as: 'ridesDetails',
                    },
                },
                {
                    $unwind: '$ridesDetails',
                },
                {
                    $addFields: {
                        totalCash: {
                            $sum: {
                                $map: {
                                    input: '$ridesDetails.paymentMethods',
                                    as: 'paymentMethod',
                                    in: {
                                        $cond: [
                                            { $eq: ['$$paymentMethod.paymentMethod', 'cash'] },
                                            '$$paymentMethod.price',
                                            0,
                                        ],
                                    },
                                },
                            },
                        },
                        totalCard: {
                            $sum: {
                                $map: {
                                    input: '$ridesDetails.paymentMethods',
                                    as: 'paymentMethod',
                                    in: {
                                        $cond: [
                                            { $eq: ['$$paymentMethod.paymentMethod', 'card'] },
                                            '$$paymentMethod.price',
                                            0,
                                        ],
                                    },
                                },
                            },
                        },
                        totalFixedPrice: {
                            $sum: {
                                $map: {
                                    input: '$ridesDetails.paymentMethods',
                                    as: 'paymentMethod',
                                    in: {
                                        $cond: [
                                            { $eq: ['$$paymentMethod.paymentMethod', 'fixed price'] },
                                            '$$paymentMethod.price',
                                            0,
                                        ],
                                    },
                                },
                            },
                        },
                        totalZuzahlungPrice: {
                            $sum: {
                                $map: {
                                    input: '$ridesDetails.paymentMethods',
                                    as: 'paymentMethod',
                                    in: {
                                        $cond: [
                                            { $eq: ['$$paymentMethod.paymentMethod', 'zuzahlung'] },
                                            '$$paymentMethod.price',
                                            0,
                                        ],
                                    },
                                },
                            },
                        },
                    },
                },
                {
                    $group: {
                        _id: '$_id',
                        totalCash: { $sum: '$totalCash' },
                        totalCard: { $sum: '$totalCard' },
                        totalFixedPrice: { $sum: '$totalFixedPrice' },
                        totalZuzahlungPrice: { $sum: '$totalZuzahlungPrice' },
                        rides: { $push: '$ridesDetails' },
                    },
                },
                {
                    $lookup: {
                        from: 'shifts',
                        localField: '_id',
                        foreignField: '_id',
                        as: 'shiftDetails',
                    },
                },
                { $unwind: '$shiftDetails' },
                {
                    $lookup: {
                        from: 'cars',
                        localField: 'shiftDetails.car',
                        foreignField: '_id',
                        as: 'carDetails',
                    },
                },
                { $unwind: '$carDetails' },
                {
                    $addFields: {
                        rides: {
                            $filter: {
                                input: '$rides',
                                as: 'ride',
                                cond: {
                                    $or: [
                                        {
                                            $regexMatch: {
                                                input: '$$ride.pickupLocation',
                                                regex: new RegExp(searchQuery, 'i'),
                                            },
                                        },
                                        {
                                            $regexMatch: {
                                                input: '$$ride.destination',
                                                regex: new RegExp(searchQuery, 'i'),
                                            },
                                        },
                                        {
                                            $regexMatch: {
                                                input: '$$ride.rideId',
                                                regex: new RegExp(searchQuery, 'i'),
                                            },
                                        },
                                    ],
                                },
                            },
                        },
                    },
                },
                {
                    $project: {
                        _id: '$shiftDetails._id',
                        updatedAt: '$shiftDetails.updatedAt',
                        totalCash: 1,
                        totalCard: 1,
                        totalFixedPrice: 1,
                        totalZuzahlungPrice: 1,
                        localId: '$shiftDetails.localId',
                        totalPayment: '$shiftDetails.totalPayment',
                        shiftId: '$shiftDetails.shiftId',
                        startInformation: '$shiftDetails.startInformation',
                        endInformation: '$shiftDetails.endInformation',
                        rides: 1,
                        car: '$carDetails',
                    },
                },
            ]);

            return {
                success: true,
                status: HttpStatus.OK,
                message: 'Shift found',
                data: response.length ? response[0] : null,
            };
        } catch (e) {
            throw e;
        }
    }

    async editShift(id: string, editShiftDto: EditShiftDto): Promise<ApiResponse> {
        try {
            const shiftId = new Types.ObjectId(id);
            const updateData: any = {};
            if (editShiftDto.startInformation) {
                updateData.startInformation = editShiftDto.startInformation;
            }
            if (editShiftDto.endInformation) {
                updateData.endInformation = editShiftDto.endInformation;
            }
            const updatedShift = await this.shiftModel.findOneAndUpdate(
                { _id: shiftId },
                { $set: updateData },
                { new: true, runValidators: true },
            );

            if (!updatedShift) {
                return {
                    success: false,
                    status: HttpStatus.BAD_REQUEST,
                    message: 'Shift not found',
                };
            }
            return {
                success: true,
                status: HttpStatus.OK,
                message: 'Shift updated',
                data: updatedShift,
            };
        } catch (e: unknown) {
            throw e;
        }
    }

    async getRides(filtersDto: GetRidesFiltersDto): Promise<ApiResponse> {
        try {
            const { searchQuery, fromDate, toDate, car, shiftType, user, sortBy, sortOrder } = filtersDto;
            console.log(filtersDto);
            const matchStage: any = {};

            if (searchQuery) {
                matchStage['$or'] = [
                    {
                        pickupLocation: {
                            $regex: new RegExp(searchQuery, 'i'),
                        },
                    },
                    { destination: { $regex: new RegExp(searchQuery, 'i') } },
                    { note: { $regex: new RegExp(searchQuery, 'i') } },
                ];
            }

            if (fromDate.length > 0 && toDate.length > 0) {
                console.log(new Date(fromDate), 'test date');

                const end = new Date(new Date(toDate).setDate(new Date(toDate).getDate() + 1));

                matchStage['createdAt'] = {
                    $gte: new Date(fromDate),
                    $lt: end,
                };
            }

            console.log({ matchStage });

            const pipeline: any[] = [
                { $match: matchStage },
                {
                    $lookup: {
                        from: 'shifts',
                        localField: 'shift',
                        foreignField: '_id',
                        as: 'shiftDetails',
                        pipeline: [
                            {
                                $lookup: {
                                    from: 'cars',
                                    localField: 'car',
                                    foreignField: '_id',
                                    as: 'carDetails',
                                },
                            },
                            {
                                $unwind: '$carDetails',
                            },
                            {
                                $lookup: {
                                    from: 'users',
                                    localField: 'user',
                                    foreignField: '_id',
                                    as: 'userDetails',
                                },
                            },
                            {
                                $unwind: '$userDetails',
                            },
                        ],
                    },
                },
                {
                    $unwind: '$shiftDetails',
                },
                {
                    $match: shiftType ? { 'shiftDetails.startInformation.schicht': shiftType } : {},
                },
                {
                    $match: car ? { 'shiftDetails.carDetails.carName': car } : {},
                },
                {
                    $match: user ? { 'shiftDetails.userDetails.username': user } : {},
                },
                {
                    $project: {
                        _id: 1,
                        localId: 1,
                        localShiftId: 1,
                        rideId: 1,
                        pickupLocation: 1,
                        destination: 1,
                        note: 1,
                        startTime: 1,
                        endTime: 1,
                        isCancelled: 1,
                        paymentMethods: {
                            $filter: {
                                input: '$paymentMethods',
                                as: 'method',
                                cond: { $eq: ['$$method.isDeleted', false] },
                            },
                        },
                        user: '$shiftDetails.userDetails',
                        createdAt: 1,
                        shift: {
                            _id: '$shiftDetails._id',
                            totalPayment: '$shiftDetails.totalPayment',
                            shiftId: '$shiftDetails.shiftId',
                            startInformation: '$shiftDetails.startInformation',
                            endInformation: '$shiftDetails.endInformation',
                            status: '$shiftDetails.status',
                            car: '$shiftDetails.carDetails',
                        },
                    },
                },
            ];

            if (sortBy) {
                const sortStage = {
                    $sort: {
                        [sortBy]: sortOrder,
                    },
                };
                pipeline.push(sortStage);
            } else {
                const sortStage = {
                    $sort: {
                        createdAt: -1,
                    },
                };
                pipeline.push(sortStage);
            }

            const response = await this.rideModel.aggregate(pipeline);
            console.log({ response });
            console.log(JSON.stringify(pipeline)), 'pipeline';
            return {
                success: true,
                status: HttpStatus.OK,
                message: 'rides found',
                data: response,
            };
        } catch (e: unknown) {
            throw e;
        }
    }

    async getSuggestions(type: SuggestionTypeEnum | 'All'): Promise<ApiResponse> {
        try {
            console.log('getSuggestions called');
            const filterBody: { type?: SuggestionTypeEnum } = {};
            if (type !== 'All') filterBody['type'] = type;
            console.log({ filterBody }, 'filterBody');
            const suggestions = await this.suggestionModel.find(filterBody);
            console.log({ suggestions }, 'suggestions');
            return {
                success: true,
                status: HttpStatus.FOUND,
                message: 'Suggestions found',
                data: suggestions,
            };
        } catch (e: unknown) {
            throw e;
        }
    }

    private async deleteRides(rideIds: string[]): Promise<{ isSucceed: boolean; rideIds: string[] | any }> {
        try {
            const mongoRides = await this.rideModel.find({ localId: { $in: rideIds } }).select('_id');
            const mongoDBRideIds = mongoRides.map((ride) => ride._id);

            const filters = rideIds.map((rideId) => {
                return {
                    localId: rideId,
                };
            });
            const bulkDeleteOperations = [];
            filters.forEach((filter) => {
                bulkDeleteOperations.push({
                    filter: filter,
                });
            });

            const result = await this.rideModel.bulkWrite(bulkDeleteOperations);
            console.log(result);
            if (result.isOk() && result.deletedCount === rideIds.length) {
                console.log(result.matchedCount, 'matchedCount');
                return {
                    isSucceed: true,
                    rideIds: mongoDBRideIds,
                };
            } else {
                return {
                    isSucceed: false,
                    rideIds: [],
                };
            }
        } catch (e: any) {
            throw e;
        }
    }

    private transformShiftToWaterMelonDB(shift: any) {
        return {
            shift: {
                total_payment: shift.totalPayment,
                shift_id: shift.shiftId,
                user_id: shift.user.toString(),
                car_id: shift.car.toString(),
                status: shift.status,
                is_active: shift.isActive,
                created_at: new Date(shift.createdAt),
                updated_at: new Date(shift.updatedAt),
            },
            startInformation: {},
        };
    }

    private async transformRideToWaterMelonDB(userId: string, ride: any) {
        const shift = await this.shiftModel.findOne({
            status: 'OPEN',
            user: userId,
        });
        return {
            ride_id: ride.rideId,
            shift_id: shift.localId,
            pickup_location: ride.pickupLocation,
            destination: ride.destination,
            note: ride.note,
            start_time: ride.startTime,
            end_time: ride.endTime,
            is_active: ride.isActive,
            is_deleted: ride.isDeleted,
            is_cancelled: ride.isCancelled,
            created_at: new Date(ride.createdAt),
            updated_at: new Date(ride.updatedAt),
        };
    }

    private transformPaymentMethodToWaterMelonDB(paymentMethod: any) {
        return {
            payment_method: paymentMethod.paymentMethod,
            price: paymentMethod.price,
            ride_id: paymentMethod.localRideId,
            is_deleted: paymentMethod.isDeleted,
            created_at: new Date(paymentMethod.createdAt),
            updated_at: new Date(paymentMethod.updatedAt),
        };
    }

    private transformShiftInformationToWaterMelonDB(info: any) {
        return {
            kilometer_stand: info.kilometerStand,
            f01_start: info.f01Start,
            f02_start: info.f02Start,
            f03_start: info.f03Start,
            a12_start: info.a12Start,
            schicht: info.schicht,
            notice: info.notice,
            car: info.car,
            type: info.type,
            created_at: new Date(info.createdAt),
            updated_at: new Date(info.updatedAt),
        };
    }

    private async createBulkRides(
        rides: any[] | any,
        paymentMethods: any[] | any,
        userId: any,
        shift: Shift,
    ): Promise<{ mongoRideIds: any[]; isSucceed: boolean }> {
        try {
            const bulkOperations = rides.map((shiftRide: any) => {
                const ride: ShiftRide | any = {
                    rideId: shiftRide.ride_id,
                    localId: shiftRide.id,
                    localShiftId: shiftRide.shift_id,
                    user: new Types.ObjectId(userId),
                    note: shiftRide.note,
                    pickupLocation: shiftRide.pickup_location,
                    destination: shiftRide.destination,
                    startTime: shiftRide.start_time,
                    endTime: shiftRide.end_time,
                    shift: new Types.ObjectId(String(shift._id)),
                    isActive: shiftRide.is_active,
                    isDeleted: shiftRide.is_deleted,
                    isCancelled: shiftRide.is_cancelled,
                };
                return {
                    insertOne: {
                        document: ride,
                    },
                };
            });
            const response = await this.rideModel.bulkWrite(bulkOperations);
            console.log(response.insertedIds, response.insertedCount, 'count');
            if (response.isOk()) {
                return {
                    mongoRideIds: Object.values(response.insertedIds),
                    isSucceed: true,
                };
            } else {
                return {
                    mongoRideIds: [],
                    isSucceed: false,
                };
            }
        } catch (e: any) {
            console.log(e, 'error while bulkwrite on rides');
            throw e;
        }
    }

    async syncPushChanges(syncChanges: any, req: Request) {
        try {
            let userActiveShift = await this.shiftModel.findOne({
                user: req.user._id,
                status: 'OPEN',
            });

            if (userActiveShift) {
                let shift: any = {};
                console.log({ userActiveShift }, { shift });
                if (syncChanges[WatermelonDBTablesEnum.SHIFTS].created.length > 0)
                    shift = syncChanges[WatermelonDBTablesEnum.SHIFTS].created[0];
                else if (syncChanges[WatermelonDBTablesEnum.SHIFTS].updated.length > 0)
                    shift = syncChanges[WatermelonDBTablesEnum.SHIFTS].updated[0];
                if (shift == null) {
                    shift['id'] = userActiveShift?.localId;
                }

                if (Object.keys(shift).length > 0 && shift.status === 'CLOSED') {
                    userActiveShift = await this.shiftModel.findByIdAndUpdate(
                        userActiveShift._id,
                        {
                            isActive: shift.is_active,
                            status: shift.status,
                        },
                        { new: true },
                    );
                }

                if (syncChanges[WatermelonDBTablesEnum.RIDES].created.length === 0) {
                    const shiftInformations = syncChanges[WatermelonDBTablesEnum.SHIFT_INFORMATIONS].created;
                    const startInformation = shiftInformations.filter(
                        (shiftInformation: any) => shiftInformation.type === 'start',
                    )[0];
                    const endInformation = shiftInformations.filter(
                        (shiftInformation: any) => shiftInformation.type === 'end',
                    )[0];
                    console.log({ shiftInformations });
                    console.log({ endInformation });

                    const updateObjects: any = {};
                    if (startInformation) {
                        updateObjects['$set'] = {
                            'startInformation.localId': startInformation?.id,
                        };
                    }
                    if (endInformation) {
                        updateObjects['endInformation'] = {
                            localId: endInformation?.id ?? '',
                            kilometerStand: endInformation?.kilometer_stand ?? 0,
                            f01Start: endInformation?.f01_start ?? 0,
                            f02Start: endInformation?.f02_start ?? 0,
                            f03Start: endInformation?.f03_start ?? 0,
                            f12Start: endInformation?.f12_start ?? 0,
                            a01Start: endInformation?.a01_start ?? 0,
                            a02Start: endInformation?.a02_start ?? 0,
                            a03Start: endInformation?.a03_start ?? 0,
                            a12Start: endInformation?.a12_start ?? 0,
                            notice: endInformation.notice ?? '',
                        };
                    }
                    console.log({ updateObjects }, 'updateObjects');
                    userActiveShift = await this.shiftModel.findByIdAndUpdate(
                        userActiveShift._id,
                        {
                            localId: shift.id,
                            status: shift.status,
                            ...updateObjects,
                        },
                        { new: true },
                    );
                    console.log(userActiveShift, 'updatedShiftRecord');
                    if (endInformation) {
                        await this.carModel.findByIdAndUpdate(userActiveShift.car, {
                            inUse: false,
                        });
                    }
                }

                if (syncChanges[WatermelonDBTablesEnum.RIDES].created.length > 0) {
                    console.log('inside syncChanges[WatermelonDBTablesEnum.RIDES].created.length > 0 ::::');

                    const rides = syncChanges[WatermelonDBTablesEnum.RIDES].created;
                    const paymentMethods = syncChanges[WatermelonDBTablesEnum.PAYMENT_METHODS].created;
                    const shiftInformations = syncChanges[WatermelonDBTablesEnum.SHIFT_INFORMATIONS].created;
                    const startInformation = shiftInformations.filter(
                        (shiftInformation: any) => shiftInformation.type === 'start',
                    )[0];
                    const endInformation = shiftInformations.filter(
                        (shiftInformation: any) => shiftInformation.type === 'end',
                    )[0];
                    console.log({ shiftInformations });
                    console.log({ endInformation });

                    const { isSucceed, mongoRideIds } = await this.createBulkRides(
                        rides,
                        paymentMethods,
                        req.user._id,
                        userActiveShift,
                    );
                    console.log('isSucceed', isSucceed, 'mongoRideIds:', mongoRideIds);

                    if (isSucceed && mongoRideIds.length) {
                        console.log('inside if when isSucceed true', isSucceed, mongoRideIds.length);
                        console.log(userActiveShift, 'userActive Shift');
                        console.log(
                            shift,
                            'shift',
                            startInformation,
                            'startInformation',
                            endInformation,
                            'endInformation',
                        );
                        const updateObjects: any = {};
                        if (startInformation) {
                            updateObjects['$set'] = {
                                'startInformation.localId': startInformation?.id,
                            };
                        }
                        if (endInformation) {
                            updateObjects['endInformation'] = {
                                localId: endInformation?.id ?? '',
                                kilometerStand: endInformation?.kilometer_stand ?? 0,
                                f01Start: endInformation?.f01_start ?? 0,
                                f02Start: endInformation?.f02_start ?? 0,
                                f03Start: endInformation?.f03_start ?? 0,
                                f12Start: endInformation?.f12_start ?? 0,
                                a01Start: endInformation?.a01_start ?? 0,
                                a02Start: endInformation?.a02_start ?? 0,
                                a03Start: endInformation?.a03_start ?? 0,
                                a12Start: endInformation?.a12_start ?? 0,
                                notice: '',
                            };
                        }
                        console.log({ updateObjects }, 'updateObjects');
                        userActiveShift = await this.shiftModel.findByIdAndUpdate(
                            userActiveShift._id,
                            {
                                $push: { rides: { $each: mongoRideIds } },
                                localId: shift.id,
                                status: shift.status,
                                ...updateObjects,
                            },
                            { new: true },
                        );
                        console.log(userActiveShift, 'updatedShiftRecord');
                        if (endInformation) {
                            await this.carModel.findByIdAndUpdate(userActiveShift.car, {
                                inUse: false,
                            });
                        }
                    }
                }
                if (syncChanges[WatermelonDBTablesEnum.RIDES].updated.length > 0) {
                    console.log('inside syncChanges[WatermelonDBTablesEnum.RIDES].updated.length > 0 ::::');
                    const rides = syncChanges[WatermelonDBTablesEnum.RIDES].updated;

                    for (const ride of rides) {
                        console.log('ride loop', ride);
                        const updateRide: any = {
                            rideId: ride.ride_id,
                            localId: ride.id,
                            user: new Types.ObjectId(String(req.user._id)),
                            note: ride.note,
                            pickupLocation: ride.pickup_location,
                            destination: ride.destination,
                            startTime: ride.start_time,
                            endTime: ride.end_time,
                            shift: new Types.ObjectId(String(userActiveShift._id)),
                            isActive: ride.is_active,
                            isDeleted: ride.is_deleted,
                            isCancelled: ride.is_cancelled,
                        };
                        console.log(updateRide, 'updateRideBody', userActiveShift._id, 'shift id');

                        const updatedRide = await this.rideModel.findOneAndUpdate(
                            {
                                localId: ride.id,
                                shift: userActiveShift._id,
                            },
                            { $set: updateRide },
                            { new: true },
                        );

                        console.log(updatedRide, 'updatedRide');
                    }
                }
                if (syncChanges[WatermelonDBTablesEnum.PAYMENT_METHODS].created.length > 0) {
                    console.log('inside syncChanges[WatermelonDBTablesEnum.PAYMENT_METHODS].created.length > 0 ::::');
                    const paymentMethods = syncChanges[WatermelonDBTablesEnum.PAYMENT_METHODS].created;

                    const bulkOps = [];
                    const groupedPaymentMethods = {};
                    for (const payment of paymentMethods) {
                        if (!groupedPaymentMethods.hasOwnProperty(payment.ride_id)) {
                            groupedPaymentMethods[payment.ride_id] = [];
                        }
                        console.log(payment.id, 'local payment id');
                        console.log(payment.ride_id, 'local payment ride id');
                        const paymentMethod = {
                            localId: payment.id,
                            localRideId: payment.ride_id,
                            paymentMethod: payment.payment_method,
                            price: payment.price,
                            isDeleted: payment.is_deleted,
                        };
                        groupedPaymentMethods[payment.ride_id].push(paymentMethod);
                        console.log({ paymentMethod });
                    }

                    for (const rideId of Object.keys(groupedPaymentMethods)) {
                        const updateOperation = {
                            $push: {
                                paymentMethods: { $each: groupedPaymentMethods[rideId] },
                            },
                        };

                        bulkOps.push({
                            updateOne: {
                                filter: { localId: rideId },
                                update: updateOperation,
                            },
                        });
                    }

                    if (bulkOps.length > 0) {
                        const bulkOpsResponse = await this.rideModel.bulkWrite(bulkOps);
                        console.log(
                            'Matched count in the created array of payment methods:',
                            bulkOpsResponse.matchedCount,
                        );
                        console.log(
                            'Modified count in the created array of payment methods:',
                            bulkOpsResponse.modifiedCount,
                        );
                        if (bulkOpsResponse.isOk()) {
                            userActiveShift = await this.shiftModel.findByIdAndUpdate(
                                userActiveShift._id,
                                { totalPayment: shift.total_payment },
                                { new: true },
                            );
                        }
                    }
                }
                console.log(
                    syncChanges[WatermelonDBTablesEnum.PAYMENT_METHODS].updated,
                    'updated array of payment methods',
                    syncChanges[WatermelonDBTablesEnum.PAYMENT_METHODS].updated.length,
                );
                if (syncChanges[WatermelonDBTablesEnum.PAYMENT_METHODS].updated.length > 0) {
                    console.log('inside syncChanges[WatermelonDBTablesEnum.PAYMENT_METHODS].updated.length > 0 :::');
                    const paymentMethods = syncChanges[WatermelonDBTablesEnum.PAYMENT_METHODS].updated;

                    const bulkOps: any[] = [];
                    const groupedPaymentMethods: any = {};
                    for (const payment of paymentMethods) {
                        if (!groupedPaymentMethods.hasOwnProperty(payment.ride_id)) {
                            groupedPaymentMethods[payment.ride_id] = [];
                        }
                        const paymentMethod = {
                            localId: payment.id,
                            localRideId: payment.ride_id,
                            paymentMethod: payment.payment_method,
                            price: payment.price,
                            isDeleted: payment.is_deleted,
                        };
                        groupedPaymentMethods[payment.ride_id].push(paymentMethod);
                    }

                    for (const [rideId, payments] of Object.entries(groupedPaymentMethods)) {
                        (payments as any[]).forEach((payment: any) => {
                            bulkOps.push({
                                updateOne: {
                                    filter: {
                                        localId: rideId,
                                        'paymentMethods.localId': payment.localId,
                                    },
                                    update: {
                                        $set: {
                                            'paymentMethods.$.localId': payment.localId,
                                            'paymentMethods.$.localRideId': payment.localRideId,
                                            'paymentMethods.$.paymentMethod': payment.paymentMethod,
                                            'paymentMethods.$.price': payment.price,
                                            'paymentMethods.$.isDeleted': payment.isDeleted,
                                        },
                                    },
                                },
                            });
                        });
                    }

                    if (bulkOps.length > 0) {
                        const bulkOpsResponse = await this.rideModel.bulkWrite(bulkOps);
                        console.log(bulkOpsResponse, 'bulkOpsResponse update payment method');
                        if (bulkOpsResponse.isOk()) {
                            console.log('Matched count:', bulkOpsResponse.matchedCount);
                            console.log('Modified count:', bulkOpsResponse.modifiedCount);
                            userActiveShift = await this.shiftModel.findByIdAndUpdate(
                                userActiveShift._id,
                                { totalPayment: shift.total_payment },
                                { new: true },
                            );
                        }
                    }
                }
                if (syncChanges[WatermelonDBTablesEnum.LOGS].created.length > 0) {
                    console.log('inside syncChanges[WatermelonDBTablesEnum.LOGS].created.length > 0 :::');
                    const logs = syncChanges[WatermelonDBTablesEnum.LOGS].created;

                    for (const log of logs) {
                        console.log({ log }, 'log inside created array');
                        const logData = JSON.parse(log?.data);
                        console.log({ logData });
                        this.logger.info(log?.message ?? '', {
                            created_at: new Date(log?.created_at),
                            created_by: req.user._id,
                            local_shift_id: log?.shift_id,
                            local_ride_id: log?.ride_id,
                            old_value: logData?.previous,
                            new_value: {
                                ...logData?.current,
                                userId: req.user._id,
                            },
                        });
                    }
                }

                return {
                    success: true,
                    status: HttpStatus.OK,
                    message: 'synchronization has been done',
                    data: userActiveShift,
                };
            }
        } catch (e: unknown) {
            console.log(e, 'error while pushing');
            throw e;
        }
    }

    async syncPullChanges(req: Request, query: any) {
        const { lastPulledAt } = query;
        const currentTimestamp: number = Date.now();

        try {
            if (lastPulledAt === 'null')
                return {
                    changes: {},
                    timestamp: currentTimestamp,
                };
            const userActiveShift = await this.shiftModel.findOne({
                user: req.user._id,
                status: 'OPEN',
            });
            console.log({ userActiveShift }, 'pull changes active shift from db', req.user._id);

            const changes: any = {
                shifts: {
                    created: [],
                    updated: [],
                    deleted: [],
                },
                rides: {
                    created: [],
                    updated: [],
                    deleted: [],
                },
                payment_methods: {
                    created: [],
                    updated: [],
                    deleted: [],
                },
                shift_informations: {
                    created: [],
                    updated: [],
                    deleted: [],
                },
            };

            // Fetch created, updated shifts
            const fetchedShifts = await this.shiftModel.find({ user: req.user._id, status: 'OPEN' }).lean();
            fetchedShifts.forEach((shift: any) => {
                if (shift.createdAt > new Date(lastPulledAt)) {
                    changes.shifts.created.push(this.transformShiftToWaterMelonDB(shift));
                } else if (shift.updatedAt > new Date(lastPulledAt) && shift.createdAt <= new Date(lastPulledAt)) {
                    changes.shifts.updated.push(this.transformShiftToWaterMelonDB(shift));
                }
            });

            // Fetch created, updated rides
            const fetchedRides = await this.rideModel.find({ user: req.user._id, shift: userActiveShift._id }).lean();
            fetchedRides.forEach((ride: any) => {
                if (ride.createdAt > new Date(lastPulledAt)) {
                    changes.rides.created.push(this.transformRideToWaterMelonDB(req.user._id, ride));
                } else if (ride.updatedAt > new Date(lastPulledAt) && ride.createdAt <= new Date(lastPulledAt)) {
                    changes.rides.updated.push(this.transformRideToWaterMelonDB(req.user._id, ride));
                }
            });

            // Fetch created, updated payment methods
            const allPaymentMethods = await this.rideModel
                .find({
                    user: req.user._id,
                    shift: userActiveShift._id,
                })
                .lean();
            allPaymentMethods.forEach((ride) => {
                ride.paymentMethods.forEach((paymentMethod: any) => {
                    if (paymentMethod.createdAt > new Date(lastPulledAt)) {
                        changes.payment_methods.created.push(this.transformPaymentMethodToWaterMelonDB(paymentMethod));
                    } else if (
                        paymentMethod.updatedAt > new Date(lastPulledAt) &&
                        paymentMethod.createdAt <= new Date(lastPulledAt)
                    ) {
                        changes.payment_methods.updated.push(this.transformPaymentMethodToWaterMelonDB(paymentMethod));
                    }
                });
            });
            return {
                changes,
                timestamp: currentTimestamp,
            };
        } catch (e: unknown) {
            console.log(e, 'error while pulling changes');
            throw e;
        }
    }
}
