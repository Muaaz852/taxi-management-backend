import { IsAlphanumeric, IsEmail, IsHexadecimal, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class LoginUserDto {
    @IsAlphanumeric()
    @IsNotEmpty()
    username: string;

    @IsString()
    @IsNotEmpty({ message: 'password is missing' })
    @MinLength(4, { message: 'password should be of length 4' })
    password: string;
}
