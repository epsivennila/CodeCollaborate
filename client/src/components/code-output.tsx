import { CheckCircle, XCircle, Clock } from "lucide-react";

interface CodeOutputProps {
  result?: {
    output?: string;
    error?: string;
    executionTime?: number;
  } | null;
  isExecuting?: boolean;
}

export default function CodeOutput({ result, isExecuting = false }: CodeOutputProps) {
  if (isExecuting) {
    return (
      <div className="p-4 font-mono text-sm overflow-auto">
        <div className="flex items-center text-primary mb-2">
          <Clock className="mr-2 h-4 w-4 animate-spin" />
          <span className="font-medium">Executing code...</span>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-3">
          <div className="text-gray-600">Please wait...</div>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="p-4 font-mono text-sm overflow-auto">
        <div className="bg-white border border-gray-200 rounded-lg p-3">
          <div className="text-gray-600 text-xs">Ready to run code...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 font-mono text-sm overflow-auto">
      {/* Execution Status */}
      <div className="mb-4">
        <div className={`flex items-center mb-2 ${result.error ? 'text-error' : 'text-success'}`}>
          {result.error ? (
            <>
              <XCircle className="mr-2 h-4 w-4" />
              <span className="font-medium">Execution Failed</span>
            </>
          ) : (
            <>
              <CheckCircle className="mr-2 h-4 w-4" />
              <span className="font-medium">Execution Successful</span>
            </>
          )}
        </div>
        {result.executionTime !== undefined && (
          <div className="text-xs text-gray-500">
          Runtime: {result.executionTime}ms
          </div>
        )}
      </div>
      
      {/* Output Content */}
      <div className="bg-white border border-gray-200 rounded-lg p-3">
        {result.error ? (
          <div className="text-error whitespace-pre-wrap">
            {result.error}
          </div>
        ) : (
          <div className="text-gray-900 whitespace-pre-wrap">
            {result.output || 'No output'}
          </div>
        )}
      </div>
    </div>
  );
}