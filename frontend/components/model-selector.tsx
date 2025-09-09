import React from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface ModelSelectorProps {
  currentModel: string;
  setCurrentModel: (model: string) => void;
}

const models = [
  "gpt-4",
  "gpt-3.5-turbo",
  "claude-2",
  "llama-2-70b",
];

export function ModelSelector({ currentModel, setCurrentModel }: ModelSelectorProps) {
  return (
    <Select value={currentModel} onValueChange={setCurrentModel}>
      <SelectTrigger className="w-[180px]">
        <SelectValue placeholder="Select a model" />
      </SelectTrigger>
      <SelectContent>
        {models.map((model) => (
          <SelectItem key={model} value={model}>
            {model}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}