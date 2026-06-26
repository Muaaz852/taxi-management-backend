import { EnvironmentVariableTypes } from 'src/type/environment-variable-type';

type LoadConfigOptions = {
    required?: boolean;
    defaults?: Partial<EnvironmentVariableTypes>;
};

function requireValue(key: string, value: string | undefined): string {
    if (!value) {
        throw new Error(`Missing required environment variable: ${key}`);
    }
    return value;
}

function parsePort(value: string | undefined, fallback: number): number {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
}

export function loadConfigFromEnv(options: LoadConfigOptions = {}): EnvironmentVariableTypes {
    const { required = false, defaults = {} } = options;

    const resolve = (key: string, fallback?: string): string | undefined =>
        process.env[key] ?? fallback;

    const dbUri = resolve('DB_URI', defaults.DB_URI);
    const jwtSecret = resolve('JWT_SECRET', defaults.JWT_SECRET);
    const adminUserName = resolve('ADMIN_USER_NAME', defaults.ADMIN_USER_NAME);
    const adminEmail = resolve('ADMIN_EMAIL', defaults.ADMIN_EMAIL);
    const adminPassword = resolve('ADMIN_PASSWORD', defaults.ADMIN_PASSWORD);
    const corsOrigin = resolve('CORS_ORIGIN', defaults.CORS_ORIGIN);
    const rideIdSeed = resolve('RIDE_ID_SEED', defaults.rideIdSeed);
    const port = parsePort(process.env.PORT ?? process.env.port, defaults.port ?? 3000);
    const rideIdCharactersCount = parsePort(
        process.env.RIDE_ID_CHARACTERS_COUNT,
        defaults.rideIdCharactersCount ?? 6,
    );

    if (required) {
        return {
            DB_URI: requireValue('DB_URI', dbUri),
            JWT_SECRET: requireValue('JWT_SECRET', jwtSecret),
            ADMIN_USER_NAME: requireValue('ADMIN_USER_NAME', adminUserName),
            ADMIN_EMAIL: requireValue('ADMIN_EMAIL', adminEmail),
            ADMIN_PASSWORD: requireValue('ADMIN_PASSWORD', adminPassword),
            CORS_ORIGIN: requireValue('CORS_ORIGIN', corsOrigin),
            port,
            rideIdSeed: rideIdSeed ?? '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ',
            rideIdCharactersCount,
        };
    }

    return {
        DB_URI: dbUri ?? '',
        JWT_SECRET: jwtSecret ?? '',
        ADMIN_USER_NAME: adminUserName ?? '',
        ADMIN_EMAIL: adminEmail ?? '',
        ADMIN_PASSWORD: adminPassword ?? '',
        CORS_ORIGIN: corsOrigin ?? 'http://localhost:5173',
        port,
        rideIdSeed: rideIdSeed ?? '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ',
        rideIdCharactersCount,
    };
}
