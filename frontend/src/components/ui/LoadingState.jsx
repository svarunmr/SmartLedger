import React from 'react';
import { Loader2 } from 'lucide-react';

const LoadingState = ({ message = 'Loading...' }) => (
  <div className="flex items-center justify-center py-12 text-zinc-400">
    <Loader2 className="mr-2 h-5 w-5 animate-spin text-cyan-300" />
    {message}
  </div>
);

export default LoadingState;
