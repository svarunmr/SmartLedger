import React from "react";

import { useAuth } from "../../AuthContext";

import {
  CircularProgressbar,
  buildStyles,
} from "react-circular-progressbar";

import "react-circular-progressbar/dist/styles.css";

const normalizeText = (value) => {
  if (value === null || value === undefined) return "";
  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }
  if (Array.isArray(value)) {
    return value.map(normalizeText).filter(Boolean).join(", ");
  }
  if (typeof value === "object") {
    return Object.values(value).map(normalizeText).filter(Boolean).join(", ");
  }
  return String(value);
};

const DashboardHeader = ({
  analysis,
}) => {

  const { user } = useAuth();

  const hour = new Date().getHours();

  let greeting = "Good Evening";

  if (hour < 12) {
    greeting = "Good Morning";
  } else if (hour < 18) {
    greeting = "Good Afternoon";
  }

  const score =
    analysis?.financial_score?.score || 0;

  const status =
    normalizeText(analysis?.financial_score?.status) ||
    "Unknown";

  const isLoaded = !!analysis;

  return (

    <header
      className="
        grid
        grid-cols-1
        xl:grid-cols-3
        gap-6
      "
    >

      {/* LEFT SECTION */}

      <div className="xl:col-span-2">

        <h1
          className="
            text-5xl
            font-bold
            text-white
            tracking-tight
          "
        >

          {greeting},{" "}

          <span className="text-cyan-400">

            {user?.first_name ||
              user?.username ||
              "User"}

          </span>

        </h1>

        <p
          className="
            text-slate-400
            mt-4
            text-lg
            max-w-2xl
            leading-relaxed
          "
        >

          Your AI-powered financial command center.
          Track spending, analyze trends,
          and optimize your wealth intelligently.

        </p>

      </div>

      {/* SCORE CARD */}

      <div
        className="
          rounded-3xl
          border
          border-cyan-500/20
          bg-white/5
          backdrop-blur-xl
          p-6
          flex
          flex-col
          justify-center
        "
      >

        <div className="w-32 h-32 mx-auto">

          <CircularProgressbar
            // Provide a visual fallback if analysis is loading
            value={isLoaded ? score : 0}
            text={`${score}`}
            styles={buildStyles({
              // Dim the colors if the data is pending
              textColor: isLoaded ? "#22D3EE" : "rgba(255,255,255,0.5)",
              pathColor: isLoaded ? "#06B6D4" : "rgba(255,255,255,0.1)",
              trailColor: "rgba(255,255,255,0.08)",
              textSize: "20px",
            })}
          />

        </div>

        <div className="text-center mt-5">

          <h2
            className="
              text-xl
              font-semibold
              text-white
            "
          >
            AI Financial Score
          </h2>

          <p
            className="
              text-cyan-300
              mt-2
            "
          >
            {status}
          </p>

        </div>

      </div>

    </header>
  );
};

export default DashboardHeader;
