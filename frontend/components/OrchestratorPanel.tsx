'use client';

import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Play, Users, Activity, Loader2 } from 'lucide-react';

interface Agent {
  name: string;
  status: 'active' | 'idle' | 'error';
}

interface SystemStatus {
  memory_system: string;
  agents_available: string[];
  status: string;
}

interface TaskResult {
  finalAnswer: string;
  success: boolean;
  results?: any[];
  plan?: any[];
  error?: string;
}

export function OrchestratorPanel() {
  const [agents, setAgents] = useState<string[]>([]);
  const [systemStatus, setSystemStatus] = useState<SystemStatus | null>(null);
  const [task, setTask] = useState('');
  const [result, setResult] = useState<TaskResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [statusLoading, setStatusLoading] = useState(true);

  useEffect(() => {
    fetchAgents();
    fetchSystemStatus();
  }, []);

  const fetchAgents = async () => {
    try {
      const response = await fetch('/api/v1/orchestrator/agents');
      const data = await response.json();
      setAgents(data.agents);
    } catch (error) {
      console.error('Failed to fetch agents:', error);
    }
  };

  const fetchSystemStatus = async () => {
    try {
      const response = await fetch('/api/v1/orchestrator/status');
      const data = await response.json();
      setSystemStatus(data);
    } catch (error) {
      console.error('Failed to fetch system status:', error);
    } finally {
      setStatusLoading(false);
    }
  };

  const runTask = async () => {
    if (!task.trim()) return;
    
    setLoading(true);
    setResult(null);
    
    try {
      const response = await fetch('/api/v1/orchestrator/run-task', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          task: task.trim(),
          userId: 'demo-user', // В реальном приложении это должен быть настоящий ID пользователя
        }),
      });
      
      const data = await response.json();
      setResult(data);
    } catch (error) {
      console.error('Failed to run task:', error);
      setResult({
        finalAnswer: 'Error: Failed to execute task',
        success: false,
        error: 'Network error',
      });
    } finally {
      setLoading(false);
    }
  };

  if (statusLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Play className="w-5 h-5 text-gray-300" />
        <h2 className="text-lg font-semibold text-white">Orchestrator Panel</h2>
      </div>
      
      {/* System Status */}
      {systemStatus && (
        <div className="border border-gray-600 rounded-lg p-4 bg-gray-800">
          <div className="flex items-center gap-2 mb-3">
            <Activity className="w-4 h-4 text-gray-300" />
            <h3 className="font-medium text-white">System Status</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <span className="text-gray-400">Memory System:</span>
              <span className={`ml-2 ${systemStatus.memory_system === 'connected' ? 'text-green-400' : 'text-red-400'}`}>
                {systemStatus.memory_system}
              </span>
            </div>
            <div>
              <span className="text-gray-400">Status:</span>
              <span className={`ml-2 ${systemStatus.status === 'operational' ? 'text-green-400' : 'text-red-400'}`}>
                {systemStatus.status}
              </span>
            </div>
            <div>
              <span className="text-gray-400">Agents:</span>
              <span className="ml-2 text-white">{systemStatus.agents_available.length}</span>
            </div>
          </div>
        </div>
      )}
      
      {/* Available Agents */}
      <div className="border border-chat-border rounded-lg p-4 bg-chat-surface-elevated">
        <div className="flex items-center gap-2 mb-3">
          <Users className="w-4 h-4" />
          <h3 className="font-medium">Available Agents</h3>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {agents.map((agent) => (
            <div key={agent} className="text-sm text-text-tertiary bg-chat-surface p-2 rounded">
              {agent}
            </div>
          ))}
        </div>
      </div>
      
      {/* Task Execution */}
      <div className="border border-chat-border rounded-lg p-4 bg-chat-surface-elevated">
        <h3 className="font-medium mb-3">Execute Task</h3>
        <div className="space-y-3">
          <textarea
            value={task}
            onChange={(e) => setTask(e.target.value)}
            placeholder="Enter task description..."
            className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder:text-gray-400 resize-none focus:outline-none focus:border-emerald-500 transition-colors"
            rows={3}
          />
          <Button
            onClick={runTask}
            disabled={!task.trim() || loading}
            className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Executing...
              </>
            ) : (
              <>
                <Play className="w-4 h-4 mr-2" />
                Run Task
              </>
            )}
          </Button>
        </div>
      </div>
      
      {/* Task Result */}
      {result && (
        <div className="border border-gray-600 rounded-lg p-4 bg-gray-800">
          <h3 className="font-medium mb-3 text-white">Task Result</h3>
          <div className="p-3 rounded-lg bg-gray-700 border border-gray-600">
            <div className="text-sm text-gray-300">
              Status: {result.success ? 'Success' : 'Failed'}
            </div>
            <div className="mt-2 text-sm text-white">
              {result.finalAnswer}
            </div>
            {result.error && (
              <div className="mt-2 text-sm text-gray-400">
                Error: {result.error}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}