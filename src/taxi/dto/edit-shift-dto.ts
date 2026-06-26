// dtos/update-document.dto.ts
import { IsInt, IsString, IsOptional, ValidateNested, IsNotEmpty, IsNumber } from 'class-validator';
import { Type } from 'class-transformer';

class StartEndInfoDto {
    @IsOptional()
    @IsInt()
    kilometerStand: number;

    @IsOptional()
    @IsInt()
    f01Start: number;

    @IsOptional()
    @IsInt()
    f02Start: number;

    @IsOptional()
    @IsInt()
    f03Start: number;

    @IsOptional()
    @IsInt()
    f12Start: number;

    @IsNotEmpty()
    @IsNumber()
    a01Start: number;

    @IsNotEmpty()
    @IsNumber()
    a02Start: number;

    @IsNotEmpty()
    @IsNumber()
    a03Start: number;

    @IsNotEmpty()
    @IsNumber()
    a12Start: number;

    @IsOptional()
    @IsString()
    schicht: string;
}

export class EditShiftDto {
    @IsOptional()
    @ValidateNested()
    @Type(() => StartEndInfoDto)
    startInformation?: StartEndInfoDto;

    @IsOptional()
    @ValidateNested()
    @Type(() => StartEndInfoDto)
    endInformation?: StartEndInfoDto;
}
