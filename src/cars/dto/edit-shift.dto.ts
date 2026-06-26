import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class EditShiftDto {
    @IsNotEmpty()
    @IsNumber()
    kilometerStand: number;

    @IsNotEmpty()
    @IsNumber()
    f01Start: number;

    @IsNotEmpty()
    @IsNumber()
    f02Start: number;

    @IsNotEmpty()
    @IsNumber()
    f03Start: number;

    @IsNotEmpty()
    @IsNumber()
    a12Start: number;

    @IsOptional()
    @IsString()
    notice: string;
}
