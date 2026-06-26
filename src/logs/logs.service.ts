import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { Log } from './schema/log.schema';
import { ApiResponse } from 'src/auth/auth.service';
import { GetLogsFiltersDto } from './get-logs-filters.dto';

@Injectable()
export class LogsService {
    constructor(@InjectModel('Log') private readonly logModel: Model<Log>) {}

    async getLogs(filtersDto: GetLogsFiltersDto): Promise<ApiResponse> {
        try {
            console.log({ filtersDto });

            const { searchQuery, fromDate, toDate, car, shiftType, logId, rideId, sortBy, sortOrder } = filtersDto;

            const matchStage: any = {
                'meta.local_shift_id': { $exists: true },
                'meta.local_ride_id': { $exists: true },
            };

            if (fromDate && toDate) {
                matchStage['meta.createdAt'] = {
                    $gte: new Date(fromDate),
                    $lt: new Date(toDate),
                };
            }
            if (logId) {
                matchStage['_id'] = new mongoose.Types.ObjectId(logId);
            }

            console.log({ matchStage });

            const pipeline: any[] = [
                {
                    $match: matchStage,
                },
                {
                    $lookup: {
                        from: 'shifts',
                        localField: 'meta.local_shift_id',
                        foreignField: 'localId',
                        as: 'shiftInfo',
                    },
                },
                {
                    $unwind: {
                        path: '$shiftInfo',
                        preserveNullAndEmptyArrays: true,
                    },
                },
                {
                    $lookup: {
                        from: 'cars',
                        localField: 'shiftInfo.car',
                        foreignField: '_id',
                        as: 'carInfo',
                    },
                },
                {
                    $unwind: {
                        path: '$carInfo',
                        preserveNullAndEmptyArrays: true,
                    },
                },
                {
                    $match: car ? { 'carInfo.carName': car } : {},
                },
                {
                    $match: shiftType ? { 'shiftInfo.startInformation.schicht': shiftType } : {},
                },
                {
                    $lookup: {
                        from: 'shiftrides',
                        localField: 'meta.local_ride_id',
                        foreignField: 'localId',
                        as: 'rideInfo',
                    },
                },
                {
                    $unwind: {
                        path: '$rideInfo',
                        preserveNullAndEmptyArrays: true,
                    },
                },
                {
                    $addFields: {
                        'meta.new_value.userId': {
                            $convert: {
                                input: '$meta.new_value.userId',
                                to: 'objectId',
                                onError: null,
                                onNull: null,
                            },
                        },
                    },
                },
                {
                    $lookup: {
                        from: 'users',
                        localField: 'meta.new_value.userId',
                        foreignField: '_id',
                        as: 'userInfo',
                    },
                },
                {
                    $unwind: {
                        path: '$userInfo',
                        preserveNullAndEmptyArrays: true,
                    },
                },
                {
                    $project: {
                        'userInfo.password': 0,
                    },
                },
                {
                    $lookup: {
                        from: 'roles',
                        localField: 'userInfo.roles',
                        foreignField: '_id',
                        as: 'userRoles',
                    },
                },
                {
                    $addFields: {
                        'meta.new_value.rideId': {
                            $ifNull: ['$meta.new_value.rideId', null],
                        },
                    },
                },
                {
                    $match: rideId ? { 'meta.new_value.rideId': rideId } : {},
                },
                {
                    $match: searchQuery ? { 'userInfo.username': { $regex: new RegExp(searchQuery, 'i') } } : {},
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
                        timestamp: -1,
                    },
                };
                pipeline.push(sortStage);
            }
            const logsData = await this.logModel.aggregate(pipeline);
            console.log('pipeline', JSON.stringify(pipeline));
            console.log({ logsData });
            return {
                success: true,
                status: HttpStatus.OK,
                message: 'Get All Logs successfully',
                data: logsData,
            };
        } catch (e: unknown) {
            throw e;
        }
    }
}
