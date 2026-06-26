import { Module } from '@nestjs/common';
import { LogsController } from './logs.controller';
import { LogsService } from './logs.service';
import { Shift, ShiftSchema } from 'src/taxi/schema/shift.schema';
import { ShiftRide, ShiftRideSchema } from 'src/taxi/schema/shift-rides.schema';
import { Car, CarSchema } from 'src/cars/schema/car.schema';
import { MongooseModule } from '@nestjs/mongoose';
import { LogSchema } from './schema/log.schema';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: 'Log', schema: LogSchema },
            { name: Shift.name, schema: ShiftSchema },
            { name: ShiftRide.name, schema: ShiftRideSchema },
        ]),
    ],
    controllers: [LogsController],
    providers: [LogsService],
})
export class LogsModule {}
