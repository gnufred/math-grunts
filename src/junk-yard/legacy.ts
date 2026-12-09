import { SITE_BASE } from '../client/site.ts';
import { inspectionParams, readInspection } from './inspection.ts';

const oldParams = new URLSearchParams(location.search);
const { exhibit, view } = readInspection(oldParams);
const params = inspectionParams(exhibit.id, view, oldParams.get('lang'));
location.replace(`${SITE_BASE}junk-yard/?${params.toString()}`);
