import React from 'react';
import { Loader2 } from 'lucide-react';

const variants = {
  primary: 'bg-cyan-400 text-zinc-950 hover:bg-cyan-300',
  secondary:
    'border border-zinc-700 bg-zinc-900 text-zinc-100 hover:border-cyan-400/50',
  danger:
    'border border-rose-500/30 bg-rose-500/10 text-rose-100 hover:bg-rose-500/20',
  success:
    'border border-emerald-500/30 bg-emerald-500/10 text-emerald-100 hover:bg-emerald-500/20',
};

const sizes = {
  sm: 'px-3 py-2 text-sm',
  md: 'px-4 py-2.5 text-sm',
  lg: 'px-5 py-3 text-base',
};

const Button = ({
  children,
  className = '',
  disabled = false,
  loading = false,
  type = 'button',
  variant = 'primary',
  size = 'md',
  ...props
}) => (
  <button
    type={type}
    disabled={disabled || loading}
    className={`inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${sizes[size]} ${className}`}
    {...props}
  >
    {loading && <Loader2 className="h-4 w-4 animate-spin" />}
    {children}
  </button>
);

export default Button;
