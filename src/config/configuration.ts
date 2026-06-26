import configurationDevelopment from './configuration.development';
import configurationLocal from './configuration.local';
import configurationProduction from './configuration.production';

export default () => {
    switch (process.env.NODE_ENV) {
        case 'local':
            return configurationLocal();
        case 'development':
            return configurationDevelopment();
        case 'production':
            return configurationProduction();
        default:
            return configurationLocal();
    }
};
