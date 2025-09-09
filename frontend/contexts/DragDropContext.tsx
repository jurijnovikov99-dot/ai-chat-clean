'use client';

import React, { createContext, useContext, useState, useRef } from 'react';
import { DragDropManager, PanelConfig, DragState } from '@/lib/agent/dragDrop';

interface DragDropContextType {
  dragManager: DragDropManager;
  dragState: DragState;
  startDrag: (panel: PanelConfig, event: React.DragEvent) => void;
  endDrag: () => void;
  dragOver: (zone: string, index: number) => void;
  drop: (zone: 'left' | 'center' | 'right', index: number) => void;
}

const DragDropContext = createContext<DragDropContextType | null>(null);

interface DragDropProviderProps {
  children: React.ReactNode;
  initialPanels?: PanelConfig[];
}

export const DragDropProvider: React.FC<DragDropProviderProps> = ({
  children,
  initialPanels = []
}) => {
  const dragManagerRef = useRef(new DragDropManager());
  const [dragState, setDragState] = useState<DragState>({
    isDragging: false,
    draggedPanelId: null,
    startPosition: { x: 0, y: 0 },
    offset: { x: 0, y: 0 },
  });

  const startDrag = (panel: PanelConfig, event: React.DragEvent) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const startX = event.clientX;
    const startY = event.clientY;

    dragManagerRef.current.startDrag(panel.id, startX, startY);
    setDragState(dragManagerRef.current.getDragState());

    event.dataTransfer.setData('text/plain', panel.id);
    event.dataTransfer.effectAllowed = 'move';
  };

  const endDrag = () => {
    dragManagerRef.current.endDrag();
    setDragState(dragManagerRef.current.getDragState());
  };

  const dragOver = (zone: string, index: number) => {
    // Stub implementation
  };

  const drop = (zone: 'left' | 'center' | 'right', index: number) => {
    // Stub implementation
    endDrag();
  };

  const value: DragDropContextType = {
    dragManager: dragManagerRef.current,
    dragState,
    startDrag,
    endDrag,
    dragOver,
    drop,
  };

  return (
    <DragDropContext.Provider value={value}>
      {children}
    </DragDropContext.Provider>
  );
};

export const useDragDrop = (): DragDropContextType => {
  const context = useContext(DragDropContext);
  if (!context) {
    throw new Error('useDragDrop must be used within a DragDropProvider');
  }
  return context;
};

export default DragDropContext;