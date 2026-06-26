import { Schema, Document } from 'mongoose';

export const LogSchema = new Schema({
    message: String,
    level: String,
    meta: Object,
    timestamp: Date,
});

export interface Log extends Document {
    message: string;
    level: string;
    meta: object;
    timestamp: Date;
}
