import { IsObject } from 'class-validator';

export class SyncShiftDto {
    @IsObject()
    changes: any;
}
