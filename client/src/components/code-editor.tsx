import { useEffect, useRef } from "react";

interface CodeEditorProps {
  code: string;
  language: string;
  onChange?: (code: string) => void;
  readOnly?: boolean;
}

export default function CodeEditor({ code, language, onChange, readOnly = false }: CodeEditorProps) {
  const editorRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (editorRef.current && !readOnly) {
      editorRef.current.focus();
    }
  }, [readOnly]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.target as HTMLTextAreaElement;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const value = target.value;
      const newValue = value.substring(0, start) + '    ' + value.substring(end);
      
      if (onChange) {
        onChange(newValue);
      }
      
      // Set cursor position after the tab
      setTimeout(() => {
        target.selectionStart = target.selectionEnd = start + 4;
      }, 0);
    }
  };

  const renderHighlightedCode = (codeText: string) => {
    // Simple syntax highlighting for demonstration
    const lines = codeText.split('\n');
    return lines.map((line, index) => (
      <div key={index} className="flex">
        <span className="text-gray-500 select-none w-8 text-right mr-3">
          {index + 1}
        </span>
        <span 
          className="flex-1"
          dangerouslySetInnerHTML={{ 
            __html: highlightSyntax(line, language)
          }}
        />
      </div>
    ));
  };

  const highlightSyntax = (line: string, lang: string) => {
    let highlighted = line;
    
    if (lang === 'python') {
      // Keywords
      highlighted = highlighted.replace(
        /\b(def|class|if|else|elif|for|while|return|import|from|try|except|with|as|in|and|or|not|True|False|None)\b/g,
        '<span class="syntax-keyword">$1</span>'
      );
      
      // Strings
      highlighted = highlighted.replace(
        /(["'])((?:(?!\1)[^\\]|\\.)*)(\1)/g,
        '<span class="syntax-string">$1$2$3</span>'
      );
      
      // Numbers
      highlighted = highlighted.replace(
        /\b\d+\b/g,
        '<span class="syntax-number">$&</span>'
      );
      
      // Comments
      highlighted = highlighted.replace(
        /#.*/g,
        '<span class="syntax-comment">$&</span>'
      );
    }
    
    return highlighted;
  };

  if (readOnly) {
    return (
      <div className="flex-1 code-editor font-mono text-sm p-4 overflow-auto">
        <div className="space-y-1">
          {renderHighlightedCode(code)}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 relative">
      <textarea
        ref={editorRef}
        value={code}
        onChange={(e) => onChange?.(e.target.value)}
        onKeyDown={handleKeyDown}
        className="w-full h-full code-editor font-mono text-sm p-4 resize-none border-none outline-none bg-gray-900 text-gray-100"
        placeholder="# Write your code here..."
        spellCheck={false}
      />
    </div>
  );
}