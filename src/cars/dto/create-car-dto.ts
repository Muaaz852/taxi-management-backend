import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateCarDto {
    @IsNotEmpty()
    @IsString()
    carName: string;

    @IsOptional()
    @IsNotEmpty()
    @IsBoolean()
    isActive: boolean;
}
