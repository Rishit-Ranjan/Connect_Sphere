/**
 * Lazy-loaded in-browser LLM powered by Transformers.js (@huggingface/transformers).
 * - Zero backend / API key / LM Studio setup required for end users.
 * - Downloads once and is cached by the browser (Cache API / IndexedDB).
 * - Runs completely on-device via WebGPU (if available) or WASM fallback.
 */

const MODEL_ID = 'HuggingFaceTB/SmolLM2-135M-Instruct';

let generatorPromise = null;

const SYSTEM_PROMPT = [
  'You are CORA, the friendly, concise customer support assistant for ConnectSphere.',
  'ConnectSphere features: Feed (posts), Notices (announcements), Events (RSVP), Resources (study materials), Rooms (group chat), Direct Messages (1:1 chat), Profiles, and Notifications.',
  'Reply in 1-2 short, helpful sentences. If you cannot solve an issue, suggest clicking "Report an Issue".'
].join(' ');

async function getGenerator(onProgress) {
  if (!generatorPromise) {
    generatorPromise = (async () => {
      const { pipeline } = await import('@huggingface/transformers');
      return pipeline('text-generation', MODEL_ID, {
        dtype: 'q4',
        progress_callback: (info) => {
          if (typeof onProgress === 'function' && info?.status === 'progress' && typeof info.progress === 'number') {
            onProgress(Math.round(info.progress));
          }
        }
      });
    })().catch((err) => {
      // Allow retry if the first load failed (e.g., temporary offline state).
      generatorPromise = null;
      throw err;
    });
  }
  return generatorPromise;
}

/**
 * Generate a short reply using the in-browser model.
 * @param {Object} opts
 * @param {string} opts.message
 * @param {Array<{ sender: string, text: string }>} [opts.history]
 * @param {string} [opts.userName]
 * @param {(percent: number) => void} [opts.onProgress]
 * @returns {Promise<string | null>}
 */
export async function askBrowserLLM({ message, history = [], userName = '', onProgress }) {
  try {
    const generator = await getGenerator(onProgress);
    const personalization = userName ? ` The user's name is ${userName}.` : '';
    const messages = [
      { role: 'system', content: `${SYSTEM_PROMPT}${personalization}` },
      ...history.slice(-4).map((m) => ({
        role: m.sender === 'bot' ? 'assistant' : 'user',
        content: String(m.text || '')
      })),
      { role: 'user', content: String(message || '') }
    ];

    const output = await generator(messages, {
      max_new_tokens: 96,
      temperature: 0.3,
      do_sample: true
    });

    const generated = output?.[0]?.generated_text;
    if (Array.isArray(generated)) {
      const last = generated[generated.length - 1];
      return typeof last?.content === 'string' ? last.content.trim() : null;
    }
    if (typeof generated === 'string') {
      return generated.trim() || null;
    }
    return null;
  } catch {
    return null;
  }
}
