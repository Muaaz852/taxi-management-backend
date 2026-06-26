import {
    IsArray, IsBoolean,
    IsEmail,
    IsNotEmpty,
    IsOptional,
    IsString,
    MinLength,
} from 'class-validator';

export class EditUserDto {
    @IsOptional()
    @IsString()
    username: string;

    @IsOptional()
    @IsBoolean()
    isActive: boolean;

    @IsOptional()
    @IsString()
    @IsNotEmpty({ message: 'Password is missing' })
    @MinLength(4, { message: 'Password is too short' })
    password: string;

    @IsArray()
    @IsOptional()
    role?: [];
}
