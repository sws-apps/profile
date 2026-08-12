// ---- year ----
document.getElementById('year').textContent = new Date().getFullYear();

// ---- nav scrolled state ----
const nav = document.getElementById('nav');
const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > window.innerHeight * 0.7);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

// ---- mobile menu ----
const burger = document.getElementById('burger');
const links = document.querySelector('.nav__links');
burger.addEventListener('click', () => {
  const open = links.classList.toggle('open');
  burger.classList.toggle('x', open);
  burger.setAttribute('aria-expanded', open);
});
links.querySelectorAll('a').forEach(a =>
  a.addEventListener('click', () => {
    links.classList.remove('open');
    burger.classList.remove('x');
    burger.setAttribute('aria-expanded', false);
  })
);

// ---- hero load-in (staggered) ----
window.addEventListener('load', () => {
  document.querySelectorAll('.reveal').forEach(el => {
    const d = (el.dataset.d || 0) * 110;
    setTimeout(() => el.classList.add('in'), d);
  });
});
// fallback if load already fired
document.querySelectorAll('.reveal').forEach(el => {
  const d = (el.dataset.d || 0) * 110;
  setTimeout(() => el.classList.add('in'), d + 60);
});

// ---- scroll reveal for .fade ----
const io = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  });
}, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('.fade').forEach(el => io.observe(el));

// ---- certificate lightbox ----
const lb = document.getElementById('lightbox');
const lbImg = document.getElementById('lbImg');
const lbCap = document.getElementById('lbCap');
const closeLb = () => { lb.classList.remove('open'); lb.setAttribute('aria-hidden', 'true'); };

document.addEventListener('click', (e) => {
  const btn = e.target.closest('.cert, .shot');
  if (!btn) return;
  lbImg.src = btn.dataset.img;
  lbImg.alt = btn.dataset.cap || '';
  lbCap.innerHTML = btn.dataset.cap || '';
  lb.classList.add('open');
  lb.setAttribute('aria-hidden', 'false');
});
document.getElementById('lbClose').addEventListener('click', closeLb);
lb.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLb(); });

// ---- portfolio concierge ----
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
const chatConversation = [];

const scrollChat = () => {
  chatBody.scrollTo({ top: chatBody.scrollHeight, behavior: 'smooth' });
};

const openChat = () => {
  chat.classList.add('open');
  chatPanel.setAttribute('aria-hidden', 'false');
  chatLauncher.setAttribute('aria-expanded', 'true');
  window.setTimeout(() => chatInput.focus(), 260);
};

const closeChat = () => {
  chat.classList.remove('open');
  chatPanel.setAttribute('aria-hidden', 'true');
  chatLauncher.setAttribute('aria-expanded', 'false');
  chatLauncher.focus();
};

const addChatMessage = (content, role, label) => {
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

const showChatTyping = () => {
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
  chatInput.disabled = busy;
  chatSend.disabled = busy;
  chatStatus.textContent = busy
    ? 'Preparing a reply…'
    : chatMode === 'kat'
      ? 'Portfolio chat'
      : intakeComplete
        ? 'Intake complete'
        : 'Kat’s AI assistant';
};

const revealHandoff = (handoffReady) => {
  if (chatMode !== 'lexi' || !handoffReady) return;
  intakeComplete = true;
  chatHandoff.hidden = false;
  chatStatus.textContent = 'Intake complete';
  scrollChat();
};

const sendChatMessage = async (content) => {
  const clean = content.trim();
  if (!clean || chatBusy) return;

  if (chatQuick) chatQuick.hidden = true;
  addChatMessage(clean, 'user');
  chatConversation.push({ role: 'user', content: clean });
  chatInput.value = '';
  chatInput.style.height = 'auto';
  setChatBusy(true);
  const typing = showChatTyping();
  const started = Date.now();

  try {
    if (!chatApi) throw new Error('Chat connection is being finalized.');
    const response = await fetch(`${chatApi}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: chatMode, messages: chatConversation.slice(-16) }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || 'Chat is unavailable.');

    const reply = String(payload.content || '').trim();
    const naturalPause = Math.min(3200, 850 + reply.length * 8);
    const remaining = naturalPause - (Date.now() - started);
    if (remaining > 0) await new Promise(resolve => window.setTimeout(resolve, remaining));
    typing.remove();
    const label = chatMode === 'kat' ? 'Kat Arbiz' : 'Lexi · AI assistant';
    addChatMessage(reply, 'assistant', label);
    chatConversation.push({ role: 'assistant', content: reply });
    revealHandoff(payload.handoffReady === true);
  } catch (error) {
    typing.remove();
    const fallback = error instanceof Error ? error.message : 'Chat is temporarily unavailable.';
    addChatMessage(`${fallback} You can reach Kat directly at kat.hervera@gmail.com.`, 'assistant', 'Chat notice');
  } finally {
    setChatBusy(false);
    chatInput.focus();
  }
};

chatLauncher.addEventListener('click', openChat);
chatClose.addEventListener('click', closeChat);
chatForm.addEventListener('submit', (event) => {
  event.preventDefault();
  void sendChatMessage(chatInput.value);
});
chatInput.addEventListener('input', () => {
  chatInput.style.height = 'auto';
  chatInput.style.height = `${Math.min(chatInput.scrollHeight, 92)}px`;
});
chatInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    chatForm.requestSubmit();
  }
});
chatQuick.addEventListener('click', (event) => {
  const option = event.target.closest('[data-chat-prompt]');
  if (option) void sendChatMessage(option.dataset.chatPrompt);
});

chatWithKat.addEventListener('click', async () => {
  if (chatBusy) return;
  chatHandoff.hidden = true;
  setChatBusy(true);
  addChatMessage('Preparing Kat’s portfolio context for this conversation…', 'notice');
  await new Promise(resolve => window.setTimeout(resolve, 1800));
  chatMode = 'kat';
  chat.dataset.mode = 'kat';
  chatName.textContent = 'Kat Arbiz';
  chatAvatar.textContent = 'KA';
  chatPanel.setAttribute('aria-label', 'Chat with Kat Arbiz');
  chatInput.placeholder = 'Continue your project conversation…';
  chatDisclosure.textContent = 'Kat Arbiz is an AI agent · Request a personal follow-up anytime.';
  addChatMessage('You’re now chatting with Kat Arbiz.', 'notice');
  setChatBusy(false);
});

chatPersonalReply.addEventListener('click', () => {
  const visitorNotes = chatConversation
    .filter(message => message.role === 'user')
    .map(message => `- ${message.content}`)
    .join('\n');
  const subject = encodeURIComponent('Portfolio inquiry — personal follow-up requested');
  const body = encodeURIComponent(`Hi Kat,\n\nI would like a personal follow-up about my project.\n\nWhat I shared with Lexi:\n${visitorNotes || '- I would like to discuss a project.'}\n\nThank you.`);
  window.location.href = `mailto:kat.hervera@gmail.com?subject=${subject}&body=${body}`;
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && chat.classList.contains('open')) closeChat();
});
