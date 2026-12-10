import { REPOSITORY_URL } from '../shared/version.ts';
import { keyShortcuts, primaryKey } from './control-guide.ts';
import { escapeHtml, requireElement } from './dom.ts';
import { t } from './locale.ts';

const START_SERVER = 'npm exec --yes --package="./gnufred-math-grunts-VERSION.tgz" -- math-grunts';
const START_TUNNEL = 'cloudflared tunnel --url http://127.0.0.1:5173';
const QUICK_TUNNEL_DOCS = 'https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/';

function externalLink(url: string, label: string): string {
  return `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}<span class="visually-hidden"> (${t('common.opensInNewTab')})</span></a>`;
}

function commandMarkup(command: string, copyLabel: string): string {
  return `
    <div class="hosting-command">
      <pre><code>${escapeHtml(command)}</code></pre>
      <button type="button" class="text-button" aria-label="${copyLabel}">${t('hosting.copy')}</button>
      <span class="hosting-copy-status" role="status"></span>
    </div>`;
}

export const multiplayerHelpMarkup = `
  <dialog id="multiplayer-help" class="controls-dialog hosting-dialog heavy-panel"
    aria-labelledby="hosting-title" aria-describedby="hosting-intro">
    <header class="controls-header">
      <h2 id="hosting-title" tabindex="-1" autofocus>${t('hosting.title')}</h2>
      <form method="dialog">
        <button type="submit" class="text-button" aria-keyshortcuts="${keyShortcuts('back')}">${t('common.close')} ${primaryKey('back')}</button>
      </form>
    </header>
    <div class="controls-content hosting-content" tabindex="0">
      <p id="hosting-intro">${t('hosting.intro')}</p>
      <ol class="hosting-steps">
        <li>
          <h3>${t('hosting.serverTitle')}</h3>
          <p>${t('hosting.downloads', {
            node: externalLink('https://nodejs.org/en/download', t('hosting.node')),
            release: externalLink(`${REPOSITORY_URL}/releases/latest`, t('hosting.release')),
          })}</p>
          <p>${t('hosting.serverCommand', { version: '<code>VERSION</code>' })}</p>
          ${commandMarkup(START_SERVER, t('hosting.copyServer'))}
        </li>
        <li>
          <h3>${t('hosting.tunnelTitle')}</h3>
          <p>${t('hosting.tunnelCommand', { cloudflared: externalLink('https://developers.cloudflare.com/tunnel/downloads/', 'cloudflared') })}</p>
          ${commandMarkup(START_TUNNEL, t('hosting.copyTunnel'))}
          <p>${t('hosting.tunnelAddress', { domain: '<code>trycloudflare.com</code>' })}</p>
        </li>
        <li>
          <h3>${t('hosting.inviteTitle')}</h3>
          <p>${t('hosting.invite', {
            host: `<strong>${t('launch.createCrew')}</strong>`,
            copy: `<strong>${t('bay.copyInvite')}</strong>`,
            join: `<strong>${t('launch.joinCrew')}</strong>`,
          })}</p>
          <p>${t('hosting.keepRunning')}</p>
        </li>
      </ol>
      <p class="hosting-docs">${externalLink(QUICK_TUNNEL_DOCS, t('hosting.tunnelDocs'))}</p>
    </div>
  </dialog>`;

async function copyCommand(code: HTMLElement, status: HTMLElement): Promise<void> {
  try {
    await navigator.clipboard.writeText(code.textContent);
    status.textContent = t('hosting.copied');
  } catch {
    const selection = document.getSelection();
    const range = document.createRange();
    range.selectNodeContents(code);
    selection?.removeAllRanges();
    selection?.addRange(range);
    status.textContent = t('hosting.copyManually');
  }
}

export function bindMultiplayerHelp(dialog: HTMLDialogElement): void {
  const statuses: HTMLElement[] = [];
  for (const block of dialog.querySelectorAll('.hosting-command')) {
    const code = requireElement(block, 'code');
    const status = requireElement(block, '[role="status"]');
    statuses.push(status);
    requireElement(block, 'button').addEventListener('click', () => { void copyCommand(code, status); });
  }
  const content = requireElement(dialog, '.hosting-content');
  dialog.addEventListener('close', () => {
    for (const status of statuses) status.textContent = '';
    content.scrollTop = 0;
  });
}
