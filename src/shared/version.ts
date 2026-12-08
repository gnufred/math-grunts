import manifest from '../../package.json' with { type: 'json' };

export const APP_VERSION = manifest.version;

// Revision 5 carries lesson examples, advancement cues, and worked corrections.
export const PROTOCOL_VERSION = 5;
