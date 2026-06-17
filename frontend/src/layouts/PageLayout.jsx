import React from "react";

const PageLayout = ({
  title,
  subtitle,
  actions,
  children,
  className = "",
}) => {

  return (

    <div
      className={`
        space-y-5
        ${className}
      `}
    >

      {/* HEADER */}

      {(title || subtitle || actions) && (

        <div
          className="
            flex
            flex-col
            xl:flex-row
            xl:items-center
            xl:justify-between
            gap-4
          "
        >

          {/* LEFT */}

          <div>

            {title && (

              <h1
                className="
                  text-2xl
                  md:text-3xl
                  font-semibold
                  tracking-tight
                  text-white
                "
              >

                {title}

              </h1>

            )}

            {subtitle && (

              <p
                className="
                  mt-2
                  text-sm
                  leading-6
                  text-zinc-400
                  max-w-3xl
                "
              >

                {subtitle}

              </p>

            )}

          </div>

          {/* RIGHT */}

          {actions && (

            <div
              className="
                flex
                flex-wrap
                gap-2
              "
            >

              {actions}

            </div>

          )}

        </div>

      )}

      {/* CONTENT */}

      <div className="space-y-5">

        {children}

      </div>

    </div>
  );
};

export default PageLayout;
