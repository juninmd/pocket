import browser from 'webextension-polyfill';
import { callGemini, callGeminiChat, callGeminiWithTools } from './aiService';
import { DEFAULT_MODEL, GEMINI_MODELS, modelOptions, resolveModel } from './geminiModels';

const get = browser.storage.local.get as jest.Mock;
const answer = (body: object) => { global.fetch = jest.fn().mockResolvedValue({ json: async () => body }); };
const calledModels = () => (global.fetch as jest.Mock).mock.calls.map(([url]) => /models\/(.+):/.exec(url)![1]);

beforeEach(() => {
  get.mockReset().mockResolvedValue({});
  jest.spyOn(console, 'error').mockImplementation(() => {});
  answer({ candidates: [{ content: { parts: [{ text: 'ok' }] } }] });
});
afterEach(() => jest.restoreAllMocks());

describe('Gemini models', () => {
  it('replaces the retired 1.5 models, and anything unknown, by the default', () => {
    for (const old of ['gemini-1.5-flash', 'gemini-1.5-pro', '', undefined, 42]) expect(resolveModel(old)).toBe(DEFAULT_MODEL);
    for (const { id } of GEMINI_MODELS) expect(resolveModel(id)).toBe(id);
  });

  it('keeps a 2.5 model for whoever has it, without offering it to the others', () => {
    expect(resolveModel('gemini-2.5-pro')).toBe('gemini-2.5-pro');
    expect(modelOptions('gemini-2.5-pro').map(o => o.value)).toContain('gemini-2.5-pro');
    expect(modelOptions(DEFAULT_MODEL).map(o => o.value)).toEqual(GEMINI_MODELS.map(m => m.id));
  });

  it('uses the model chosen in Settings when the caller names none', async () => {
    get.mockResolvedValue({ selectedModel: 'gemini-3.5-flash-lite' });
    await callGemini('key', 'summary');
    await callGeminiChat('key', []);
    await callGeminiWithTools('key', 'organize');
    expect(calledModels()).toEqual(Array(3).fill('gemini-3.5-flash-lite'));
  });

  it('never calls a retired model that is still stored', async () => {
    get.mockResolvedValue({ selectedModel: 'gemini-1.5-flash' });
    await callGemini('key', 'summary');
    expect(calledModels()).toEqual([DEFAULT_MODEL]);
  });

  it('explains what to do when the key cannot use the model', async () => {
    answer({ error: { code: 404, message: 'models/x is not found for API version v1beta' } });
    await expect(callGemini('key', 'summary', 'gemini-2.5-pro')).rejects.toThrow(
      'O modelo gemini-2.5-pro não está disponível para a sua chave. Escolha outro em Configurações.');
  });
});
