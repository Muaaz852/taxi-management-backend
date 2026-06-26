import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import configuration from './config/configuration';
import { AuthModule } from './auth/auth.module';
import { TaxiModule } from './taxi/taxi.module';
import { DefaultRecordService } from './services/default-record.service';
import { User, UserSchema } from './auth/schema/userSchema';
import { Role, RoleSchema } from './auth/schema/roleSchema';
import { UserModule } from './user/user.module';
import { CarsModule } from './cars/cars.module';
import { WinstonModule } from 'nest-winston';
import { LogsModule } from './logs/logs.module';
import * as winston from 'winston';
import 'winston-mongodb';
import { Suggestion, SuggestionSchema } from './taxi/schema/notice-suggestion.schema';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            load: [configuration],
            ignoreEnvFile: process.env.NODE_ENV === 'production',
            envFilePath: ['.env.local', '.env'],
        }),
        MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
        MongooseModule.forFeature([{ name: Role.name, schema: RoleSchema }]),
        MongooseModule.forFeature([{ name: Suggestion.name, schema: SuggestionSchema }]),
        MongooseModule.forRootAsync({
            useFactory: async (configService: ConfigService) => ({
                uri: configService.get<string>('DB_URI'),
                useNewUrlParser: true,
                useUnifiedTopology: true,
            }),
            inject: [ConfigService],
        }),
        WinstonModule.forRootAsync({
            imports: [ConfigModule],
            useFactory: (configService: ConfigService) => ({
                transports: [
                    new winston.transports.MongoDB({
                        db: configService.get<string>('DB_URI'),
                        collection: 'logs',
                        options: { useUnifiedTopology: true },
                        level: 'info',
                        format: winston.format.combine(
                            winston.format.timestamp(),
                            winston.format.json(),
                            // winston.format.metadata({ fillExcept: ['message', 'level', 'timestamp', 'label'] }),
                            winston.format.metadata(),
                        ),
                    }),
                ],
            }),
            inject: [ConfigService],
        }),
        AuthModule,
        TaxiModule,
        UserModule,
        CarsModule,
        LogsModule,
    ],
    controllers: [AppController],
    providers: [AppService, DefaultRecordService],
})
export class AppModule {}
