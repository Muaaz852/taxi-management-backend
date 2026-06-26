import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';
import { Role } from './roleSchema';

@Schema({ timestamps: true })
export class User extends Document {
    @Prop({ required: true, unique: true })
    username: string;

    @Prop()
    email?: string;

    @Prop({ required: true })
    password: string;

    @Prop({ type: [{ type: MongooseSchema.Types.ObjectId, ref: Role.name }] })
    roles: Types.ObjectId[];

    @Prop({ required: true, default: true })
    isActive: boolean;
}

export const UserSchema = SchemaFactory.createForClass(User);
