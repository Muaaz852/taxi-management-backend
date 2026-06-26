import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';
import { User } from 'src/auth/schema/userSchema';
import { ShiftRide } from './shift-rides.schema';
import { ShiftStatusEnum } from '../../core/constants/shift-status.enum';
import { Car } from '../../cars/schema/car.schema';

@Schema({ timestamps: true })
class ShiftStartInformation extends Document {
    @Prop({
        type: String,
        required: false,
        default: null,
    })
    localId: string;

    @Prop()
    kilometerStand: number;

    @Prop()
    f01Start: number;

    @Prop()
    f02Start: number;

    @Prop()
    f03Start: number;

    @Prop()
    f12Start: number;

    @Prop()
    a01Start: number;

    @Prop()
    a02Start: number;

    @Prop()
    a03Start: number;

    @Prop()
    a12Start: number;

    @Prop()
    schicht: string;

    @Prop()
    car: string;
}

@Schema({ timestamps: true })
class ShiftEndInformation extends Document {
    @Prop({
        type: String,
        required: false,
        default: null,
    })
    localId: string;

    @Prop()
    kilometerStand: number;

    @Prop()
    f01Start: number;

    @Prop()
    f02Start: number;

    @Prop()
    f03Start: number;

    @Prop()
    f12Start: number;

    @Prop()
    a01Start: number;

    @Prop()
    a02Start: number;

    @Prop()
    a03Start: number;

    @Prop()
    a12Start: number;

    @Prop({
        type: String,
    })
    notice: string;
}

@Schema({ timestamps: true })
export class Shift extends Document {
    @Prop({
        type: String,
        required: false,
        default: null,
    })
    localId: string;

    @Prop()
    totalPayment: number;

    @Prop({ default: 1, unique: true })
    shiftId: number;

    @Prop({
        type: ShiftStartInformation,
        required: true,
    })
    startInformation: ShiftStartInformation;

    @Prop({
        type: ShiftEndInformation,
        default: null,
    })
    endInformation: ShiftEndInformation;

    @Prop({
        type: MongooseSchema.Types.ObjectId,
        ref: User.name,
        required: true,
    })
    user: User;

    @Prop({
        type: [
            {
                type: MongooseSchema.Types.ObjectId,
                ref: ShiftRide.name,
                required: true,
            },
        ],
    })
    rides: ShiftRide[];

    @Prop({
        type: MongooseSchema.Types.ObjectId,
        ref: Car.name,
        required: true,
    })
    car: Car;

    @Prop({
        type: String,
        enum: ShiftStatusEnum,
        default: ShiftStatusEnum.OPEN,
    })
    status: string;

    @Prop({ required: true, default: true })
    isActive: boolean;
}

export const ShiftSchema = SchemaFactory.createForClass(Shift);
