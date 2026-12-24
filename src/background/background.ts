import type { DetectedMessage } from '../messages.ts';

chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(console.error);

chrome.runtime.onMessage.addListener((m: DetectedMessage, sender) => {
  const tabId = sender.tab?.id;
  if (m.type !== 'detected' || tabId === undefined || sender.frameId !== 0) return;
  const on = m.docType !== 'unknown';
  void chrome.action.setBadgeText({ tabId, text: on ? '§' : '' });
  void chrome.action.setBadgeBackgroundColor({ tabId, color: '#1f4e5f' });
  void chrome.action.setTitle({ tabId, title: on ? 'Koşul metni bulundu. İncelemek için tıklayın.' : 'Koşul Pusulası' });
});
