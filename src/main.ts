import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import * as cookieParser from 'cookie-parser';
import { DefaultRecordService } from './services/default-record.service';
import { ConfigService } from '@nestjs/config';
import { EnvironmentVariableTypes } from './type/environment-variable-type';
import { ValidationPipe } from '@nestjs/common';
import * as mongoose from 'mongoose';

function parseCorsOrigins(origin: string): string | string[] {
    const origins = origin.split(',').map((value) => value.trim()).filter(Boolean);
    return origins.length === 1 ? origins[0] : origins;
}

async function bootstrap() {
    const app = await NestFactory.create(AppModule);
    app.useGlobalPipes(
        new ValidationPipe({
            transform: true,
        }),
    );

    const configService = app.get(ConfigService<EnvironmentVariableTypes, true>);
    const corsOrigin = configService.get('CORS_ORIGIN', { infer: true });

    app.enableCors({
        origin: parseCorsOrigins(corsOrigin),
        credentials: true,
    });

    app.use(cookieParser());

    if (process.env.NODE_ENV !== 'production') {
        mongoose.set('debug', true);
    }

    const defaultRecordService: DefaultRecordService = app.get(DefaultRecordService);

    await defaultRecordService.createDefaultAppRecords();
    const port = configService.get('port', { infer: true });
    await app.listen(port);
}

bootstrap();
