import { useState, useEffect } from 'react';

interface UseApiReturn {
  isConnected: boolean;
  isLoading: boolean;
  error: string | null;
  testConnection: () => Promise<void>;
}

export function useApi(): UseApiReturn {
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const testConnection = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/health', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        setIsConnected(true);
      } else {
        setIsConnected(false);
        setError(`HTTP ${response.status}`);
      }
    } catch (err) {
      setIsConnected(false);
      setError(err instanceof Error ? err.message : 'Connection failed');
    } finally {
      setIsLoading(false);
    }
  };

  // Проверяем соединение при загрузке
  useEffect(() => {
    testConnection();
  }, []);

  return {
    isConnected,
    isLoading,
    error,
    testConnection,
  };
}
