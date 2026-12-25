import browser from 'webextension-polyfill';

/**
 * Models offered in Settings. Checked on 2026-12-25 against ai.google.dev/gemini-api/docs/deprecations
 * and the pricing page: the first two have a free tier, the last one does not.
 */
export const GEMINI_MODELS = [
  { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash (Grátis + Recomendado)' },
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (Grátis + Rápido)' },
  { id: 'gemini-3.1-pro-preview', label: 'Gemini 3.1 Pro Preview (Pago + Avançado)' },
];

export const DEFAULT_MODEL = GEMINI_MODELS[0].id;

/** Google still serves these, but only to accounts that already used them. Kept for whoever has one selected. */
const RESTRICTED_MODELS = ['gemini-2.5-flash', 'gemini-2.5-pro'];

/**
 * Turns the stored choice into a model that still exists.
 *
 * @param stored - Value read from storage. The 1.5 models saved by older versions were shut down.
 * @returns The stored model when it can still answer, or the default one.
 */
export const resolveModel = (stored: unknown): string =>
  [...GEMINI_MODELS.map(m => m.id), ...RESTRICTED_MODELS].find(id => id === stored) ?? DEFAULT_MODEL;

/**
 * Options for the Settings select. A restricted model appears only while it is the current choice.
 *
 * @param current - The model selected now.
 */
export const modelOptions = (current: string) => [
  ...GEMINI_MODELS.map(({ id, label }) => ({ value: id, label })),
  ...(RESTRICTED_MODELS.includes(current) ? [{ value: current, label: `${current} (só para quem já usava)` }] : []),
];

/** The model chosen in Settings, for every AI feature that does not receive one. */
export const getSelectedModel = async (): Promise<string> => {
  const data = await browser.storage.local.get('selectedModel');
  return resolveModel(data?.selectedModel);
};
