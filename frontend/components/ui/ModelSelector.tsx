import React, { useState, useEffect } from 'react'

interface Model {
  id: string
  name: string
  category: string
}

interface ModelSelectorProps {
  selectedModels: string[]
  onModelsChange: (models: string[]) => void
}

const ModelSelector: React.FC<ModelSelectorProps> = ({ selectedModels, onModelsChange }) => {
  const [models, setModels] = useState<Model[]>([])

  useEffect(() => {
    fetchModels()
  }, [])

  const fetchModels = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/models')
      const data = await response.json()
      setModels(data.models || [])
    } catch (error) {
      console.error('Failed to fetch models:', error)
      setModels([
        { id: 'gpt-4', name: 'GPT-4', category: 'OpenAI' },
        { id: 'claude-3', name: 'Claude 3', category: 'Anthropic' },
      ])
    }
  }

  const handleModelToggle = (modelId: string) => {
    const newSelection = selectedModels.includes(modelId)
      ? selectedModels.filter(id => id !== modelId)
      : [...selectedModels, modelId]
    onModelsChange(newSelection)
  }

  const groupedModels = models.reduce((acc, model) => {
    if (!acc[model.category]) {
      acc[model.category] = []
    }
    acc[model.category].push(model)
    return acc
  }, {} as { [key: string]: Model[] })

  return (
    <div className="bg-white dark:bg-gray-800 border rounded-xl p-6">
      <h3 className="text-lg font-semibold mb-4">AI Models</h3>

      <div className="space-y-4">
        {Object.entries(groupedModels).map(([category, categoryModels]) => (
          <div key={category}>
            <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              {category}
            </h4>
            <div className="space-y-2">
              {categoryModels.map((model) => (
                <label
                  key={model.id}
                  className="flex items-center p-3 rounded-lg border hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selectedModels.includes(model.id)}
                    onChange={() => handleModelToggle(model.id)}
                    className="w-4 h-4 text-blue-600 rounded"
                  />
                  <div className="ml-3">
                    <div className="text-sm font-medium">{model.name}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default ModelSelector