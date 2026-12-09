import manifest from '../../package.json' with { type: 'json' };

export const APP_VERSION = manifest.version;

// Revision 6 adds shield gates and reports bomb outcomes without a healing field.
export const PROTOCOL_VERSION = 6;
