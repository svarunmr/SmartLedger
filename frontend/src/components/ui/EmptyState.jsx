import React from 'react';

const EmptyState = ({ action, message, title }) => (
  <div className="rounded-lg border border-dashed border-zinc-700 p-8 text-center">
    <h3 className="font-semibold text-white">{title}</h3>
    <p className="mx-auto mt-2 max-w-xl text-sm text-zinc-500">
      {message}
    </p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export default EmptyState;
