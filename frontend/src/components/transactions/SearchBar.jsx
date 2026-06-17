import React from "react";

import {
  Search,
} from "lucide-react";

const SearchBar = ({

  searchInput,

  handleSearchChange,

  handleSearchSubmit,
}) => {

  return (

    <div
      className="
        flex
        flex-col
        lg:flex-row
        gap-4
        items-stretch
      "
    >

      {/* SEARCH INPUT */}

      <div className="relative flex-1">

        <Search
          className="
            absolute
            left-4
            top-1/2
            -translate-y-1/2
            w-5
            h-5
            text-slate-500
          "
        />

        <input

          type="text"

          value={searchInput}

          onChange={handleSearchChange}

          onKeyDown={(e) => {

            if (e.key === "Enter") {

              handleSearchSubmit();
            }
          }}

          placeholder="Search transactions..."

          className="
            w-full
            rounded-xl
            border
            border-white/10
            bg-white/5
            px-12
            py-4
            text-white
            outline-none
            transition-all
            duration-300
            focus:border-cyan-500/30
            placeholder:text-slate-500
          "
        />

      </div>

      {/* BUTTON */}

      <button

        onClick={handleSearchSubmit}

        className="
          rounded-xl
          bg-cyan-500
          px-6
          py-4
          font-medium
          text-black
          transition-all
          duration-300
          hover:bg-cyan-400
        "
      >

        Search

      </button>

    </div>
  );
};

export default SearchBar;
