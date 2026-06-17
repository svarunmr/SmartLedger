import React from 'react';
import { AlertCircle } from 'lucide-react';

const ErrorState = ({ message }) => (
  <div className="flex items-start gap-3 rounded-lg border border-rose-500/25 bg-rose-500/10 p-4 text-rose-200">
    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
    <span>{message}</span>
  </div>
);

export default ErrorState;
