import './campaign-picker.css';
import { PLAYABLE_LEVELS } from '../shared/campaign.ts';
import type { CampaignLevelNumber } from '../shared/campaign.ts';
import { t } from './locale.ts';

export function campaignLevelOptions(hasContent: (level: CampaignLevelNumber) => boolean): string {
  return PLAYABLE_LEVELS.filter(level => hasContent(level.number)).map(({ number, title }) =>
    `<option value="${number}">${t('campaign.level', { level: number })} · ${t(title)}</option>`).join('');
}
