import manifest from '../../package.json' with { type: 'json' };

export const APP_VERSION = manifest.version;
export const REPOSITORY_URL = 'https://github.com/gnufred/math-grunts';

export const PROTOCOL_VERSION = 25;
