'use client';

import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Wrench } from 'lucide-react';

interface Tool {
  id: string;
  name: string;
  description: string;
  category?: string;
  enabled?: boolean;
}

interface ToolsPanelProps {
  onSelectTool: (toolId: string) => void;
}

export default function ToolsPanel({ onSelectTool }: ToolsPanelProps) {
  const [open, setOpen] = useState(false);
  const [tools, setTools] = useState<Tool[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Загрузка списка tools при открытии панели
  useEffect(() => {
    if (open) {
      loadTools();
    }
  }, [open]);

  const loadTools = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/tools/');
      const data = await response.json();
      
      if (data.success) {
        setTools(data.tools);
      } else {
        setError('Failed to load tools');
      }
    } catch (error) {
      console.error('Error loading tools:', error);
      setError('Error loading tools');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button 
          variant="outline" 
          size="sm"
          className="bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-700 hover:text-white"
        >
          <Wrench className="w-4 h-4 mr-2" />
          Tools
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-gray-900 border-gray-700 text-white max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="text-white">Available Tools</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-3 overflow-y-auto max-h-[60vh]">
          {loading && (
            <div className="text-center py-4 text-gray-400">
              Loading tools...
            </div>
          )}
          
          {error && (
            <div className="text-center py-4 text-red-400">
              {error}
            </div>
          )}
          
          {!loading && !error && tools.length === 0 && (
            <div className="text-center py-4 text-gray-400">
              No tools available
            </div>
          )}
          
          {!loading && !error && tools.map((tool) => (
            <div
              key={tool.id}
              className={`p-3 border border-gray-700 rounded-lg hover:bg-gray-800 cursor-pointer transition-colors ${!tool.enabled ? 'opacity-50 cursor-not-allowed' : ''}`}
              onClick={() => {
                if (tool.enabled) {
                  onSelectTool(tool.id);
                  setOpen(false);
                }
              }}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="font-medium text-white">{tool.name}</h3>
                  <p className="text-sm text-gray-400 mt-1">{tool.description}</p>
                  {tool.category && (
                    <span className="inline-block mt-2 px-2 py-1 text-xs bg-blue-600 text-white rounded">
                      {tool.category}
                    </span>
                  )}
                  {!tool.enabled && (
                    <span className="inline-block mt-2 ml-2 px-2 py-1 text-xs bg-gray-600 text-white rounded">
                      Disabled
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}