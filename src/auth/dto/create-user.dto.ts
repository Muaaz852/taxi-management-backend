import {
    IsArray,
    IsEmail,
    IsNotEmpty,
    IsOptional,
    IsString,
    MinLength,
} from 'class-validator';

export class CreateUserDto {
    @IsString()
    username: string;

    @IsString()
    @IsEmail()
    @IsOptional()
    email?: string;

    @IsString()
    @IsNotEmpty({ message: 'Password is missing' })
    @MinLength(4, { message: 'Password is too short' })
    password: string;

    @IsArray()
    @IsOptional()
    role?: [];
}
