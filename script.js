// Portfolio concierge — preserved from the original site, with resilient element guards.
const chat = document.getElementById('portfolioChat');
const chatLauncher = document.getElementById('chatLauncher');
const chatPanel = document.getElementById('chatPanel');
const chatClose = document.getElementById('chatClose');
const chatBody = document.getElementById('chatBody');
const chatForm = document.getElementById('chatForm');
const chatInput = document.getElementById('chatInput');
const chatSend = document.getElementById('chatSend');
const chatQuick = document.getElementById('chatQuick');
const chatHandoff = document.getElementById('chatHandoff');
const chatWithKat = document.getElementById('chatWithKat');
const chatPersonalReply = document.getElementById('chatPersonalReply');
const chatName = document.getElementById('chatName');
const chatAvatar = document.getElementById('chatAvatar');
const chatStatus = document.getElementById('chatStatus');
const chatDisclosure = document.getElementById('chatDisclosure');
const configuredChatApi = document.querySelector('meta[name="kat-chat-api"]')?.content.trim();
const localChatPreview = ['localhost', '127.0.0.1'].includes(window.location.hostname);
const chatApi = configuredChatApi || (localChatPreview ? 'http://127.0.0.1:8787' : '');

let chatMode = 'lexi';
let chatBusy = false;
let intakeComplete = false;
let intakeQuestions = 0;
let intakeStage = 'collecting';
let confirmIntakeButton;
const chatConversation = [];
const conversationId = window.crypto.randomUUID?.();

const scrollChat = () => chatBody?.scrollTo({ top: chatBody.scrollHeight, behavior: 'smooth' });

const openChat = () => {
  chat?.classList.add('open');
  chatPanel?.setAttribute('aria-hidden', 'false');
  chatLauncher?.setAttribute('aria-expanded', 'true');
  window.setTimeout(() => chatInput?.focus(), 260);
};

const closeChat = () => {
  chat?.classList.remove('open');
  chatPanel?.setAttribute('aria-hidden', 'true');
  chatLauncher?.setAttribute('aria-expanded', 'false');
  chatLauncher?.focus();
};

const addChatMessage = (content, role, label) => {
  if (!chatBody) return null;
  const message = document.createElement('div');
  message.className = `chat__message chat__message--${role}`;
  if (label) {
    const name = document.createElement('span');
    name.className = 'chat__message-name';
    name.textContent = label;
    message.appendChild(name);
  }
  const paragraph = document.createElement('p');
  paragraph.textContent = content;
  message.appendChild(paragraph);
  chatBody.appendChild(message);
  scrollChat();
  return message;
};

const addChatResources = (message, resources) => {
  if (!message || !Array.isArray(resources) || !resources.length) return;
  const list = document.createElement('ul');
  list.style.margin = '0.55em 0 0';
  list.style.paddingInlineStart = '1.2em';
  for (const resource of resources) {
    if (typeof resource.url !== 'string' || typeof resource.label !== 'string') continue;
    if (!/^(https:\/\/|mailto:)/i.test(resource.url)) continue;
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = resource.url;
    link.textContent = resource.affiliate ? `${resource.label} (affiliate link)` : resource.label;
    link.style.textDecoration = 'underline';
    if (link.protocol === 'https:') {
      link.target = '_blank';
      link.rel = resource.affiliate ? 'sponsored nofollow noopener' : 'nofollow noopener';
    }
    item.appendChild(link);
    list.appendChild(item);
  }
  if (!list.children.length) return;
  message.appendChild(list);
  if (resources.some(resource => resource.affiliate)) {
    const disclosure = document.createElement('small');
    disclosure.textContent = 'We may earn a commission if you sign up through an affiliate link.';
    message.appendChild(disclosure);
  }
  scrollChat();
};

const showChatTyping = () => {
  if (!chatBody) return null;
  const typing = document.createElement('div');
  typing.className = 'chat__typing';
  typing.setAttribute('aria-label', 'Preparing a reply');
  typing.innerHTML = '<span></span><span></span><span></span>';
  chatBody.appendChild(typing);
  scrollChat();
  return typing;
};

const setChatBusy = (busy) => {
  chatBusy = busy;
  if (chatInput) chatInput.disabled = busy;
  if (chatSend) chatSend.disabled = busy;
  if (confirmIntakeButton) confirmIntakeButton.disabled = busy;
  if (chatStatus) {
    chatStatus.textContent = busy ? 'Preparing a reply…' : chatMode === 'kat' ? 'Portfolio chat' : intakeComplete ? 'Intake complete' : 'Kat’s AI assistant';
  }
};

const revealHandoff = (handoffReady) => {
  if (chatMode !== 'lexi' || !handoffReady || !chatHandoff) return;
  intakeComplete = true;
  chatHandoff.hidden = false;
  if (chatStatus) chatStatus.textContent = 'Intake complete';
  scrollChat();
};

const sendChatMessage = async (content) => {
  const clean = content.trim();
  if (!clean || chatBusy) return;

  if (chatQuick) chatQuick.hidden = true;
  const sentMessage = addChatMessage(clean, 'user');
  chatConversation.push({ role: 'user', content: clean });
  if (chatInput) {
    chatInput.value = '';
    chatInput.style.height = 'auto';
  }
  setChatBusy(true);
  const typing = showChatTyping();
  const started = Date.now();

  try {
    if (!chatApi) throw new Error('Chat connection is being finalized.');
    const response = await fetch(`${chatApi}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: chatMode,
        conversationId,
        messages: chatConversation.slice(-16),
        ...(chatMode === 'lexi' && { intakeQuestions, intakeStage }),
      }),
      signal: AbortSignal.timeout(30_000),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || 'Chat is unavailable.');

    const reply = String(payload.content || '').trim();
    if (!reply) throw new Error('The assistant did not return a reply.');
    const naturalPause = Math.min(3200, 850 + reply.length * 8);
    const remaining = naturalPause - (Date.now() - started);
    if (remaining > 0) await new Promise((resolve) => window.setTimeout(resolve, remaining));
    typing?.remove();
    const label = chatMode === 'kat' ? 'Kat Arbiz' : 'Lexi · AI assistant';
    const replyMessage = addChatMessage(reply, 'assistant', label);
    addChatResources(replyMessage, payload.resources);
    confirmIntakeButton?.remove();
    confirmIntakeButton = undefined;
    if (chatMode === 'lexi') {
      intakeQuestions = payload.intakeQuestions ?? intakeQuestions;
      intakeStage = payload.intakeStage ?? 'collecting';
      if (intakeStage === 'review' && replyMessage) {
        confirmIntakeButton = document.createElement('button');
        confirmIntakeButton.type = 'button';
        confirmIntakeButton.textContent = 'Confirm recap';
        confirmIntakeButton.className = 'button button--secondary';
        confirmIntakeButton.style.marginTop = '0.75em';
        confirmIntakeButton.addEventListener('click', () => void sendChatMessage('I confirm this recap. Please continue.'));
        replyMessage.appendChild(confirmIntakeButton);
        scrollChat();
      }
    }
    chatConversation.push({ role: 'assistant', content: reply, intakeStage: payload.intakeStage });
    revealHandoff(payload.handoffReady === true);
  } catch (error) {
    typing?.remove();
    chatConversation.pop();
    sentMessage?.remove();
    if (chatInput) chatInput.value = clean;
    const fallback = error?.name === 'TimeoutError'
      ? 'The assistant took too long to reply.'
      : 'The assistant could not reply right now.';
    const notice = addChatMessage(`${fallback} Your message is ready to retry. `, 'assistant', 'Chat notice');
    if (notice) {
      const email = document.createElement('a');
      email.href = `mailto:kat.hervera@gmail.com?subject=Portfolio%20inquiry&body=${encodeURIComponent(clean)}`;
      email.textContent = 'Email Kat instead';
      email.style.textDecoration = 'underline';
      notice.querySelector('p')?.appendChild(email);
    }
  } finally {
    setChatBusy(false);
    chatInput?.focus();
  }
};

chatLauncher?.addEventListener('click', openChat);
chatClose?.addEventListener('click', closeChat);
chatForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  void sendChatMessage(chatInput?.value || '');
});
chatInput?.addEventListener('input', () => {
  chatInput.style.height = 'auto';
  chatInput.style.height = `${Math.min(chatInput.scrollHeight, 92)}px`;
});
chatInput?.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    chatForm?.requestSubmit();
  }
});
chatQuick?.addEventListener('click', (event) => {
  const option = event.target.closest('[data-chat-prompt]');
  if (option) void sendChatMessage(option.dataset.chatPrompt || '');
});

chatWithKat?.addEventListener('click', () => {
  if (chatBusy) return;
  if (chatHandoff) chatHandoff.hidden = true;
  chatMode = 'kat';
  if (chat) chat.dataset.mode = 'kat';
  if (chatName) chatName.textContent = 'Kat Arbiz';
  if (chatAvatar) chatAvatar.textContent = 'KA';
  chatPanel?.setAttribute('aria-label', 'Chat with Kat Arbiz');
  if (chatInput) chatInput.placeholder = 'Continue your project conversation…';
  if (chatDisclosure) chatDisclosure.textContent = 'Kat Arbiz is an AI agent. Kat can review saved messages and AI replies for follow-up.';
  addChatMessage('You’re now chatting with Kat Arbiz.', 'notice');
  setChatBusy(false);
  chatInput?.focus();
});

chatPersonalReply?.addEventListener('click', () => {
  const recap = chatConversation.findLast((message) => message.intakeStage === 'review')?.content;
  const visitorNotes = chatConversation.filter((message) => message.role === 'user').map((message) => `- ${message.content}`).join('\n');
  const subject = encodeURIComponent('Portfolio inquiry — personal follow-up requested');
  const details = recap ? `Confirmed recap:\n${recap}\n\n` : '';
  const body = encodeURIComponent(`Hi Kat,\n\nI would like a personal follow-up about my project.\n\n${details}What I shared in chat:\n${visitorNotes || '- I would like to discuss a project.'}\n\nThank you.`);
  window.location.href = `mailto:kat.hervera@gmail.com?subject=${subject}&body=${body}`;
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && chat?.classList.contains('open')) closeChat();
});
