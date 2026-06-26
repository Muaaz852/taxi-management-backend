import { ConfigService } from '@nestjs/config';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { customAlphabet } = require('fix-esm').require('nanoid');

export function generateRideId(configService: ConfigService): string {
    const rideIdSeed = configService.get<string>('rideIdSeed');
    const rideIdCharactersCount = configService.get<number>(
        'rideIdCharactersCount',
    );

    const nanoid = customAlphabet(rideIdSeed, rideIdCharactersCount);

    return nanoid();
}
