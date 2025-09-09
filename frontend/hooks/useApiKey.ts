// Заглушка для useApiKey хука
export const useApiKey = () => {
  return {
    hasApiKey: false,
    apiKeyStatus: 'missing',
    currentProvider: 'none',
    hasKey: false,
    provider: 'none',
    label: 'No API Key',
    config: {
      key: '',
      provider: 'openrouter' as const,
      label: ''
    },
    saveConfig: (config: any) => { },
    isValidKey: (key: string, provider: string) => false
  };
};
