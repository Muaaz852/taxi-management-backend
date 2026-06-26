import { Module } from '@nestjs/common';
import { TaxiController } from './taxi.controller';
import { TaxiService } from './taxi.service';
import { Shift, ShiftSchema } from './schema/shift.schema';
import { MongooseModule } from '@nestjs/mongoose';
import { ShiftRide, ShiftRideSchema } from './schema/shift-rides.schema';
import { Car, CarSchema } from '../cars/schema/car.schema';
import { LogSchema } from '../logs/schema/log.schema';
import { Suggestion, SuggestionSchema } from './schema/notice-suggestion.schema';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: Shift.name, schema: ShiftSchema },
            { name: ShiftRide.name, schema: ShiftRideSchema },
            { name: Car.name, schema: CarSchema },
            { name: Suggestion.name, schema: SuggestionSchema },
            { name: 'Log', schema: LogSchema },
        ]),
    ],
    controllers: [TaxiController],
    providers: [TaxiService],
})
export class TaxiModule {}
