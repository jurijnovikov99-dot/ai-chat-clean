'use client';

import React, { useState, useEffect } from 'react';
import { Check, ChevronDown, Zap, Brain, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Model } from '@/types';
import { useChatStore } from '@/lib/store';

const categoryIcons = {
  chat: Brain,
  search: Search,
  research: Zap,
};

const categoryColors = {
  chat: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
  search: 'bg-green-500/10 text-green-500 border-green-500/20',
  research: 'bg-purple-500/10 text-purple-500 border-purple-500/20',
};

interface ModelSelectorProps {
  selectedModels: string[];
  onModelsChange: (models: string[]) => void;
}

export default function ModelSelector({ selectedModels, onModelsChange }: ModelSelectorProps) {
  const { config } = useChatStore();
  const [models, setModels] = useState<Model[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchModels();
  }, []);

  const fetchModels = async () => {
    try {
      setIsLoading(true);
      const response = await fetch('/api/models');
      if (!response.ok) throw new Error('Failed to fetch models');
      
      const data = await response.json();
      setModels(data.models || []);
      setError(null);
    } catch (err) {
      setError('Failed to load models');
      console.error('Error fetching models:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleModelToggle = (modelId: string) => {
    const newSelection = selectedModels.includes(modelId)
      ? selectedModels.filter(id => id !== modelId)
      : [...selectedModels, modelId];
    onModelsChange(newSelection);
  };

  const groupedModels = models.reduce((acc, model) => {
    const category = model.provider || 'unknown';
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(model);
    return acc;
  }, {} as { [key: string]: Model[] });

  if (isLoading) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="w-5 h-5" />
            AI Models
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse">
                <div className="h-4 bg-muted rounded w-1/3 mb-2"></div>
                <div className="h-16 bg-muted rounded"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <Brain className="w-5 h-5" />
            Error Loading Models
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">{error}</p>
          <Button onClick={fetchModels} variant="outline" size="sm">
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="w-5 h-5" />
          AI Models
          <Badge variant="secondary" className="ml-auto">
            {selectedModels.length} selected
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[400px] pr-4">
          <div className="space-y-6">
            {Object.entries(groupedModels).map(([category, categoryModels]) => {
              const Icon = categoryIcons[category as keyof typeof categoryIcons];
              const colorClass = categoryColors[category as keyof typeof categoryColors];
              
              return (
                <div key={category} className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Icon className="w-4 h-4" />
                    <h4 className="font-medium capitalize">{category}</h4>
                    <Badge variant="outline" className={colorClass}>
                      {categoryModels.length}
                    </Badge>
                  </div>
                  
                  <div className="space-y-2">
                    {categoryModels.map((model) => (
                      <div
                        key={model.id}
                        className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-accent/50 transition-colors cursor-pointer"
                        onClick={() => handleModelToggle(model.id)}
                      >
                        <Checkbox
                          checked={selectedModels.includes(model.id)}
                          onChange={() => handleModelToggle(model.id)}
                        />
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <h5 className="font-medium text-sm truncate">
                              {model.name}
                            </h5>
                            {model.costLevel === 'low' && (
                              <Badge variant="secondary" className="text-xs">
                                Free
                              </Badge>
                            )}
                          </div>
                          
                          <p className="text-xs text-muted-foreground truncate">
                            {model.description}
                          </p>
                          
                          <div className="flex items-center gap-1 mt-1">
                            {model.capabilities?.slice(0, 2).map((capability) => (
                              <Badge key={capability} variant="outline" className="text-xs">
                                {capability}
                              </Badge>
                            ))}
                            {(model.capabilities?.length || 0) > 2 && (
                              <Badge variant="outline" className="text-xs">
                                +{(model.capabilities?.length || 0) - 2}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}