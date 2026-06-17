import React from "react";

import { CATEGORIES } from "../../utils/constants";

const inputClass = `
  rounded-xl
  border
  border-white/10
  bg-white/5
  px-4
  py-3
  text-white
  outline-none
  transition-all
  duration-300
  focus:border-cyan-500/30
`;

const FiltersSidebar = ({

  categoryFilter,

  handleCategoryFilterChange,

  dateFrom,

  dateTo,

  setDateFrom,

  setDateTo,

  amountMin,

  amountMax,

  setAmountMin,

  setAmountMax,

  sortBy,

  handleSortChange,

  clearFilters,

  setCurrentPage,
}) => {

  return (

    <div
      className="
        flex
        flex-wrap
        items-end
        gap-4
        rounded-xl
        border
        border-white/10
        bg-white/5
        p-5
      "
    >

      {/* CATEGORY */}

      <div className="min-w-[180px]">

        <label
          className="
            block
            text-sm
            text-slate-400
            mb-2
          "
        >
          Category
        </label>

        <select
          value={categoryFilter}
          onChange={handleCategoryFilterChange}
          className={`${inputClass} w-full`}
        >

          <option value="">
            All
          </option>

          {CATEGORIES.map((category) => (

            <option
              key={category.value}
              value={category.value}
            >

              {category.label}

            </option>
          ))}

        </select>

      </div>

      {/* DATE FROM */}

      <div>

        <label
          className="
            block
            text-sm
            text-slate-400
            mb-2
          "
        >
          From
        </label>

        <input
          type="date"
          value={dateFrom}
          onChange={(e) => {

            setDateFrom(
              e.target.value
            );

            setCurrentPage(1);
          }}
          className={inputClass}
        />

      </div>

      {/* DATE TO */}

      <div>

        <label
          className="
            block
            text-sm
            text-slate-400
            mb-2
          "
        >
          To
        </label>

        <input
          type="date"
          value={dateTo}
          onChange={(e) => {

            setDateTo(
              e.target.value
            );

            setCurrentPage(1);
          }}
          className={inputClass}
        />

      </div>

      {/* MIN */}

      <div>

        <label
          className="
            block
            text-sm
            text-slate-400
            mb-2
          "
        >
          Min
        </label>

        <input
          type="number"
          value={amountMin}
          onChange={(e) => {

            setAmountMin(
              e.target.value
            );

            setCurrentPage(1);
          }}
          placeholder="0"
          className={inputClass}
        />

      </div>

      {/* MAX */}

      <div>

        <label
          className="
            block
            text-sm
            text-slate-400
            mb-2
          "
        >
          Max
        </label>

        <input
          type="number"
          value={amountMax}
          onChange={(e) => {

            setAmountMax(
              e.target.value
            );

            setCurrentPage(1);
          }}
          placeholder="Max"
          className={inputClass}
        />

      </div>

      {/* SORT */}

      <div>

        <label
          className="
            block
            text-sm
            text-slate-400
            mb-2
          "
        >
          Sort
        </label>

        <select
          value={sortBy}
          onChange={(e) =>
            handleSortChange(
              e.target.value
            )
          }
          className={inputClass}
        >

          <option value="date">
            Date
          </option>

          <option value="amount">
            Amount
          </option>

        </select>

      </div>

      {/* RESET */}

      <button

        onClick={clearFilters}

        className="
          rounded-xl
          border
          border-white/10
          bg-black/20
          px-5
          py-3
          text-slate-300
          transition-all
          duration-300
          hover:bg-white/10
        "
      >

        Reset

      </button>

    </div>
  );
};

export default FiltersSidebar;
