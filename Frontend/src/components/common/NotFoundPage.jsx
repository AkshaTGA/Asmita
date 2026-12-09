import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Home } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4 space-y-6">
      <div className="w-16 h-16 rounded-3xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center">
        {/* <Compass className="w-8 h-8 animate-spin" /> */}
      </div>

      <div className="space-y-2">
        <h1 className="text-4xl font-black text-white font-heading">404: Arena Zone Not Found</h1>
        <p className="text-slate-400 text-sm max-w-md">
          The sports court or campus wing you requested does not exist on the Asmita arena map.
        </p>
      </div>

      <Link
        to="/"
        className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition"
      >
        <Home className="w-4 h-4" />
        Return to Arena Home
      </Link>
    </div>
  );
}
