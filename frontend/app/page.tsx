'use client';

import dynamic from 'next/dynamic';

const NewApp = dynamic(
  () => import('@/components/NewApp'),
  { 
    ssr: false,
    loading: () => (
      <div className="min-h-screen bg-chat-bg flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-6 bg-brand-blue rounded-full flex items-center justify-center animate-pulse">
            <div className="w-8 h-8 bg-white rounded-full"></div>
          </div>
          <h2 className="text-2xl font-bold mb-4 text-text-primary">
            Загрузка AI Chat...
          </h2>
          <p className="text-text-secondary">Профессиональный интерфейс загружается</p>
        </div>
      </div>
    )
  }
);

export default function HomePage() {
  return <NewApp />;
}
