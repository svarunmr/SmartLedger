import React from 'react';

const Input = ({ className = '', label, ...props }) => (
  <label className="space-y-2 text-sm text-zinc-300">
    {label && <span>{label}</span>}
    <input
      className={`w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none transition focus:border-cyan-400 ${className}`}
      {...props}
    />
  </label>
);

export default Input;
