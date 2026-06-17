import React from "react";

const variants = {
  primary: `
    bg-cyan-500
    hover:bg-cyan-400
    text-black
  `,

  secondary: `
    bg-zinc-800
    hover:bg-zinc-700
    text-white
  `,

  success: `
    bg-emerald-500
    hover:bg-emerald-400
    text-black
  `,

  danger: `
    bg-rose-500
    hover:bg-rose-400
    text-white
  `,
};

const sizes = {
  sm: `
    px-3
    py-2
    text-sm
  `,

  md: `
    px-4
    py-2.5
    text-sm
  `,

  lg: `
    px-6
    py-4
    text-base
  `,
};

const PremiumButton = ({
  children,
  variant = "primary",
  size = "md",
  className = "",
  disabled = false,
  icon,
  ...props
}) => {

  return (

    <button
      disabled={disabled}
      className={`
        inline-flex
        items-center
        justify-center
        gap-2
        rounded-lg
        font-medium
        transition-all
        duration-200
        hover:scale-[1.02]
        active:scale-[0.98]
        disabled:opacity-50
        disabled:cursor-not-allowed
        shadow-lg
        ${variants[variant]}
        ${sizes[size]}
        ${className}
      `}
      {...props}
    >

      {icon && (
        <span>{icon}</span>
      )}

      {children}

    </button>
  );
};

export default PremiumButton;
