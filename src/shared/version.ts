import manifest from '../../package.json' with { type: 'json' };

export const APP_VERSION = manifest.version;

// Revision 3 adds authoritative debris and distinguishes collision impacts.
// The wire version only advances when older clients cannot play the new rooms.
export const PROTOCOL_VERSION = 3;
