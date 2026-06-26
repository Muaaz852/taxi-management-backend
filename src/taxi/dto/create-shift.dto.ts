import { IsNotEmpty, IsNumber, IsString } from 'class-validator';

export class CreateShiftDto {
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

    @IsNotEmpty()
    @IsString()
    schicht: string;

    @IsNotEmpty()
    @IsString()
    car: string;
}
