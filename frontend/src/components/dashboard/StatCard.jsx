import React from "react";

const StatCard = ({
  title,
  value,
  change,
  icon,
  positive = true,
}) => {

  return (

    <div
      className="
        relative
        overflow-hidden
        rounded-xl
        border
        border-zinc-800
        bg-zinc-900/60
        backdrop-blur-xl
        p-4
        shadow-xl
      "
    >

      {/* Glow */}

      <div
        className="
          absolute
          top-0
          right-0
          w-20
          h-20
          bg-cyan-500/5
          blur-2xl
        "
      />

      <div className="relative z-10">

        {/* Top */}

        <div
          className="
            flex
            items-start
            justify-between
          "
        >

          <div>

            <p
              className="
                text-sm
                text-zinc-400
              "
            >

              {title}

            </p>

            <h3
              className="
                mt-2
                text-xl
                md:text-2xl
                font-semibold
                tracking-tight
                text-white
              "
            >

              {value}

            </h3>

          </div>

          <div
            className="
              flex
              items-center
              justify-center
              w-10
              h-10
              rounded-xl
              bg-cyan-500/10
              text-cyan-400
            "
          >

            {icon}

          </div>

        </div>

        {/* Bottom */}

        {change && (

          <div className="mt-4">

            <span
              className={`
                inline-flex
                items-center
                rounded-full
                px-3
                py-1
                text-xs
                font-medium
                ${
                  positive
                    ? `
                      bg-emerald-500/10
                      text-emerald-400
                    `
                    : `
                      bg-rose-500/10
                      text-rose-400
                    `
                }
              `}
            >

              {change}

            </span>

          </div>

        )}

      </div>

    </div>
  );
};

export default StatCard;
