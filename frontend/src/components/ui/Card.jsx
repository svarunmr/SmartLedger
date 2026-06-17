import React from 'react';

const Card = ({ children, className = '', title, subtitle }) => (
  <section
    className={`rounded-lg border border-zinc-800 bg-zinc-900/70 p-5 ${className}`}
  >
    {(title || subtitle) && (
      <div className="mb-4">
        {title && (
          <h3 className="text-lg font-semibold text-white">{title}</h3>
        )}
        {subtitle && (
          <p className="mt-1 text-sm text-zinc-500">{subtitle}</p>
        )}
      </div>
    )}
    {children}
  </section>
);

export default Card;
