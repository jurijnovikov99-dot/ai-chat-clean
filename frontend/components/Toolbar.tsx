// Speech-to-Text and Text-to-Speech Toolbar for AI Chat

import React from 'react';
import { Mic, Volume2, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface ToolbarProps {
  onListen: () => void;
  onMic: () => void;
  isListening: boolean;
  isSpeaking: boolean;
}

export const Toolbar: React.FC<ToolbarProps> = ({ onListen, onMic, isListening, isSpeaking }) => {
  return (
    <TooltipProvider>
      <div className="flex items-center space-x-2 p-2 bg-transparent">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={onMic}
              className={isListening ? 'text-red-500' : ''}
            >
              <Mic className="h-5 w-5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>Голосовой ввод (STT) - только русский язык</p>
          </TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={onListen}
              disabled={isSpeaking}
            >
              <Volume2 className="h-5 w-5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>Прослушать ответ (TTS - ElevenLabs, fallback if no key)</p>
          </TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  );
};