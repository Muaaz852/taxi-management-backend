import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
@Schema({ timestamps: true })
@Schema({ timestamps: true })
export class Suggestion extends Document {
    @Prop({
        type: String,
        enum: ['Ride_Notice', 'Shift_Notice', 'Pickup', 'Destination'],
        required: false,
        default: null,
    })
    type: string;

    @Prop()
    suggestion: string;

    @Prop({ required: true, default: true })
    isActive: boolean;
}

export const SuggestionSchema = SchemaFactory.createForClass(Suggestion);
