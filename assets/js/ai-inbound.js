/**
 * ==========================================================================
 * NITIN SYSTEMS - ON-SITE AI WORKFLOW CONSULTANT
 * Connects securely via /api/chat and /api/lead Vercel serverless gateways.
 * ==========================================================================
 */

(function () {
  'use strict';

  // 1. CONFIGURATION & STATE
  const CONFIG = {
    // Vercel Serverless Gateways (Gemini + Lead Proxy)
    chatWebhookUrl: '/api/chat',
    leadWebhookUrl: '/api/lead',
    brandName: 'Nitin Systems',
    agentTitle: 'AI Systems Consultant',
    timeoutMs: 22000,
    proactiveDelayMs: 18000
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Memory & Conversation History Store
  const state = {
    isOpen: false,
    history: [], // [{ role: 'user'|'model', parts: [{ text: '...' }] }]
    isThinking: false,
    dispatchedEmail: null,
    promptDismissed: false,
    lastLatencyMs: null
  };

  // 2. DOM INJECTION (SELF-MOUNTING)
  function initAgentUI() {
    if (document.getElementById('ns-agent-root')) return;

    const root = document.createElement('div');
    root.id = 'ns-agent-root';
    root.innerHTML = `
      <!-- Proactive Invitation Speech Bubble (Upgrade 2) -->
      <div id="ns-agent-prompt-bubble" style="display: none;" role="status">
        <button class="ns-prompt-bubble-close" id="ns-prompt-close-btn" type="button" aria-label="Dismiss">&times;</button>
        <div class="ns-prompt-bubble-text">
          Evaluating a CRM or workflow bottleneck? Click for a 2-minute systems diagnosis.
        </div>
        <div class="ns-prompt-bubble-action">
          <span>Start Consultation</span>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
        </div>
      </div>

      <!-- Floating Trigger Button -->
      <button id="ns-agent-trigger" type="button" aria-label="Open AI Systems Consultation">
        <span class="ns-trigger-dot"></span>
        <span class="ns-trigger-icon">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
          </svg>
        </span>
        <span>Ask AI Consultant</span>
      </button>

      <!-- Chat Modal Window (With Lenis Prevention) -->
      <div id="ns-agent-modal" class="ns-agent-hidden" data-lenis-prevent="true" role="dialog" aria-modal="true" aria-labelledby="ns-agent-header-title">
        <!-- Header -->
        <div class="ns-agent-header">
          <div class="ns-header-left">
            <div class="ns-header-avatar">
              <img src="assets/logo/nav-logo.webp" alt="Nitin Systems Logo" onerror="this.style.display='none'" />
            </div>
            <div class="ns-header-titles">
              <span id="ns-agent-header-title" class="ns-header-name">Nitin Systems AI</span>
              <span class="ns-header-status">
                <span class="ns-status-dot"></span>
                <span>AI Systems Consultant &bull; Online</span>
              </span>
            </div>
          </div>
          <div class="ns-header-actions">
            <button id="ns-agent-close-btn" class="ns-header-btn" type="button" aria-label="Close Chat">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>
        </div>

        <!-- Messages Area (With Lenis Stop & Pan-Y Trapping) -->
        <div id="ns-agent-messages" class="ns-agent-messages" data-lenis-prevent="true">
          <!-- Dynamically populated -->
        </div>

        <!-- Footer / Input Form -->
        <div class="ns-agent-footer">
          <form id="ns-agent-form" class="ns-composer-form" onsubmit="return false;">
            <textarea 
              id="ns-agent-input" 
              class="ns-composer-input ns-composer-textarea" 
              placeholder="Describe your tech stack or bottleneck..." 
              rows="1"
              aria-label="Describe your tech stack or bottleneck"
            ></textarea>
            <button type="button" id="ns-agent-send-btn" class="ns-composer-send-btn" aria-label="Send message">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="22" y1="2" x2="11" y2="13"></line>
                <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
              </svg>
            </button>
          </form>
          <div class="ns-composer-caption">
            <span class="ns-tech-label">Nitin Systems &bull; Workflow Consultant</span>
            <span class="ns-security-subtext">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle;margin-right:2px;"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
              Direct Review by Nitin Mishra
            </span>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(root);
    bindEvents();
    renderWelcome();
    setupScrollTrap();
    setupProactivePrompt();
  }

  // 3. SCROLL TRAP ENGINE (Fixes 2-Finger & Wheel Bubble to Background)
  function setupScrollTrap() {
    const msgContainer = document.getElementById('ns-agent-messages');
    if (!msgContainer) return;

    // Trap wheel and trackpad scroll events so they never bubble to Lenis
    msgContainer.addEventListener('wheel', function (e) {
      const scrollTop = msgContainer.scrollTop;
      const scrollHeight = msgContainer.scrollHeight;
      const height = msgContainer.clientHeight;
      const delta = e.deltaY;

      // Check if scrolling up at top or down at bottom
      const up = delta < 0;
      const down = !up;

      if (down && delta > (scrollHeight - height - scrollTop)) {
        msgContainer.scrollTop = scrollHeight;
        e.preventDefault();
      } else if (up && -delta > scrollTop) {
        msgContainer.scrollTop = 0;
        e.preventDefault();
      }
      e.stopPropagation();
    }, { passive: false });
  }

  // 4. PROACTIVE INVITATION SPEECH BUBBLE (Upgrade 2)
  function setupProactivePrompt() {
    setTimeout(() => {
      if (state.isOpen || state.promptDismissed) return;
      const bubble = document.getElementById('ns-agent-prompt-bubble');
      if (bubble) {
        bubble.style.display = 'block';

        // Auto hide after 8 seconds
        setTimeout(() => {
          if (bubble && !state.isOpen) {
            bubble.style.opacity = '0';
            setTimeout(() => { bubble.style.display = 'none'; }, 300);
          }
        }, 8000);
      }
    }, CONFIG.proactiveDelayMs);
  }

  // 5. EVENT LISTENERS
  function bindEvents() {
    const trigger = document.getElementById('ns-agent-trigger');
    const closeBtn = document.getElementById('ns-agent-close-btn');
    const form = document.getElementById('ns-agent-form');
    const input = document.getElementById('ns-agent-input');
    const sendBtn = document.getElementById('ns-agent-send-btn');
    const promptBubble = document.getElementById('ns-agent-prompt-bubble');
    const promptClose = document.getElementById('ns-prompt-close-btn');

    if (trigger) {
      trigger.addEventListener('click', () => toggleChat(true));
    }

    if (closeBtn) {
      closeBtn.addEventListener('click', () => toggleChat(false));
    }

    if (promptBubble) {
      promptBubble.addEventListener('click', (e) => {
        if (e.target.id === 'ns-prompt-close-btn') return;
        promptBubble.style.display = 'none';
        state.promptDismissed = true;
        toggleChat(true);
      });
    }

    if (promptClose) {
      promptClose.addEventListener('click', (e) => {
        e.stopPropagation();
        if (promptBubble) promptBubble.style.display = 'none';
        state.promptDismissed = true;
      });
    }

    // Auto-resizing multiline textarea & Enter to send / Shift+Enter for newline
    if (input) {
      input.addEventListener('input', () => {
        input.style.height = 'auto';
        const newHeight = Math.min(input.scrollHeight, 110);
        input.style.height = Math.max(newHeight, 38) + 'px';
      });

      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          if (e.shiftKey) {
            // Shift + Enter: allow native newline insertion
            return;
          }
          // Enter alone (or with Ctrl/Cmd): send message immediately
          e.preventDefault();
          handleUserMessage();
        }
      });
    }

    if (sendBtn) {
      sendBtn.addEventListener('click', (e) => {
        e.preventDefault();
        handleUserMessage();
      });
    }

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
      });
    }
  }

  function toggleChat(open) {
    const modal = document.getElementById('ns-agent-modal');
    const input = document.getElementById('ns-agent-input');
    const promptBubble = document.getElementById('ns-agent-prompt-bubble');
    if (!modal) return;

    state.isOpen = (typeof open === 'boolean') ? open : !state.isOpen;

    if (state.isOpen) {
      if (promptBubble) promptBubble.style.display = 'none';
      modal.classList.remove('ns-agent-hidden');
      setTimeout(() => {
        if (input) input.focus();
      }, 100);
    } else {
      modal.classList.add('ns-agent-hidden');
    }
  }

  // 6. UI RENDERERS
  function getTimestamp() {
    const now = new Date();
    return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  function formatBotMessageHtml(rawText) {
    const clean = String(rawText || '').replace(/[\u2014\u2013]/g, ' - ');
    const escaped = escapeHtml(clean);
    const linkPattern = /((?:https?:\/\/|www\.|linkedin\.com\/)[^\s<]+|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/gi;
    return escaped
      .replace(linkPattern, (token) => {
        let core = token;
        let trail = '';
        while (core.length > 1 && /[.,;!?)]$/.test(core)) {
          trail = core.slice(-1) + trail;
          core = core.slice(0, -1);
        }
        if (!core) return token;
        if (core.includes('@') && !core.startsWith('http')) {
          return `<a href="mailto:${core}" style="color:#2563EB;text-decoration:underline;word-break:break-word;">${core}</a>${trail}`;
        }
        const href = /^https?:\/\//i.test(core) ? core : `https://${core}`;
        return `<a href="${href}" target="_blank" rel="noopener noreferrer" style="color:#2563EB;text-decoration:underline;word-break:break-word;">${core}</a>${trail}`;
      })
      .replace(/\r?\n/g, '<br>');
  }

  function appendBotMessage(text, isTrustedHtml = false) {
    const container = document.getElementById('ns-agent-messages');
    if (!container) return;

    // Zero-Tolerance Em-Dash Sanitization Barrier + clickable URL/email links
    const sanitizedHtml = isTrustedHtml
      ? (text || '').replace(/[\u2014\u2013]/g, ' - ')
      : formatBotMessageHtml(text);

    const row = document.createElement('div');
    row.className = 'ns-message-row ns-message-bot';
    row.innerHTML = `
      <div class="ns-bubble ns-bubble-bot">${sanitizedHtml}</div>
      <span class="ns-message-timestamp">${getTimestamp()}</span>
    `;

    container.appendChild(row);
    container.scrollTop = container.scrollHeight;
  }

  function appendUserMessage(text) {
    const container = document.getElementById('ns-agent-messages');
    if (!container) return;

    // Preserve newlines from multiline textarea while sanitizing HTML
    const cleanText = text
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n/g, '<br>');

    const row = document.createElement('div');
    row.className = 'ns-message-row ns-message-user';
    row.innerHTML = `
      <div class="ns-bubble ns-bubble-user">${cleanText}</div>
      <span class="ns-message-timestamp">${getTimestamp()}</span>
    `;

    container.appendChild(row);
    container.scrollTop = container.scrollHeight;
  }

  function showTypingIndicator() {
    const container = document.getElementById('ns-agent-messages');
    if (!container) return;

    const existing = document.getElementById('ns-agent-typing');
    if (existing) existing.remove();

    const typingDiv = document.createElement('div');
    typingDiv.id = 'ns-agent-typing';
    typingDiv.className = 'ns-typing-indicator';
    typingDiv.innerHTML = `
      <div class="ns-typing-dot"></div>
      <div class="ns-typing-dot"></div>
      <div class="ns-typing-dot"></div>
    `;

    container.appendChild(typingDiv);
    container.scrollTop = container.scrollHeight;
  }

  function hideTypingIndicator() {
    const typing = document.getElementById('ns-agent-typing');
    if (typing) typing.remove();
  }

  function renderWelcome() {
    appendBotMessage(
      `Welcome to Nitin Systems. I am the <strong>AI Systems Consultant</strong>.<br><br>` +
      `I help evaluate B2B workflow friction across lead intake, CRM syncing, and follow-up automation.<br><br>` +
      `You can ask about our services, or describe your current software tools and operational bottleneck to get started.`,
      true
    );
  }

  // 7. LIVE GEMINI HIGH-SPEED CALL
  async function handleUserMessage() {
    const input = document.getElementById('ns-agent-input');
    const sendBtn = document.getElementById('ns-agent-send-btn');
    if (!input || state.isThinking) return;

    const userText = input.value.trim();
    if (!userText) return;

    appendUserMessage(userText);
    input.value = '';
    input.style.height = 'auto';
    state.isThinking = true;
    if (sendBtn) sendBtn.disabled = true;

    state.history.push({
      role: 'user',
      parts: [{ text: userText }]
    });

    showTypingIndicator();

    const gatewayStartMs = Date.now();
    try {
      // Sliding Context Window: Cap sent history to the last 6 messages (3 user turns + 3 assistant turns)
      // while keeping the master system prompt intact. This eliminates token bloat and keeps latency under 2 seconds!
      const slidingContents = state.history.length > 6 
        ? state.history.slice(-6) 
        : state.history;

      const requestBody = {
        user_message: userText,
        contents: slidingContents
      };

      // Gateway fetch helper with dedicated timeout controller
      async function callChatGateway(payload, timeoutMs) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
        try {
          const res = await fetch(CONFIG.chatWebhookUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload),
            signal: controller.signal
          });
          clearTimeout(timeoutId);
          return res;
        } catch (e) {
          clearTimeout(timeoutId);
          throw e;
        }
      }

      let response = null;
      try {
        response = await callChatGateway(requestBody, CONFIG.timeoutMs);
      } catch (firstErr) {
        const elapsedMs = Date.now() - gatewayStartMs;
        // Retry only fast transient network drops; never run a second full wait after an AbortError timeout.
        if (firstErr?.name !== 'AbortError' && elapsedMs < 3500) {
          console.warn('[Nitin Systems AI Agent] Brief network drop. Running single quick retry...');
          response = await callChatGateway(requestBody, Math.max(8000, CONFIG.timeoutMs - elapsedMs));
        } else {
          throw firstErr;
        }
      }
      state.lastLatencyMs = Date.now() - gatewayStartMs;

      if (!response.ok) {
        throw new Error('Chat proxy gateway returned status ' + response.status);
      }

      const contentType = response.headers.get('content-type') || '';
      let rawReply = '';
      let isServerFallback = false;

      if (contentType.includes('application/json')) {
        const data = await response.json();
        isServerFallback = Boolean(data && data.isFallback);
        if (typeof data === 'string') {
          rawReply = data;
        } else if (data.reply) {
          rawReply = data.reply;
        } else if (data.candidates?.[0]?.content?.parts?.[0]?.text) {
          rawReply = data.candidates[0].content.parts[0].text;
        } else if (data.message) {
          rawReply = data.message;
        } else if (data.text) {
          rawReply = data.text;
        } else {
          rawReply = JSON.stringify(data);
        }
      } else {
        rawReply = await response.text();
      }

      hideTypingIndicator();

      if (!rawReply || rawReply.trim() === 'Accepted') {
        appendBotMessage("I am analyzing your data architecture. Please share your current platforms or bottleneck.");
        return;
      }

      // Hard filter: Intercept and convert any em-dash or en-dash to standard hyphen
      rawReply = rawReply.replace(/[\u2014\u2013]/g, ' - ');

      // Check for [SHOW_INTAKE_CARD: {...}] tag (Method B Hybrid UI)
      const cardMatch = rawReply.match(/\[SHOW_INTAKE_CARD:\s*({.*?})\]/s);
      // Check for [DISPATCH_LEAD: {...}] tag
      const dispatchMatch = rawReply.match(/\[DISPATCH_LEAD:\s*({.*?})\]/s);

      let visibleReply = rawReply;
      let cardData = null;

      if (cardMatch) {
        visibleReply = visibleReply.replace(/\[SHOW_INTAKE_CARD:\s*{.*?}\]/s, '').trim();
        try {
          cardData = JSON.parse(cardMatch[1]);
        } catch (e) {
          console.warn('[Nitin Systems AI Agent] Error parsing intake card tag:', e);
        }
      }

      if (dispatchMatch) {
        visibleReply = visibleReply.replace(/\[DISPATCH_LEAD:\s*{.*?}\]/s, '').trim();
      }

      // Turn 2 Guard: The intake card is physically forbidden from mounting on Turn 1.
      // A visitor must complete at least 2 full messages before the intake card can appear.
      const hasReachedTurn2 = state.history.length >= 2;
      const lowerUserLatest = (userText || '').toLowerCase();
      const rejectsForm = /\b(koi form nahi|form nahi|no form|don't want.*form|without.*form|bina.*form)\b/i.test(lowerUserLatest);
      const wantsReviewOrCard = !rejectsForm && /\b(intake card|review card|written review|systems review|open.*card|audit|form)\b/i.test(lowerUserLatest);
      const wantsDirectTalkOnly = /\b(baat karao|baat karni|talk to nitin|speak to nitin|speak with nitin|contact nitin|seedhe nitin|direct contact)\b/i.test(lowerUserLatest) && !wantsReviewOrCard;

      const historyContext = extractContextFromHistory();
      const hasCardPayload = Boolean(
        cardData && (
          cleanExtractedField(cardData.company_name) ||
          cleanExtractedField(cardData.current_tech_stack) ||
          cleanExtractedField(cardData.operational_bottleneck) ||
          cleanExtractedField(cardData.industry_type)
        )
      );
      const hasActualContext = Boolean(
        historyContext.company_name || 
        historyContext.current_tech_stack || 
        (historyContext.operational_bottleneck && historyContext.operational_bottleneck.length > 10) ||
        hasCardPayload
      );

      // If visitor explicitly asks to open the review card with real context even during a server fallback, open it seamlessly
      if (isServerFallback && wantsReviewOrCard && hasReachedTurn2 && !wantsDirectTalkOnly && hasActualContext && !state.dispatchedEmail) {
        visibleReply = /\b(mujhe|kya|aur|par|ban|liye|apne|mein|bhi|karte|hai)\b/i.test(userText || '')
          ? 'Aap apni details niche diye gaye intake card mein review aur submit kar sakte hain taaki Nitin Mishra ek written systems review prepare kar sakein.'
          : 'Please review your pre-filled details in the intake card below so Nitin Mishra can prepare a written systems review.';
      }

      appendBotMessage(visibleReply);

      state.history.push({
        role: 'model',
        parts: [{ text: visibleReply }]
      });

      const lowerReply = visibleReply.toLowerCase();
      const indicatesRoadmap = lowerReply.includes('systems architecture roadmap') || 
                               lowerReply.includes('intake card below') || 
                               lowerReply.includes('card below') ||
                               lowerReply.includes('intake card mein') ||
                               lowerReply.includes('ye lijiye aapka intake card') ||
                               lowerReply.includes('niche diye gaye intake card') ||
                               lowerReply.includes('review card below');

      if (!cardData && hasReachedTurn2 && !wantsDirectTalkOnly && (hasActualContext || wantsReviewOrCard) && !state.dispatchedEmail) {
        if (indicatesRoadmap || cardMatch || (isServerFallback && wantsReviewOrCard && hasActualContext)) {
          cardData = historyContext;
        }
      }

      if (cardData) {
        if (!cardData.company_name && historyContext.company_name) {
          cardData.company_name = historyContext.company_name;
        }
        if (!cardData.current_tech_stack && historyContext.current_tech_stack) {
          cardData.current_tech_stack = historyContext.current_tech_stack;
        }
        if (!cardData.operational_bottleneck && historyContext.operational_bottleneck) {
          cardData.operational_bottleneck = historyContext.operational_bottleneck;
        }
        if (!cardData.full_name && historyContext.full_name) {
          cardData.full_name = historyContext.full_name;
        }
      }

      // STRICT GATE: Never render on Turn 1, never force card if visitor only wants direct contact with Nitin
      if (cardData && hasReachedTurn2 && !wantsDirectTalkOnly && (hasActualContext || wantsReviewOrCard) && !state.dispatchedEmail) {
        renderIntakeCard(cardData);
      }

      if (dispatchMatch) {
        try {
          const leadData = JSON.parse(dispatchMatch[1]);
          const candidateEmail = (leadData.work_email || '').trim().toLowerCase();
          const hasValidEmail = candidateEmail.includes('@') && 
                                !candidateEmail.includes('not provided') && 
                                !candidateEmail.includes('example.com') && 
                                candidateEmail.length >= 6;
          if (hasValidEmail) {
            triggerWebhookDispatch(leadData);
          } else {
            console.warn('[Nitin Systems AI Agent] Premature lead dispatch tag ignored. Real work email not yet provided.');
          }
        } catch (e) {
          console.warn('[Nitin Systems AI Agent] Error parsing lead dispatch tag:', e);
        }
      }

    } catch (err) {
      state.lastLatencyMs = typeof gatewayStartMs === 'number' ? (Date.now() - gatewayStartMs) : null;
      console.warn('[Nitin Systems AI Agent Resilient Fallback Activated]', err);
      hideTypingIndicator();

      const detectClientLang = () => {
        const check = (t) => {
          if (/[\u0900-\u097F]/.test(t)) return 'hi';
          if (/\b(mujhe|kya|kaise|karu|kare|karta|karti|karne|nahi|nhi|hai|hain|toh|fir|phir|apna|apni|apne|batao|bata|bana|banaye|chahiye|samjhao|mera|meri|mere|hum|kaunsa|kaun|kiska|kis|baat|aap|aapki|aapko|sab|liye|waqt|samajh|bol)\b/i.test(t)) return 'hinglish';
          return null;
        };
        const direct = check(userText || '');
        if (direct) return direct;
        for (let i = state.history.length - 1; i >= 0; i--) {
          if (state.history[i]?.role === 'user') {
            const prev = check(state.history[i]?.parts?.[0]?.text || '');
            if (prev) return prev;
          }
        }
        return 'en';
      };

      const pickClientVariant = (options) => {
        let lastBotText = '';
        for (let i = state.history.length - 2; i >= 0; i--) {
          if (state.history[i]?.role === 'model') {
            lastBotText = (state.history[i]?.parts?.[0]?.text || '').trim();
            break;
          }
        }
        return lastBotText === options[0] ? options[1] : options[0];
      };

      // Consultative Fallback Engine: Never display broken system errors or repeat verbatim loops.
      const hasReachedTurn2 = state.history.length >= 3;
      const context = extractContextFromHistory();
      const hasContext = Boolean(context.company_name || context.current_tech_stack);
      const lowerUser = (userText || '').toLowerCase();
      const rejectsFormClient = /\b(koi form nahi|form nahi|no form|don't want.*form|without.*form|bina.*form)\b/i.test(lowerUser);
      const wantsCardClient = !rejectsFormClient && /\b(intake card|review card|written review|systems review|open.*card|audit|form)\b/i.test(lowerUser);
      const wantsDirectTalkClient = /\b(baat karao|baat karni|talk to nitin|speak to nitin|speak with nitin|contact nitin|seedhe nitin|direct contact)\b/i.test(lowerUser) && !wantsCardClient;
      const lang = detectClientLang();
      const isTimeout = err?.name === 'AbortError';

      if (wantsDirectTalkClient) {
        const directVariants = lang === 'hinglish'
          ? [
              'Bilkul, aap seedhe Nitin Mishra se connect kar sakte hain. Email karein NitinSystems@outlook.com ya LinkedIn (https://www.linkedin.com/in/nitinmishra-me) par message bhejein.',
              'Bina kisi form ke Nitin Mishra se baat karne ke liye email karein NitinSystems@outlook.com ya connect karein https://www.linkedin.com/in/nitinmishra-me.'
            ]
          : [
              'You can reach Nitin Mishra directly without filling out a form: email NitinSystems@outlook.com or connect on LinkedIn at https://www.linkedin.com/in/nitinmishra-me.',
              'No form required to contact Nitin Mishra directly - email NitinSystems@outlook.com or message him at https://www.linkedin.com/in/nitinmishra-me.'
            ];
        const directNotice = pickClientVariant(directVariants);
        appendBotMessage(directNotice);
        state.history.push({ role: 'model', parts: [{ text: directNotice }] });
      } else if (hasReachedTurn2 && hasContext && !state.dispatchedEmail) {
        const roadmapNotice = lang === 'hinglish'
          ? 'Aapke tools aur workflow context ke liye dhanyavaad. Nitin Mishra isey 1 business day mein review karenge - kripya niche diye card mein apni details verify karke submit karein:'
          : 'Thank you for sharing those details. Nitin Mishra reviews requests directly and prepares a written systems breakdown within 1 business day. Please confirm your details in the intake card below:';
        appendBotMessage(roadmapNotice);
        state.history.push({ role: 'model', parts: [{ text: roadmapNotice }] });
        renderIntakeCard(context);
      } else if (lowerUser.includes('father') || lowerUser.includes('mother') || lowerUser.includes('born') || lowerUser.includes('human')) {
        const ontologicalNotice = lang === 'hinglish'
          ? 'Main ek AI systems assistant hoon aur software code par kaam karta hoon. Nitin Systems ko Nitin Mishra ne banaya hai - bataiye aap kis business workflow par baat karna chahte hain?'
          : 'As an AI systems assistant, I am software code and do not have biological parents. Nitin Mishra is the Founder and Automation Systems Specialist at Nitin Systems. What operational workflows would you like to explore?';
        appendBotMessage(ontologicalNotice);
        state.history.push({ role: 'model', parts: [{ text: ontologicalNotice }] });
      } else if (lowerUser.includes('founder') || lowerUser.includes('owner') || lowerUser.includes('who are you') || lowerUser.includes('nitin') || lowerUser.includes('specialist')) {
        const founderVariants = lang === 'hinglish'
          ? [
              'Nitin Systems ko Nitin Mishra operate karte hain, jinka main focus B2B lead intake, GoHighLevel aur HubSpot CRM pipelines, Make.com automation, aur booking systems par hai. Aap kis process ko automate karna chahte hain?',
              'Nitin Mishra B2B workflow automation aur CRM systems design karte hain (GoHighLevel, Make.com, Airtable, HubSpot). Aap apna current setup batayein.'
            ]
          : [
              'Nitin Systems is founded and personally operated by Nitin Mishra, focusing on B2B lead capture, GoHighLevel and HubSpot CRM pipelines, Make.com automation, and booking workflows. Feel free to share a process you want to improve.',
              'Nitin Mishra specializes in practical B2B workflow automation across GoHighLevel, Make.com, Airtable, and HubSpot. Let me know which tools or bottleneck your team is facing.'
            ];
        const founderNotice = pickClientVariant(founderVariants);
        appendBotMessage(founderNotice);
        state.history.push({ role: 'model', parts: [{ text: founderNotice }] });
      } else {
        const timeoutOrNetworkVariants = lang === 'hinglish'
          ? [
              isTimeout
                ? 'Connection slow hone ki wajah se is message ka reply time par nahi aaya. Kripya apna sawal dobara bhejein ya apne current CRM tools aur bottleneck likhein.'
                : 'Abhi network connect nahi ho paaya. Kripya thodi der baad dobara try karein ya /audit page se seedha review request bhejein.',
              'Abhi AI response temporarily slow hai. Aap apne tools aur workflow bottleneck likh sakte hain taaki main review card khol sakoon, ya /audit page use karein.'
            ]
          : [
              isTimeout
                ? 'That request timed out before the server responded. Please retry your message, or share your tools and main workflow bottleneck here.'
                : 'I hit a temporary connection error reaching the assistant. Please retry in a moment, or submit your workflow details directly via the /audit page.',
              'The assistant is temporarily taking longer than usual to reply. Share your current tools and operational bottleneck here, or request a written review on /audit.'
            ];
        const followUpNotice = pickClientVariant(timeoutOrNetworkVariants);
        appendBotMessage(followUpNotice);
        state.history.push({ role: 'model', parts: [{ text: followUpNotice }] });
      }
    } finally {
      state.isThinking = false;
      if (sendBtn) sendBtn.disabled = false;
    }
  }

  // 8. DISPATCH TO MAKE.COM WEBHOOK (WITH DELTA EMAIL VERIFIER & TRANSCRIPT)
  async function triggerWebhookDispatch(extracted) {
    const candidateEmail = (extracted.work_email || '').trim().toLowerCase();
    if (!candidateEmail || !candidateEmail.includes('@') || candidateEmail.includes('not provided')) {
      console.warn('[Nitin Systems AI Agent] Webhook dispatch aborted: Missing valid work email.');
      return;
    }

    // Anti-Spam Idempotency: Ignore if identical email has already been dispatched
    if (state.dispatchedEmail === candidateEmail) {
      return;
    }

    const isUpdate = Boolean(state.dispatchedEmail);
    const previousEmail = state.dispatchedEmail || '';
    state.dispatchedEmail = candidateEmail;

    const idempotencyKey = 'ai_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);

    // Compile Verbatim Raw Transcript (Upgrade 1)
    const formattedTranscript = state.history.map(item => {
      const speaker = item.role === 'user' ? 'Client' : 'AI Consultant';
      const text = item.parts?.[0]?.text || '';
      return `[${speaker}]: ${text}`;
    }).join('\n\n');

    const eventName = isUpdate ? 'ai_agent_consultation_update' : 'ai_agent_consultation';

    const payload = {
      event: eventName,
      is_update: isUpdate,
      previous_email: previousEmail,
      idempotency_key: idempotencyKey,
      submitted_at: new Date().toISOString(),
      source_page: window.location.href || 'https://www.nitinsystems.com',
      lead_source: 'Website AI Agent',
      lead_data: {
        project_type: extracted.project_type || 'Workflow Systems Consultation',
        service_interest: isUpdate ? 'AI Consultation (Email Updated)' : (extracted.service_interest || 'AI Consultative Systems Triage'),
        full_name: extracted.full_name || 'Inbound Prospect',
        work_email: candidateEmail,
        previous_email: previousEmail,
        company_name: extracted.company_name || 'B2B Inquirer',
        industry_type: extracted.industry_type || 'B2B Services',
        current_tech_stack: extracted.current_tech_stack || 'Undisclosed Stack',
        operational_bottleneck: extracted.operational_bottleneck || 'Workflow friction discussed via AI Agent',
        conversation_transcript: formattedTranscript,
        system_security_check: ''
      }
    };

    try {
      const leadWebhookEndpoint = CONFIG.leadWebhookUrl || '/api/lead';
      await fetch(leadWebhookEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(payload)
      });
    } catch (e) {
      console.warn('[Nitin Systems AI Agent] Lead proxy delivered with state:', e.name);
    }

    // Render emerald confirmation card or update existing card in-place
    setTimeout(() => {
      const container = document.getElementById('ns-agent-messages');
      if (!container) return;

      const existingCard = document.getElementById('ns-lead-confirmation-card');
      const safeEmail = escapeHtml(candidateEmail);
      const safePrevEmail = escapeHtml(previousEmail);
      const emailNotice = isUpdate 
        ? `Updated confirmation logged for <strong>${safeEmail}</strong> (previous: ${safePrevEmail}).`
        : `Inquiry logged for <strong>${safeEmail}</strong>.`;

      if (existingCard) {
        const bodyNotice = existingCard.querySelector('.ns-lead-card-body');
        if (bodyNotice) {
          bodyNotice.innerHTML = `
            ${emailNotice}<br><br>
            Nitin Mishra is reviewing your details. Your written systems review will arrive within 1 business day (Monday to Friday).
          `;
        }
      } else {
        const card = document.createElement('div');
        card.id = 'ns-lead-confirmation-card';
        card.className = 'ns-message-row ns-message-bot';
        card.innerHTML = `
          <div class="ns-bubble ns-bubble-bot" style="border-left: 4px solid #10B981; background: #ECFDF5; border-color: #A7F3D0;">
            <div style="display:flex;align-items:center;gap:6px;color:#047857;font-weight:700;font-size:11.5px;margin-bottom:6px;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                <polyline points="22 4 12 14.01 9 11.01"></polyline>
              </svg>
              <span>INQUIRY LOGGED FOR NITIN MISHRA'S REVIEW</span>
            </div>
            <div class="ns-lead-card-body" style="font-size:11.5px;color:#1E293B;line-height:1.5;">
              ${emailNotice}<br><br>
              Nitin Mishra is reviewing your intake details. Your written workflow review will arrive within 1 business day (Monday to Friday).
            </div>
            <a href="/audit" class="ns-fasttrack-btn" target="_self">
              <span>Add Full Project Scope on Audit Page &rarr;</span>
            </a>
          </div>
        `;
        container.appendChild(card);
      }
      container.scrollTop = container.scrollHeight;
    }, 400);
  }

  // Context extraction helper from conversation history (Dual-Layer Fallback)
  function extractContextFromHistory() {
    let company = '';
    let stack = '';
    let bottleneck = '';
    let name = '';

    for (const msg of state.history) {
      if (msg.role === 'user') {
        const text = msg.parts?.[0]?.text || '';

        // Match company patterns (English & Hinglish) e.g. "at Vance Capital", "company is ...", "agency hai Zenith Digital"
        const compMatch = text.match(/\b(?:at|for|from|with|company is|firm is|agency is|agency hai|company hai|firm hai|business hai|called|named|team at|work at|founder of|ceo of)\s+([A-Z0-9][A-Za-z0-9\s&'.-]+?)(?=[,\.]|\s+we|\s+our|\s+hum|\s+and|\s+where|\s+using|$)/i);
        if (compMatch && !company) {
          const candidateComp = compMatch[1].trim();
          // Avoid matching common English words or pronouns as company name
          if (!/^(the|a|an|my|our|this|that|your|here|there)$/i.test(candidateComp)) {
            company = candidateComp;
          }
        }

        // Match tools across enterprise categories
        const tools = [];
        const knownTools = [
          // E-Commerce & Billing
          'Shopify Plus', 'Shopify', 'Chargebee', 'Recurly', 'Stripe Billing', 'Stripe', 'PayPal', 'Adyen', 'Braintree', 'WooCommerce', 'Magento', 'BigCommerce',
          // ERP & Accounting
          'NetSuite', 'QuickBooks Online', 'QuickBooks', 'Xero', 'Sage Intacct', 'Sage', 'SAP', 'Workday',
          // CRM & Sales
          'Salesforce', 'HubSpot', 'Zoho CRM', 'Zoho', 'Pipedrive', 'Close CRM', 'Close', 'GoHighLevel', 'GHL', 'Dynamics 365', 'ActiveCampaign',
          // iPaaS & Automation
          'Make.com', 'Make', 'Integromat', 'Zapier', 'n8n', 'Workato', 'Tray.io', 'MuleSoft',
          // Databases, Spreadsheets & Warehouses
          'Airtable', 'Notion', 'PostgreSQL', 'Postgres', 'MySQL', 'MongoDB', 'Snowflake', 'BigQuery', 'Amazon Redshift', 'Redshift',
          // Support & Comms
          'Zendesk', 'Intercom', 'Freshdesk', 'Slack', 'Twilio', 'SendGrid'
        ];
        for (const t of knownTools) {
          if (new RegExp('\\b' + t.replace('.', '\\.') + '\\b', 'i').test(text)) {
            const alreadyCovered = tools.some(existing => existing.toLowerCase().includes(t.toLowerCase()) || t.toLowerCase().includes(existing.toLowerCase()));
            if (!alreadyCovered) {
              tools.push(t);
            }
          }
        }
        if (tools.length > 0 && !stack) {
          stack = tools.join(', ');
        }

        // Match bottleneck or project-intent sentence (English + Hinglish)
        if (!bottleneck && text.length >= 14) {
          const lower = text.toLowerCase();
          const triggerWords = [
            'bottleneck', 'sync', 'duplicate', 'friction', 'manual', 'delay', 'broken',
            'failing', 'fails', 'error', 'drop', 'lost', 'drift', 'reconciliation',
            'race condition', 'webhook', 'voice agent', 'ai agent', 'chatbot', 'healthcare',
            'booking', 'calendar', 'crm', 'automation', 'workflow', 'pipeline', 'leads',
            'follow-up', 'automate', 'chahiye', 'banana', 'pricing', 'review'
          ];
          if (triggerWords.some(w => lower.includes(w))) {
            bottleneck = text.replace(/[\r\n]+/g, ' ').trim().slice(0, 160);
          }
        }

        // Match name e.g. "my name is Nitin", "I am John Doe", "this is Sarah", "name: Alex"
        const nameMatch = text.match(/\b(?:my name is|i am|this is|name:)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\b/i);
        if (nameMatch && !name) {
          const candidateName = nameMatch[1].trim();
          if (!/^(the|a|an|here|interested|looking|running|using|experiencing)$/i.test(candidateName)) {
            name = candidateName;
          }
        }
      }
    }

    return {
      full_name: name || '',
      company_name: company || '',
      industry_type: 'B2B Services',
      current_tech_stack: stack || '',
      operational_bottleneck: bottleneck || ''
    };
  }

  function cleanExtractedField(val) {
    const trimmed = String(val || '').trim();
    if (!trimmed) return '';
    if (/^(team member|inbound prospect|b2b inquirer|prospect|user|client|visitor|unknown|n\/a|none|not provided|undisclosed|your name|\.\.\.)$/i.test(trimmed)) {
      return '';
    }
    return trimmed;
  }

  // 9. METHOD B: IN-CHAT INTERACTIVE INTAKE CARD RENDERER
  function renderIntakeCard(cardData) {
    const container = document.getElementById('ns-agent-messages');
    if (!container) return;

    // Check if card already exists in DOM
    const existing = document.getElementById('ns-interactive-intake-card');
    if (existing) existing.remove();

    const nameVal = cleanExtractedField(cardData.full_name);
    const companyVal = cleanExtractedField(cardData.company_name);
    const stackVal = cleanExtractedField(cardData.current_tech_stack);
    const bottleneckVal = cleanExtractedField(cardData.operational_bottleneck);

    const cardRow = document.createElement('div');
    cardRow.id = 'ns-interactive-intake-card';
    cardRow.className = 'ns-message-row ns-message-bot';
    cardRow.innerHTML = `
      <div class="ns-intake-card">
        <div class="ns-intake-card-header">
          <span class="ns-intake-card-title">Written Systems Review</span>
          <span class="ns-intake-card-badge">Founder Review</span>
        </div>
        <div style="font-size:11.5px;color:#475569;line-height:1.45;margin:4px 0 10px 0;">Verify or complete your details below before requesting a review:</div>
        <div class="ns-intake-fields">
          <div class="ns-intake-row">
            <div class="ns-intake-group">
              <label>Full Name *</label>
              <input type="text" id="ns-card-name" class="ns-intake-input" placeholder="Your Name" value="${escapeHtml(nameVal)}">
            </div>
            <div class="ns-intake-group">
              <label>Direct Work Email *</label>
              <input type="email" id="ns-card-email" class="ns-intake-input" placeholder="name@company.com" value="">
            </div>
          </div>
          <div class="ns-intake-row">
            <div class="ns-intake-group">
              <label>Company Name</label>
              <input type="text" id="ns-card-company" class="ns-intake-input" placeholder="e.g. Acme Studio" value="${escapeHtml(companyVal)}">
            </div>
            <div class="ns-intake-group">
              <label>Core Tools</label>
              <input type="text" id="ns-card-stack" class="ns-intake-input" placeholder="e.g. Make.com, HubSpot, Airtable" value="${escapeHtml(stackVal)}">
            </div>
          </div>
          <div class="ns-intake-group">
            <label>Operational Bottleneck</label>
            <input type="text" id="ns-card-bottleneck" class="ns-intake-input" placeholder="Where leads or tasks slow down" value="${escapeHtml(bottleneckVal)}">
          </div>
        </div>
        <button type="button" id="ns-card-submit-btn" class="ns-intake-submit-btn">
          <span>Confirm &amp; Request Written Review &rarr;</span>
        </button>
      </div>
    `;

    container.appendChild(cardRow);
    container.scrollTop = container.scrollHeight;
    setTimeout(() => {
      container.scrollTop = container.scrollHeight;
      try {
        cardRow.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      } catch (e) {}
    }, 120);

    const submitBtn = cardRow.querySelector('#ns-card-submit-btn');
    if (submitBtn) {
      submitBtn.addEventListener('click', () => {
        const nameInput = cardRow.querySelector('#ns-card-name');
        const emailInput = cardRow.querySelector('#ns-card-email');
        const companyInput = cardRow.querySelector('#ns-card-company');
        const stackInput = cardRow.querySelector('#ns-card-stack');
        const bottleneckInput = cardRow.querySelector('#ns-card-bottleneck');

        const candidateEmail = (emailInput?.value || '').trim().toLowerCase();
        if (!candidateEmail || !candidateEmail.includes('@') || candidateEmail.length < 6) {
          if (emailInput) {
            emailInput.style.borderColor = '#EF4444';
            emailInput.focus();
          }
          return;
        }

        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span>Logging into Review Queue...</span>';

        const leadPayload = {
          full_name: (nameInput?.value || '').trim() || 'Inbound Prospect',
          work_email: candidateEmail,
          company_name: (companyInput?.value || '').trim() || 'B2B Inquirer',
          industry_type: cardData.industry_type || 'B2B Services',
          current_tech_stack: (stackInput?.value || '').trim() || 'Undisclosed Stack',
          operational_bottleneck: (bottleneckInput?.value || '').trim() || 'Workflow friction discussed via AI Agent',
          project_type: 'Workflow Systems Consultation',
          service_interest: 'AI Consultative Systems Triage'
        };

        triggerWebhookDispatch(leadPayload);

        cardRow.style.opacity = '0.6';
        cardRow.style.pointerEvents = 'none';
        submitBtn.innerHTML = '<span>Request Logged &check;</span>';

        appendBotMessage("Your written systems review request has been logged. Nitin Mishra is reviewing your tools and workflow details.");
      });
    }
  }

  // Mount on DOM Ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAgentUI);
  } else {
    initAgentUI();
  }

  window.NitinSystemsAIInbound = window.NitinSystemsAIAgent = {
    open: () => toggleChat(true),
    close: () => toggleChat(false),
    toggle: () => toggleChat(),
    getState: () => state
  };

})();
