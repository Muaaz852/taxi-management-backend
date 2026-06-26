import { IsString, IsNotEmpty, IsArray, ValidateNested, IsOptional, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';

class PaymentMethodDTO {
    @IsString()
    @IsNotEmpty()
    localId: string;

    @IsString()
    @IsNotEmpty()
    localRideId: string;

    @IsString()
    @IsNotEmpty()
    paymentMethod: string;

    @IsNotEmpty()
    price: number;

    @IsBoolean()
    @IsNotEmpty()
    isDeleted: boolean;
}

export class CreateShiftRideDto {
    @IsString()
    @IsNotEmpty()
    pickupLocation: string;

    @IsString()
    @IsNotEmpty()
    destination: string;

    @IsString()
    note: string;

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => PaymentMethodDTO)
    paymentMethods: PaymentMethodDTO[];

    @IsArray()
    @IsOptional()
    @Type(() => PaymentMethodDTO)
    updatedPaymentMethods: PaymentMethodDTO[];

    @IsArray()
    @IsOptional()
    @Type(() => PaymentMethodDTO)
    newPaymentMethods: PaymentMethodDTO[];

    @IsArray()
    @IsOptional()
    @Type(() => PaymentMethodDTO)
    deletedPaymentMethods: PaymentMethodDTO[];

    @IsString()
    @IsNotEmpty()
    shiftId: string;

    @IsString()
    @IsOptional()
    localShiftId: string;
}
