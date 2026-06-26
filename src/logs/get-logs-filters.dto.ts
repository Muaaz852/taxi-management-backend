import { IsIn, IsOptional, IsString } from 'class-validator';

export class GetLogsFiltersDto {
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
    logId: string;

    @IsOptional()
    @IsString()
    shiftType: string;

    @IsOptional()
    @IsString()
    rideId: string;

    @IsOptional()
    @IsString()
    sortBy: string;

    @IsOptional()
    @IsIn([1, -1])
    sortOrder: 1 | -1;
}
