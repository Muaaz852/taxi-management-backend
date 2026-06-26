import { IsNotEmpty, IsString, MinLength } from "class-validator";

export class ResetPasswordDto {
    @IsString()
    @IsNotEmpty({ message: "password should not be an empty" })
    @MinLength(4, {message: "password should not be of length 4"})
    newPassword: string;
}