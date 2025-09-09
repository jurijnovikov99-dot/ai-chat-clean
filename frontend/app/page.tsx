'use client';

import dynamic from 'next/dynamic';

const ChatInterface = dynamic(
  () => import('@/components/ChatInterface'),
  { 
    ssr: false,
    loading: () => (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-blue-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center animate-pulse">
            <div className="w-10 h-10 bg-white rounded-full"></div>
          </div>
          <h2 className="text-2xl font-bold mb-4 bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
            Загрузка AI интерфейса...
          </h2>
          <p className="text-gray-300">Скоро всё будет готово</p>
        </div>
      </div>
    )
  }
);

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      <ChatInterface />
    </div>
  );
}
