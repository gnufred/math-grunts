import manifest from '../../package.json' with { type: 'json' };

export const APP_VERSION = manifest.version;

// Revision 4 shares the boosted flight curve and fixed debris stations.
// Older clients would draw the tunnel and collisions at different positions.
export const PROTOCOL_VERSION = 4;
