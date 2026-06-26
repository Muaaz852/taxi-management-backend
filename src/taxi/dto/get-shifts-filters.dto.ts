import { PartialType } from '@nestjs/mapped-types';
import { GetRidesFiltersDto } from './get-rides-filters.dto';
import { IsIn, IsOptional, IsString } from 'class-validator';

export class GetShiftsFiltersDto {
    @IsOptional()
    @IsString()
    searchQuery: string;

    @IsOptional()
    @IsString()
    fromDate: string;

    @IsOptional()
    @IsString()
    toDate: string;

    @IsOptional()
    @IsString()
    car: string;

    @IsOptional()
    @IsString()
    shiftType: string;

    @IsOptional()
    @IsString()
    user: string;

    @IsOptional()
    @IsString()
    sortBy: string;

    @IsOptional()
    @IsIn([1, -1])
    sortOrder: 1 | -1;
}
