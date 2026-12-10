import { SITE_BASE } from '../client/site.ts';
import { inspectionParams, readInspection } from './inspection.ts';

const oldParams = new URLSearchParams(location.search);
const { exhibit, view, level } = readInspection(oldParams);
const params = inspectionParams(exhibit.id, view, oldParams.get('lang'), level);
location.replace(`${SITE_BASE}junk-yard/?${params.toString()}`);
