import { loadConfigFromEnv } from './configuration.env';

export default () =>
    loadConfigFromEnv({
        defaults: {
            CORS_ORIGIN: 'http://localhost:5173',
            port: 3000,
            rideIdSeed: '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ',
            rideIdCharactersCount: 6,
        },
    });
