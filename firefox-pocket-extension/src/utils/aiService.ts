import { getSelectedModel } from './geminiModels';

export interface GeminiMessage {
    role: 'user' | 'model';
    parts: { text?: string; functionCall?: FunctionCall; functionResponse?: any }[];
}

export interface FunctionDeclaration {
    name: string;
    description: string;
    parameters: any; // JSON Schema object
}

export interface Tool {
    function_declarations: FunctionDeclaration[];
}

export interface ToolConfig {
    function_calling_config: {
        mode: 'AUTO' | 'ANY' | 'NONE';
        allowed_function_names?: string[];
    };
}

export interface FunctionCall {
    name: string;
    args: any;
}

export interface GeminiResponse {
    text?: string;
    functionCall?: FunctionCall;
}

interface GeminiConfig {
    temperature?: number;
    maxOutputTokens?: number;
    jsonMode?: boolean;
    tools?: Tool[];
    toolConfig?: ToolConfig;
}

// The key goes in a header, never in the URL, so it cannot leak through logs, devtools or error messages.
const geminiUrl = (model: string) => `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
const geminiHeaders = (apiKey: string) => ({ 'Content-Type': 'application/json', 'x-goog-api-key': apiKey });

const geminiError = (error: { code?: number; message?: string }, model: string) =>
    new Error(error.code === 404
        ? `O modelo ${model} não está disponível para a sua chave. Escolha outro em Configurações.`
        : error.message || "Erro na API do Gemini");

export const callGemini = async (
    apiKey: string,
    prompt: string,
    model?: string,
    config: GeminiConfig = {}
): Promise<string> => {
    const chosen = model ?? await getSelectedModel();
    const url = geminiUrl(chosen);

    const body: any = {
        contents: [{ parts: [{ text: prompt }] }]
    };

    if (config.temperature !== undefined || config.maxOutputTokens !== undefined || config.jsonMode) {
        body.generationConfig = {};
        if (config.temperature !== undefined) body.generationConfig.temperature = config.temperature;
        if (config.maxOutputTokens !== undefined) body.generationConfig.maxOutputTokens = config.maxOutputTokens;
        if (config.jsonMode) body.generationConfig.responseMimeType = "application/json";
    }

    const response = await fetch(url, {
        method: 'POST',
        headers: geminiHeaders(apiKey),
        body: JSON.stringify(body)
    });

    const data = await response.json();

    if (data.error) {
        console.error("Gemini API Error Details:", JSON.stringify(data.error, null, 2));
        throw geminiError(data.error, chosen);
    }

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
        throw new Error("Nenhuma resposta gerada pelo Gemini.");
    }

    return text;
};

export const callGeminiChat = async (
    apiKey: string,
    history: GeminiMessage[],
    model?: string,
    config: GeminiConfig = {}
): Promise<string> => {
    const chosen = model ?? await getSelectedModel();
    const url = geminiUrl(chosen);

    const body: any = {
        contents: history
    };

    if (config.temperature !== undefined || config.maxOutputTokens !== undefined || config.jsonMode) {
        body.generationConfig = {};
        if (config.temperature !== undefined) body.generationConfig.temperature = config.temperature;
        if (config.maxOutputTokens !== undefined) body.generationConfig.maxOutputTokens = config.maxOutputTokens;
        if (config.jsonMode) body.generationConfig.responseMimeType = "application/json";
    }

    const response = await fetch(url, {
        method: 'POST',
        headers: geminiHeaders(apiKey),
        body: JSON.stringify(body)
    });

    const data = await response.json();

    if (data.error) {
        console.error("Gemini API Error (Chat):", JSON.stringify(data.error, null, 2));
        throw geminiError(data.error, chosen);
    }

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
        throw new Error("Nenhuma resposta gerada pelo Gemini.");
    }

    return text;
};

export const callGeminiWithTools = async (
    apiKey: string,
    prompt: string,
    model?: string,
    config: GeminiConfig = {}
): Promise<GeminiResponse> => {
    const chosen = model ?? await getSelectedModel();
    const url = geminiUrl(chosen);

    const body: any = {
        contents: [{ parts: [{ text: prompt }] }]
    };

    if (config.tools) {
        body.tools = config.tools;
    }

    if (config.toolConfig) {
        body.tool_config = config.toolConfig;
    }

    if (config.temperature !== undefined || config.maxOutputTokens !== undefined || config.jsonMode) {
        body.generationConfig = {};
        if (config.temperature !== undefined) body.generationConfig.temperature = config.temperature;
        if (config.maxOutputTokens !== undefined) body.generationConfig.maxOutputTokens = config.maxOutputTokens;
        if (config.jsonMode) body.generationConfig.responseMimeType = "application/json";
    }

    const response = await fetch(url, {
        method: 'POST',
        headers: geminiHeaders(apiKey),
        body: JSON.stringify(body)
    });

    const data = await response.json();

    if (data.error) {
        console.error("Gemini API Error (with tools):", JSON.stringify(data.error, null, 2));
        throw geminiError(data.error, chosen);
    }

    const candidate = data.candidates?.[0];
    const content = candidate?.content;
    const part = content?.parts?.find((p: any) => p.functionCall) ?? content?.parts?.[0];

    if (!part) {
        throw new Error("Nenhuma resposta gerada pelo Gemini.");
    }

    return {
        text: part.text,
        functionCall: part.functionCall
    };
};
