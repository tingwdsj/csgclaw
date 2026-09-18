export const MODEL_PROVIDER_PRESETS = {
  openai: {
    avatar: "model-providers/openai-api.svg",
    // Where the user creates the key. Shown in the API-key field's hint so
    // "paste your key" comes with somewhere to get one.
    consoleURL: "https://platform.openai.com/api-keys",
    defaultBaseURL: "https://api.openai.com/v1",
    defaultDisplayName: "OpenAI API",
  },
  zhipu: {
    avatar: "model-providers/zhipu.svg",
    consoleURL: "https://open.bigmodel.cn/usercenter/apikeys",
    defaultBaseURL: "https://open.bigmodel.cn/api/paas/v4",
    defaultDisplayName: "Zhipu API",
  },
  deepseek: {
    avatar: "model-providers/deepseek.svg",
    consoleURL: "https://platform.deepseek.com/api_keys",
    defaultBaseURL: "https://api.deepseek.com/v1",
    defaultDisplayName: "DeepSeek API",
  },
  custom: {
    avatar: "model-providers/customize.svg",
    consoleURL: "",
    defaultBaseURL: "",
    defaultDisplayName: "Custom API",
  },
} as const;

export type ModelProviderPreset = keyof typeof MODEL_PROVIDER_PRESETS;

export function normalizeModelProviderPreset(value: unknown): ModelProviderPreset {
  switch (
    String(value ?? "")
      .trim()
      .toLowerCase()
  ) {
    case "openai":
      return "openai";
    case "zhipu":
      return "zhipu";
    case "deepseek":
      return "deepseek";
    default:
      return "custom";
  }
}

export function modelProviderPresetMeta(value: unknown) {
  return MODEL_PROVIDER_PRESETS[normalizeModelProviderPreset(value)];
}
