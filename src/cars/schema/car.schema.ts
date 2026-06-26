import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({
    timestamps: true,
})
export class Car extends Document {
    @Prop({
        type: String,
        required: true,
        unique: true,
    })
    carName: string;

    @Prop({ required: true, default: true })
    isActive: boolean;

    @Prop({
        type: Boolean,
        required: true,
        default: false,
    })
    inUse: boolean;
}

export const CarSchema = SchemaFactory.createForClass(Car);
