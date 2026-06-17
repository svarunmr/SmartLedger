import React from "react";

const DashboardCard = ({
  title,
  subtitle,
  action,
  children,
  className = "",
  contentClassName = "",
}) => {

  return (

    <div
      className={`
        rounded-xl
        border
        border-zinc-800
        bg-zinc-900/60
        backdrop-blur-xl
        shadow-lg
        overflow-hidden
        ${className}
      `}
    >

      {/* HEADER */}

      {(title || action) && (

        <div
          className="
            flex
            items-start
            justify-between
            gap-4
            border-b
            border-zinc-800
            px-5
            py-4
          "
        >

          <div>

            {title && (

              <h3
                className="
                  text-base
                  font-semibold
                  text-white
                "
              >

                {title}

              </h3>

            )}

            {subtitle && (

              <p
                className="
                  mt-1
                  text-xs
                  text-zinc-400
                "
              >

                {subtitle}

              </p>

            )}

          </div>

          {action && (
            <div>{action}</div>
          )}

        </div>

      )}

      {/* CONTENT */}

      <div
        className={`
          p-5
          ${contentClassName}
        `}
      >

        {children}

      </div>

    </div>
  );
};

export default DashboardCard;
