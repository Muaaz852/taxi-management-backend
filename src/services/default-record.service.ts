import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from 'src/auth/schema/userSchema';
import * as bcrypt from 'bcrypt';
import { ConfigService } from '@nestjs/config';
import { Role } from 'src/auth/schema/roleSchema';
import { RoleEnum } from 'src/core/constants/decorator-role.enum';
import { Suggestion } from '../taxi/schema/notice-suggestion.schema';
import { SuggestionTypeEnum } from '../core/constants/suggestion-type.enum';

@Injectable()
export class DefaultRecordService {
    constructor(
        @InjectModel(User.name) private readonly userModel: Model<User>,
        @InjectModel(Role.name) private readonly roleModel: Model<Role>,
        @InjectModel(Suggestion.name) private readonly suggestionModel: Model<Suggestion>,
        private readonly configService: ConfigService,
    ) {}

    async createDefaultAppRecords(): Promise<void> {
        try {
            await this.createDefaultAdminRecordAndDefaultRoles();
            await this.createDefaultNoticeSuggestionIfNotExist();
        } catch (error) {
            throw error;
        }
    }

    private async createDefaultAdminRecordAndDefaultRoles(): Promise<void> {
        await this.createDefaultRolesIfNotExist();
        await this.createDefaultAdminIfNotExist();
    }

    private async createDefaultRolesIfNotExist(): Promise<void> {
        const rolesExist = await this.roleModel.exists({});
        if (!rolesExist) {
            const defaultRoles = Object.values(RoleEnum).map((role) => ({ role }));
            await this.roleModel.create(defaultRoles);
            console.log('Default roles created');
        }
    }

    private async createDefaultAdminIfNotExist(): Promise<void> {
        const usersExist = await this.userModel.exists({});
        if (!usersExist) {
            await this.createAdminUser();
        } else {
            await this.ensureAdminRoleForFirstUser();
        }
    }

    private async createDefaultNoticeSuggestionIfNotExist(): Promise<void> {
        const rideSuggestionRecords = [
            { type: SuggestionTypeEnum.RIDE_NOTICE, suggestion: 'Ride Notice 1 Suggestion' },
            { type: SuggestionTypeEnum.RIDE_NOTICE, suggestion: 'Ride Notice 2 Suggestion' },
            { type: SuggestionTypeEnum.RIDE_NOTICE, suggestion: 'Ride Notice 3 Suggestion' },
        ];
        const shiftSuggestionRecords = [
            { type: SuggestionTypeEnum.SHIFT_NOTICE, suggestion: 'Shift Notice 1 Suggestion' },
            { type: SuggestionTypeEnum.SHIFT_NOTICE, suggestion: 'Shift Notice 2 Suggestion' },
            { type: SuggestionTypeEnum.SHIFT_NOTICE, suggestion: 'Shift Notice 3 Suggestion' },
        ];
        const pickupSuggestionRecords = [
            { type: SuggestionTypeEnum.PICKUP, suggestion: 'Pickup 1 Suggestion' },
            { type: SuggestionTypeEnum.PICKUP, suggestion: 'Pickup 2 Suggestion' },
            { type: SuggestionTypeEnum.PICKUP, suggestion: 'Pickup 3 Suggestion' },
        ];
        const destinationSuggestionRecords = [
            { type: SuggestionTypeEnum.DESTINATION, suggestion: 'Destination 1 Suggestion' },
            { type: SuggestionTypeEnum.DESTINATION, suggestion: 'Destination 2 Suggestion' },
            { type: SuggestionTypeEnum.DESTINATION, suggestion: 'Destination 3 Suggestion' },
        ];

        const suggestions = await this.suggestionModel.find({});
        if (suggestions.length === 0) {
            const response = await this.suggestionModel.insertMany([
                ...rideSuggestionRecords,
                ...shiftSuggestionRecords,
                ...pickupSuggestionRecords,
                ...destinationSuggestionRecords,
            ]);
            console.log(response, 'suggestion response');
            console.log('Suggestions inserted successfully');
        } else {
            console.log('Suggestions already exist');
        }
    }

    private async createAdminUser(): Promise<void> {
        const adminPassword = this.configService.get<string>('ADMIN_PASSWORD');
        const hashedPassword = await bcrypt.hash(adminPassword, 10);
        const adminRole = await this.roleModel.findOne({ role: RoleEnum.ADMIN });
        const adminUsername = this.configService.get<string>('ADMIN_USER_NAME');
        const adminEmail = this.configService.get<string>('ADMIN_EMAIL');

        await this.userModel.create({
            role: 'ADMIN',
            username: adminUsername,
            email: adminEmail,
            password: hashedPassword,
            roles: [adminRole._id],
        });

        console.log('Default admin user created');
    }

    private async ensureAdminRoleForFirstUser(): Promise<void> {
        const userWithAdminRole = await this.userModel.aggregate([
            {
                $lookup: {
                    from: 'roles',
                    localField: 'roles',
                    foreignField: '_id',
                    as: 'roles',
                },
            },
            {
                $match: {
                    'roles.role': 'ADMIN',
                },
            },
            {
                $limit: 1,
            },
            {
                $project: {
                    _id: 0,
                    role: { $arrayElemAt: ['$roles.role', 0] },
                },
            },
        ]);

        if (userWithAdminRole.length > 0) {
            console.log('Admin user already exists');
        } else {
            await this.createAdminUser();
        }
    }
}
