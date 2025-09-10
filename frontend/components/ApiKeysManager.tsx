'use client';

import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Key, CheckCircle, XCircle, Loader2 } from 'lucide-react';

interface Provider {
  id: string;
  name: string;
  description: string;
  envKey: string;
}

interface ApiKeyStatus {
  [key: string]: boolean;
}

export function ApiKeysManager() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [status, setStatus] = useState<ApiKeyStatus>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProviders();
    fetchStatus();
  }, []);

  const fetchProviders = async () => {
    try {
      const response = await fetch('/api/v1/api-keys/providers');
      const data = await response.json();
      setProviders(data.providers);
    } catch (error) {
      console.error('Failed to fetch providers:', error);
    }
  };

  const fetchStatus = async () => {
    try {
      const response = await fetch('/api/v1/api-keys/status');
      const data = await response.json();
      setStatus(data.status);
    } catch (error) {
      console.error('Failed to fetch status:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Key className="w-5 h-5 text-gray-300" />
        <h2 className="text-lg font-semibold text-white">API Keys Management</h2>
      </div>
      
      <div className="space-y-4">
        {providers.map((provider) => (
          <div 
            key={provider.id}
            className="border border-gray-600 rounded-lg p-4 bg-gray-800"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium text-white">{provider.name}</h3>
                <p className="text-sm text-gray-300">{provider.description}</p>
                <p className="text-xs text-gray-400 font-mono">{provider.envKey}</p>
              </div>
              <div className="flex items-center gap-2">
                {status[provider.id] ? (
                  <div className="flex items-center gap-1 text-green-400">
                    <CheckCircle className="w-4 h-4" />
                    <span className="text-sm">Configured</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1 text-red-400">
                    <XCircle className="w-4 h-4" />
                    <span className="text-sm">Not configured</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
      
      <div className="text-sm text-gray-400">
        <p>Configure API keys in your environment variables or .env file.</p>
        <p>For security, API keys are not displayed in the interface.</p>
      </div>
    </div>
  );
}