import { loadConfigFromEnv } from './configuration.env';

export default () => loadConfigFromEnv({ required: true });
