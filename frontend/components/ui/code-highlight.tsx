'use client';

import { useEffect } from 'react';
import Prism from 'prismjs';

// 🎨 НЕ импортируем тему - используем кастомные CSS из globals.css
// import 'prismjs/themes/prism-tomorrow.css';

// 🔧 ИСПРАВЛЕНО: Динамический импорт компонентов только на клиенте
if (typeof window !== 'undefined') {
  // Добавляем Prism в глобальный объект
  (window as any).Prism = Prism;

  require('prismjs/components/prism-javascript');
  require('prismjs/components/prism-typescript');
  require('prismjs/components/prism-python');
  require('prismjs/components/prism-java');
  require('prismjs/components/prism-json');
  require('prismjs/components/prism-css');
  require('prismjs/components/prism-bash');
  require('prismjs/components/prism-sql');
  require('prismjs/components/prism-yaml');
  require('prismjs/components/prism-markup'); // вместо html
  require('prismjs/components/prism-markdown');
}

interface CodeHighlightProps {
  code: string;
  language: string;
  className?: string;
}

// 🎨 Компонент для подсветки кода с автоопределением языка
export default function CodeHighlight({ code, language, className = '' }: CodeHighlightProps) {

  // 🔍 Нормализация языка
  const normalizeLanguage = (lang: string): string => {
    const langMap: { [key: string]: string } = {
      'js': 'javascript',
      'jsx': 'javascript',
      'ts': 'typescript',
      'tsx': 'typescript',
      'py': 'python',
      'sh': 'bash',
      'shell': 'bash',
      'cmd': 'bash',
      'yml': 'yaml',
      'md': 'markdown',
      'html': 'markup', // Prism использует 'markup' для HTML
      'xml': 'markup',
      'txt': 'plaintext'
    };

    const normalized = lang.toLowerCase();
    return langMap[normalized] || normalized;
  };

  const finalLanguage = normalizeLanguage(language);

  useEffect(() => {
    // Инициализируем PrismJS только на клиенте
    if (typeof window !== 'undefined') {
      // Убеждаемся что Prism доступен в window
      if (!(window as any).Prism) {
        (window as any).Prism = Prism;
      }

      // НЕМЕДЛЕННАЯ подсветка + setTimeout для надежности
      const highlightCode = () => {
        try {
          console.log('🎨 Starting Prism highlighting for language:', finalLanguage);

          // Глобальная подсветка ВСЕХ code элементов
          if ((window as any).Prism && (window as any).Prism.highlightAll) {
            (window as any).Prism.highlightAll();
            console.log('✅ Prism.highlightAll() called');
          }

          // Также ищем конкретные элементы
          const codeElements = document.querySelectorAll(`code.language-${finalLanguage}`);
          console.log('🎨 Found code elements:', codeElements.length);

          codeElements.forEach((element, index) => {
            try {
              // Принудительно подсвечиваем элемент
              if ((window as any).Prism && (window as any).Prism.highlightElement) {
                (window as any).Prism.highlightElement(element);
                console.log(`✅ Code highlighted for element ${index}`);
              }
            } catch (e) {
              console.warn('❌ Prism highlight failed for element:', e);
            }
          });

        } catch (e) {
          console.warn('❌ Prism highlighting failed:', e);
        }
      };

      // Вызываем немедленно и через timeout
      highlightCode();
      setTimeout(highlightCode, 100);
      setTimeout(highlightCode, 300);
    }
  }, [code, language, finalLanguage]);

  return (
    <div className={`relative ${className}`}>
      {/* Заголовок с языком */}
      {language && (
        <div className="flex items-center justify-between px-4 py-2 bg-gray-800/50 border-b border-gray-700/50 text-xs text-gray-400">
          <span className="font-mono uppercase tracking-wide">{finalLanguage}</span>
          <button
            onClick={() => navigator.clipboard.writeText(code)}
            className="px-2 py-1 rounded bg-gray-700/50 hover:bg-gray-600/50 transition-colors text-gray-300 hover:text-white"
            title="Копировать код"
          >
            Copy
          </button>
        </div>
      )}

      {/* Блок кода */}
      <pre className="prism-code-block !m-0 !p-3 !rounded-lg overflow-x-auto text-sm bg-gray-900/50 border border-gray-700/30">
        <code
          className={`language-${finalLanguage} prism-code-text`}
          data-language={finalLanguage}
          style={{ 
            fontFamily: 'JetBrains Mono, Monaco, Consolas, monospace',
            color: 'inherit' // Наследуем цвет от Prism
          }}
        >
          {code}
        </code>
      </pre>
    </div>
  );
}

// 🔧 Хук для автоматического парсинга markdown code blocks
export function useCodeBlockParser(text: string) {
  const parseCodeBlocks = (content: string) => {
    const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g;
    const parts = [];
    let lastIndex = 0;
    let match;

    console.log('🔍 Parsing content for code blocks:', content.substring(0, 100));

    while ((match = codeBlockRegex.exec(content)) !== null) {
      console.log('✅ Found code block:', match[1] || 'no-lang', match[2].substring(0, 50));
      
      // Добавляем текст до code block
      if (match.index > lastIndex) {
        parts.push({
          type: 'text',
          content: content.slice(lastIndex, match.index)
        });
      }

      // Добавляем code block
      parts.push({
        type: 'code',
        language: match[1] || 'plaintext',
        content: match[2].trim()
      });

      lastIndex = match.index + match[0].length;
    }

    // Если не нашли code blocks, проверяем на встроенный код
    if (parts.length === 0) {
      const inlineCodeDetection = detectInlineCode(content);
      if (inlineCodeDetection.hasCode) {
        console.log('🔍 Detected inline code, treating as code block');
        parts.push({
          type: 'code',
          language: inlineCodeDetection.language,
          content: inlineCodeDetection.code
        });
        return parts;
      }
    }

    // Добавляем оставшийся текст
    if (lastIndex < content.length) {
      parts.push({
        type: 'text',
        content: content.slice(lastIndex)
      });
    }

    console.log('📊 Parsing result:', parts.length, 'parts');
    return parts;
  };

  return parseCodeBlocks(text);
}

// 🔍 Автоматическое определение кода в тексте
function detectInlineCode(text: string): { hasCode: boolean; language: string; code: string } {
  // Простые паттерны для определения кода
  const codePatterns = [
    { pattern: /function\s+\w+\s*\([^)]*\)\s*\{/, language: 'javascript' },
    { pattern: /const\s+\w+\s*=/, language: 'javascript' },
    { pattern: /import.*from/, language: 'javascript' },
    { pattern: /def\s+\w+\s*\([^)]*\)\s*:/, language: 'python' },
    { pattern: /class\s+\w+.*:/, language: 'python' },
    { pattern: /if\s+__name__\s*==\s*['"']__main__['"]/, language: 'python' },
    { pattern: /<\w+.*>.*<\/\w+>/, language: 'html' },
    { pattern: /\w+\s*\{\s*[\w-]+\s*:/, language: 'css' }
  ];

  for (const { pattern, language } of codePatterns) {
    if (pattern.test(text)) {
      return { hasCode: true, language, code: text.trim() };
    }
  }

  return { hasCode: false, language: 'text', code: text };
}
