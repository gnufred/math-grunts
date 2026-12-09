import './campaign.css';
import { CAMPAIGN_LEVELS } from '../shared/campaign.ts';
import { primaryKey } from './control-guide.ts';
import { t } from './locale.ts';

export function levelLabel(level: number): string {
  return t('campaign.level', { level });
}

export const campaignMarkup = `
  <ol class="campaign-levels" aria-label="${t('campaign.levels')}">
    ${CAMPAIGN_LEVELS.map(level => 'format' in level ? `<li class="campaign-playable">
      <button type="button" class="mode-card" data-action="solo" data-value="${level.format}" aria-label="${t('launch.solo')} · ${levelLabel(level.number)} · ${t(level.title)}"
        aria-describedby="campaign-level-${level.number}">
        <span class="campaign-name" id="campaign-level-${level.number}"><span class="campaign-number">${levelLabel(level.number)}</span>
          <strong>${t(level.title)}</strong></span>
        <span class="campaign-play">${t('launch.solo')} ${primaryKey('confirm')}</span>
      </button>
    </li>` : `<li class="campaign-upcoming">
      <strong class="campaign-number">${levelLabel(level.number)}</strong>
      <span>${t('campaign.upcoming')}</span>
    </li>`).join('')}
  </ol>`;
