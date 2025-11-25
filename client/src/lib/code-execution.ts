export interface CodeExecutionResult {
  output?: string;
  error?: string;
  executionTime?: number;
}

export async function executeCode(code: string, language: string): Promise<CodeExecutionResult> {
  try {
    const response = await fetch('/api/execute', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        code,
        language
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    return result;
  } catch (error) {
    return {
      error: `Execution failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      output: undefined,
      executionTime: 0
    };
  }
}

export function validateCode(code: string, language: string): string | null {
  if (!code.trim()) {
    return 'Code cannot be empty';
  }

  // Basic syntax validation for different languages
  switch (language) {
    case 'python':
      if (code.includes('import os') || code.includes('import subprocess')) {
        return 'System imports are not allowed';
      }
      break;
    case 'javascript':
      if (code.includes('require(') || code.includes('import(')) {
        return 'Dynamic imports are not allowed';
      }
      break;
    default:
      break;
  }

  return null;
}
