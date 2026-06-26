import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';
import { User } from 'src/auth/schema/userSchema';
import { Shift } from 'src/taxi/schema/shift.schema';

@Schema({ timestamps: true })
class PaymentMethod {
    @Prop({
        type: String,
        required: false,
        default: null,
    })
    localId: string;

    @Prop({ type: String })
    localRideId: string;

    @Prop({ type: String, required: true })
    paymentMethod: string;

    @Prop({ required: true })
    price: number;

    @Prop({ required: false, default: false })
    isDeleted: boolean;
}

const PaymentMethodSchema = SchemaFactory.createForClass(PaymentMethod);

@Schema({ timestamps: true })
export class ShiftRide extends Document {
    @Prop({
        type: String,
        required: false,
        default: null,
    })
    localId: string;

    @Prop({
        type: String,
        required: false,
        default: null,
    })
    localShiftId: string;

    @Prop()
    startTime: number;

    @Prop()
    endTime: number;

    @Prop()
    rideId: string;

    @Prop()
    pickupLocation: string;

    @Prop()
    destination: string;

    @Prop()
    note: string;

    @Prop({
        type: [PaymentMethodSchema],
        required: true,
    })
    paymentMethods: PaymentMethod[];

    @Prop({
        type: MongooseSchema.Types.ObjectId,
        ref: User.name,
        required: true,
    })
    user: User;

    @Prop({
        type: Boolean,
    })
    isDeleted: boolean;

    @Prop({
        type: Boolean,
    })
    isCancelled: boolean;

    @Prop({
        type: MongooseSchema.Types.ObjectId,
        ref: 'Shift',
        required: true,
    })
    shift: Shift;

    @Prop({ required: true, default: true })
    isActive: boolean;
}

export const ShiftRideSchema = SchemaFactory.createForClass(ShiftRide);
