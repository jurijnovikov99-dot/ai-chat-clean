/**
 * Global type declarations for window objects and external libraries
 */

declare global {
  interface Window {
    Prism?: {
      highlightAll: () => void;
      highlightElement: (element: Element) => void;
      highlightAllUnder: (container: Element) => void;
    };
    webkitSpeechRecognition?: any;
    SpeechRecognition?: any;
    gtag?: (...args: any[]) => void;
  }
}

// Prism.js types
declare module 'prismjs' {
  const Prism: {
    highlightAll: () => void;
    highlightElement: (element: Element) => void;
    highlightAllUnder: (container: Element) => void;
    languages: Record<string, any>;
    plugins: Record<string, any>;
  };
  export = Prism;
}

// Extend the File interface for additional properties
declare global {
  interface File {
    preview?: string;
    webkitRelativePath?: string;
  }
}

export {};