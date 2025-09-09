'use client';

import React, { useEffect, useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { Button } from './button';

// Динамический импорт Prism.js
const loadPrism = async () => {
  if (typeof window !== 'undefined') {
    const Prism = await import('prismjs');
    
    // Загружаем основные языки
    await import('prismjs/components/prism-javascript');
    await import('prismjs/components/prism-typescript');
    await import('prismjs/components/prism-jsx');
    await import('prismjs/components/prism-tsx');
    await import('prismjs/components/prism-python');
    await import('prismjs/components/prism-java');
    await import('prismjs/components/prism-css');
    await import('prismjs/components/prism-json');
    await import('prismjs/components/prism-bash');
    await import('prismjs/components/prism-sql');
    await import('prismjs/components/prism-markdown');
    
    return Prism.default;
  }
  return null;
};

interface CodeBlockProps {
  code: string;
  language?: string;
  showLineNumbers?: boolean;
  className?: string;
}

export const CodeBlock: React.FC<CodeBlockProps> = ({
  code,
  language = 'javascript',
  showLineNumbers = false,
  className = ''
}) => {
  const [highlightedCode, setHighlightedCode] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [Prism, setPrism] = useState<any>(null);

  useEffect(() => {
    loadPrism().then((prism) => {
      if (prism) {
        setPrism(prism);
        try {
          const highlighted = prism.highlight(
            code,
            prism.languages[language] || prism.languages.javascript,
            language
          );
          setHighlightedCode(highlighted);
        } catch (error) {
          console.warn('Prism highlighting failed:', error);
          setHighlightedCode(code);
        }
      }
    });
  }, [code, language]);

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy code:', error);
    }
  };

  const getLanguageLabel = (lang: string) => {
    const labels: Record<string, string> = {
      javascript: 'JavaScript',
      typescript: 'TypeScript',
      jsx: 'JSX',
      tsx: 'TSX',
      python: 'Python',
      java: 'Java',
      css: 'CSS',
      json: 'JSON',
      bash: 'Bash',
      sql: 'SQL',
      markdown: 'Markdown'
    };
    return labels[lang] || lang.toUpperCase();
  };

  return (
    <div className={`relative group ${className}`}>
      {/* Заголовок с языком и кнопкой копирования */}
      <div className="flex items-center justify-between bg-gray-800 px-4 py-2 rounded-t-lg border-b border-gray-700">
        <span className="text-xs font-medium text-gray-300">
          {getLanguageLabel(language)}
        </span>
        <Button
          variant="ghost"
          size="sm"
          onClick={copyToClipboard}
          className="h-6 w-6 p-0 text-gray-400 hover:text-white hover:bg-gray-700"
        >
          {copied ? (
            <Check className="h-3 w-3" />
          ) : (
            <Copy className="h-3 w-3" />
          )}
        </Button>
      </div>

      {/* Блок кода */}
      <div className="relative">
        <pre className="bg-gray-900 p-4 rounded-b-lg overflow-x-auto text-sm">
          <code
            className={`language-${language} text-gray-100`}
            dangerouslySetInnerHTML={{
              __html: highlightedCode || code
            }}
          />
        </pre>
        
        {showLineNumbers && (
          <div className="absolute left-0 top-0 p-4 text-gray-500 text-sm select-none pointer-events-none">
            {code.split('\n').map((_, index) => (
              <div key={index} className="leading-6">
                {index + 1}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default CodeBlock;
