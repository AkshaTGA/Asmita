import React from 'react';
import { useRouteError, isRouteErrorResponse, Link } from 'react-router-dom';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

export default function ErrorBoundary() {
  const error = useRouteError();
  console.error('Route error captured by ErrorBoundary:', error);

  let errorTitle = 'Arena Display Encountered an Issue';
  let errorMessage = 'An unexpected error occurred while rendering this page.';
  let statusCode = null;

  if (isRouteErrorResponse(error)) {
    statusCode = error.status;
    errorTitle = error.statusText || 'Navigation Error';
    errorMessage = error.data?.message || errorMessage;
  } else if (error instanceof Error) {
    errorMessage = error.message;
  } else if (typeof error === 'string') {
    errorMessage = error;
  }

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-4 space-y-6">
      <div className="w-16 h-16 rounded-3xl bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center justify-center shadow-lg shadow-rose-500/5">
        <AlertTriangle className="w-8 h-8" />
      </div>

      <div className="space-y-2 max-w-lg">
        {statusCode && (
          <div className="text-[11px] font-bold text-rose-400 uppercase tracking-widest font-mono">
            Error {statusCode}
          </div>
        )}
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white font-heading">
          {errorTitle}
        </h1>
        <p className="text-slate-400 text-sm leading-relaxed max-w-md mx-auto">
          {errorMessage}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          onClick={() => window.location.reload()}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition shadow-md shadow-amber-500/10"
        >
          <RefreshCw className="w-4 h-4" />
          Reload Arena
        </button>
        <Link
          to="/"
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 font-bold text-xs transition"
        >
          <Home className="w-4 h-4" />
          Return to Arena Home
        </Link>
      </div>

      {error?.stack && process.env.NODE_ENV !== 'production' && (
        <details className="text-left max-w-xl w-full mt-4 p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-400 overflow-auto max-h-48">
          <summary className="cursor-pointer text-slate-500 hover:text-slate-300 font-sans text-xs">
            Show Technical Diagnostic
          </summary>
          <pre className="mt-2 text-[11px] text-rose-300/80 whitespace-pre-wrap">
            {error.stack}
          </pre>
        </details>
      )}
    </div>
  );
}
