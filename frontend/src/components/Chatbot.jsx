import React, { useState, useEffect, useRef } from 'react';
import { Bot, X, Send, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../config/api';
import { getAuthToken } from '../utils/authToken';
import { askBrowserLLM } from '../utils/browserLLM';
import './Chatbot.css';

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'to', 'of', 'in', 'on', 'for', 'can', 'i', 'do',
  'my', 'me', 'you', 'please', 'how', 'tell', 'about', 'want', 'would', 'could'
]);

const DEFAULT_QUICK_REPLIES = ['Create Post', 'Notices', 'Events', 'Resources', 'Report an Issue'];

const INTENTS = [
  {
    name: 'greeting',
    patterns: ['hi', 'hello', 'hey', 'hii', 'hy', 'yo', 'good morning', 'good afternoon', 'good evening', 'greetings'],
    response: (name) =>
      `Hey${name ? ` ${name}` : ''}! I am CORA, your ConnectSphere Assistant. How can I help you today?`,
    quickReplies: DEFAULT_QUICK_REPLIES
  },
  {
    name: 'thanks',
    patterns: ['thanks', 'thank you', 'thx', 'ty', 'appreciate it'],
    response: () => "You're welcome! Let me know if there's anything else I can help you with."
  },
  {
    name: 'bye',
    patterns: ['bye', 'goodbye', 'see you', 'later', 'exit'],
    response: () => 'Goodbye! Have a great day on ConnectSphere.'
  },
  {
    name: 'about',
    patterns: ['what is connectsphere', 'about connectsphere', 'who are you', 'what can you do', 'help'],
    response: () =>
      'ConnectSphere is a campus & community collaboration platform for posts, notices, events, shared resources, chat rooms, and direct messages.',
    quickReplies: DEFAULT_QUICK_REPLIES
  },
  {
    name: 'create_post',
    patterns: ['create a post', 'make a post', 'new post', 'share post', 'publish post', 'post something'],
    response: () =>
      'Go to the "Feed" tab, type your update in the "What\'s on your mind?" box, and click "Post". You can also like and comment on others\' posts.'
  },
  {
    name: 'notices',
    patterns: ['notice', 'notices', 'announcement', 'announcements', 'create notice', 'urgent notice'],
    response: () =>
      'You can view all official notices in the "Notices" tab. Urgent notices are also highlighted on the right sidebar.'
  },
  {
    name: 'direct_messages',
    patterns: ['direct message', 'dm', 'private message', 'message someone', 'send message', 'private chat'],
    response: () =>
      'To send a direct message, open a user\'s profile and click the message icon, or click "Message" next to them in the right sidebar.'
  },
  {
    name: 'rooms',
    patterns: ['rooms', 'chat room', 'group chat', 'join room', 'public chat'],
    response: () =>
      'Rooms are public group chat spaces. Open the "Rooms" tab to browse and join conversations.'
  },
  {
    name: 'events',
    patterns: ['event', 'events', 'upcoming events', 'schedule', 'create event', 'rsvp'],
    response: () =>
      'Visit the "Events" tab to browse upcoming events, check schedules, and RSVP.'
  },
  {
    name: 'resources',
    patterns: ['resource', 'resources', 'notes', 'study material', 'download', 'upload file'],
    response: () =>
      'Visit the "Resources" tab to discover, upload, and download shared study materials and files.'
  },
  {
    name: 'account_login',
    patterns: ['login', 'log in', 'sign in', 'register', 'sign up', 'password', 'forgot password', 'logout', 'session expired', 'verify email'],
    response: () =>
      'Use the Login screen to sign in or register. If your session expired (401), log in again. For email verification or password issues, click "Report an Issue" below.',
    quickReplies: ['Troubleshooting', 'Report an Issue']
  },
  {
    name: 'profile_avatar',
    patterns: ['profile', 'avatar', 'profile picture', 'photo', 'bio', 'edit profile', 'update profile'],
    response: () =>
      'Open the "Profile" tab to edit your bio, details, and upload a new avatar image.'
  },
  {
    name: 'troubleshooting',
    patterns: ['not loading', 'broken', 'error', 'bug', 'issue', 'problem', '401', '404', '500', 'slow', 'notifications not showing'],
    response: () =>
      'Try refreshing the page and checking your internet connection. If you see a 401 error, sign out and log back in. Still stuck? Report the issue below and our team will look into it.',
    quickReplies: ['Report an Issue']
  },
  {
    name: 'report_issue',
    patterns: ['report an issue', 'report issue', 'report bug', 'contact support', 'talk to human', 'escalate', 'feedback'],
    response: () =>
      'Sure! Please describe the issue you are facing in your next message, and I will create a support ticket for you right away.',
    action: 'start_ticket'
  }
];

const normalizeText = (text) =>
  String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .trim();

const tokenizeText = (text) =>
  normalizeText(text)
    .split(/\s+/)
    .filter((word) => word && !STOP_WORDS.has(word));

const levenshtein = (a, b) => {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return dp[a.length][b.length];
};

const isFuzzyMatch = (a, b) => {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 3) return false;
  const maxDist = Math.max(a.length, b.length) >= 6 ? 2 : 1;
  return levenshtein(a, b) <= maxDist;
};

const matchIntent = (userInput, userName = '') => {
  const clean = normalizeText(userInput);
  const userTokens = tokenizeText(userInput);
  if (!clean) {
    return { intent: 'empty', confidence: 0, response: 'Please type a message so I can help!' };
  }

  let best = { intent: 'fallback', confidence: 0, response: '', quickReplies: DEFAULT_QUICK_REPLIES, action: null };

  for (const intent of INTENTS) {
    for (const pattern of intent.patterns) {
      const cleanPattern = normalizeText(pattern);
      if (clean === cleanPattern || new RegExp(`\\b${cleanPattern}\\b`).test(clean)) {
        return {
          intent: intent.name,
          confidence: 1,
          response: intent.response(userName),
          quickReplies: intent.quickReplies || null,
          action: intent.action || null
        };
      }

      const patternTokens = tokenizeText(pattern);
      if (patternTokens.length === 0) continue;
      let matches = 0;
      for (const pt of patternTokens) {
        if (userTokens.some((ut) => isFuzzyMatch(ut, pt))) matches++;
      }
      const score = matches / patternTokens.length;
      if (score > best.confidence) {
        best = {
          intent: intent.name,
          confidence: score,
          response: intent.response(userName),
          quickReplies: intent.quickReplies || null,
          action: intent.action || null
        };
      }
    }
  }

  return best;
};

const Chatbot = () => {
  const { currentUser } = useAuth() || {};
  const userName = currentUser?.name || '';
  const userRole = currentUser?.role || '';

  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(null);
  const [awaitingTicket, setAwaitingTicket] = useState(false);
  const [fallbackCount, setFallbackCount] = useState(0);
  const [messages, setMessages] = useState([
    {
      id: 1,
      text: `Hello${userName ? ` ${userName}` : ''}! I'm CORA. How can I help you today?`,
      sender: 'bot',
      quickReplies: DEFAULT_QUICK_REPLIES
    }
  ]);
  const chatBodyRef = useRef(null);

  useEffect(() => {
    if (chatBodyRef.current) {
      chatBodyRef.current.scrollTop = chatBodyRef.current.scrollHeight;
    }
  }, [messages, isThinking]);

  const appendBotMessage = (text, quickReplies = null) => {
    setMessages((prev) => [
      ...prev,
      { id: Date.now() + Math.random(), text, sender: 'bot', quickReplies }
    ]);
  };

  const buildHeaders = () => {
    const headers = { 'Content-Type': 'application/json' };
    const token = getAuthToken?.();
    if (token) headers.Authorization = `Bearer ${token}`;
    return headers;
  };

  const submitSupportTicket = async (issueText, history) => {
    try {
      const res = await fetch(`${API_URL}/chat/support`, {
        method: 'POST',
        headers: buildHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          message: issueText,
          userName,
          history: history.map((m) => ({ sender: m.sender, text: m.text }))
        })
      });
      const data = await res.json();
      if (!res.ok) {
        appendBotMessage(data?.error || 'Could not submit your ticket right now. Please try again later.');
        return;
      }
      appendBotMessage(
        `Thanks${userName ? `, ${userName}` : ''}! Your support ticket (#${String(data.ticketId).slice(-6)}) has been created. Our team will review it soon.`,
        DEFAULT_QUICK_REPLIES
      );
    } catch {
      appendBotMessage('Could not reach the server to create a support ticket. Please try again shortly.');
    }
  };

  const askLocalLLM = async (text, history) => {
    try {
      const res = await fetch(`${API_URL}/chat`, {
        method: 'POST',
        headers: buildHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          message: text,
          userName,
          userRole,
          history: history.slice(-6).map((m) => ({ sender: m.sender, text: m.text }))
        })
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data?.available && data?.reply ? data.reply : null;
    } catch {
      return null;
    }
  };

  const processUserMessage = async (text) => {
    const trimmed = String(text || '').trim();
    if (!trimmed) return;

    const userMsg = { id: Date.now(), text: trimmed, sender: 'user' };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInputValue('');

    // If user is describing an issue for a support ticket, save it immediately.
    if (awaitingTicket) {
      setAwaitingTicket(false);
      setFallbackCount(0);
      setIsThinking(true);
      await submitSupportTicket(trimmed, nextHistory);
      setIsThinking(false);
      return;
    }

    const match = matchIntent(trimmed, userName);

    // High-confidence local NLP hit → instant 0ms answer.
    if (match.confidence >= 0.7) {
      setFallbackCount(0);
      if (match.action === 'start_ticket') {
        setAwaitingTicket(true);
      }
      setTimeout(() => {
        appendBotMessage(match.response, match.quickReplies);
      }, 250);
      return;
    }

    // Open-ended or low-confidence query → try in-browser AI (Transformers.js) first,
    // then backend local LLM if configured.
    setIsThinking(true);
    setLoadingProgress(null);
    let aiReply = await askBrowserLLM({
      message: trimmed,
      history: messages,
      userName,
      onProgress: (percent) => setLoadingProgress(percent)
    });
    setLoadingProgress(null);

    if (!aiReply) {
      aiReply = await askLocalLLM(trimmed, messages);
    }
    setIsThinking(false);

    if (aiReply) {
      setFallbackCount(0);
      appendBotMessage(aiReply, ['Report an Issue']);
      return;
    }

    // Fallback to medium-confidence local NLP match if available.
    if (match.confidence >= 0.5) {
      setFallbackCount(0);
      appendBotMessage(match.response, match.quickReplies);
      return;
    }

    const nextFallbacks = fallbackCount + 1;
    setFallbackCount(nextFallbacks);
    if (nextFallbacks >= 2) {
      appendBotMessage(
        "I'm still having trouble answering that. Would you like to report this issue so our team can help you directly?",
        ['Report an Issue', 'Troubleshooting']
      );
    } else {
      appendBotMessage(
        "I'm sorry, I didn't catch that. Try one of these topics or ask in another way:",
        DEFAULT_QUICK_REPLIES
      );
    }
  };

  const toggleChat = () => setIsOpen((prev) => !prev);

  const handleClearChat = () => {
    setAwaitingTicket(false);
    setFallbackCount(0);
    setInputValue('');
    setMessages([
      {
        id: Date.now(),
        text: `Hello${userName ? ` ${userName}` : ''}! I'm CORA. How can I help you today?`,
        sender: 'bot',
        quickReplies: DEFAULT_QUICK_REPLIES
      }
    ]);
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (isThinking || inputValue.trim() === '') return;
    processUserMessage(inputValue);
  };

  return (
    <div className="chatbot-container font-sans select-none">
      <div className={`chatbot-window ${isOpen ? 'open' : ''}`}>
        <div className="flex items-center gap-3 px-4 py-3.5 bg-white border-b border-slate-100">
          <span className="w-9 h-9 rounded-2xl bg-indigo-600 flex items-center justify-center shrink-0 shadow-sm">
            <Bot size={18} className="text-white" />
          </span>
          <span className="min-w-0">
            <span className="block font-display font-bold text-slate-900 text-sm leading-none tracking-tight">
              CORA
            </span>
            <span className="flex items-center gap-1.5 text-[10px] text-slate-500 mt-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              Resource Assistant &bull; Online
            </span>
          </span>
          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              onClick={handleClearChat}
              disabled={isThinking}
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-all cursor-pointer disabled:opacity-40"
              title="Clear chat"
              aria-label="Clear chat"
            >
              <Trash2 size={14} />
            </button>
            <button
              type="button"
              onClick={toggleChat}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all cursor-pointer"
              title="Close chat"
              aria-label="Close chat"
            >
              <X size={15} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 bg-slate-50" ref={chatBodyRef}>
          {messages.map((message) => (
            message.sender === 'bot' ? (
              <div key={message.id} className="mb-2">
                <div className="chat-message-bot">
                  <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0 mt-0.5">
                    <Bot size={12} />
                  </span>
                  <p>{message.text}</p>
                </div>
                {Array.isArray(message.quickReplies) && message.quickReplies.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pl-8 mt-1.5">
                    {message.quickReplies.map((label) => (
                      <button
                        key={label}
                        type="button"
                        disabled={isThinking}
                        onClick={() => processUserMessage(label)}
                        className="text-[11px] px-2.5 py-1 rounded-full bg-white border border-indigo-200 text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div key={message.id} className="chat-message-user">
                <p>{message.text}</p>
              </div>
            )
          ))}
          {isThinking && (
            <div className="chat-message-bot">
              <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0 mt-0.5">
                <Bot size={12} />
              </span>
              <p className="text-slate-400 italic">
                {loadingProgress !== null ? `Loading in-browser AI… ${loadingProgress}%` : 'Thinking...'}
              </p>
            </div>
          )}
        </div>

        <form className="p-3 bg-white border-t border-slate-100 flex gap-2" onSubmit={handleSendMessage}>
          <input
            type="text"
            placeholder={awaitingTicket ? 'Describe the issue to submit a ticket...' : 'Ask CORA anything...'}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            disabled={isThinking}
            className="flex-1 text-xs px-3.5 py-2 bg-slate-100 border border-transparent rounded-xl focus:outline-none focus:bg-white focus:border-indigo-300 placeholder-slate-400 transition-all min-w-0 disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={isThinking}
            className="p-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white transition-all cursor-pointer shadow-sm shrink-0 disabled:opacity-50"
            title="Send message"
          >
            <Send size={14} />
          </button>
        </form>
      </div>
      <button className="chatbot-toggle-button" onClick={toggleChat} title={isOpen ? 'Close assistant' : 'Open assistant'}>
        {isOpen ? <X size={22} /> : <Bot size={22} />}
        {!isOpen && <span className="chatbot-toggle-dot" />}
      </button>
    </div>
  );
};

export default Chatbot;
