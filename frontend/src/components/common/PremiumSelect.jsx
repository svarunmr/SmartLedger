import React from "react";

const PremiumSelect = ({
  label,
  error,
  options = [],
  className = "",
  selectClassName = "",
  ...props
}) => {

  return (

    <div className={`space-y-2 ${className}`}>

      {/* LABEL */}

      {label && (

        <label
          className="
            text-sm
            font-medium
            text-zinc-300
          "
        >

          {label}

        </label>

      )}

      {/* SELECT */}

      <select
        className={`
          w-full
          rounded-2xl
          border
          border-zinc-700
          bg-zinc-950
          px-4
          py-3
          text-white
          outline-none
          transition-all
          duration-200
          focus:border-cyan-500
          focus:ring-2
          focus:ring-cyan-500/20
          ${selectClassName}
        `}
        {...props}
      >

        {options.map((option) => (

          <option
            key={option.value}
            value={option.value}
          >

            {option.label}

          </option>

        ))}

      </select>

      {/* ERROR */}

      {error && (

        <p
          className="
            text-sm
            text-rose-400
          "
        >

          {error}

        </p>

      )}

    </div>
  );
};

export default PremiumSelect;