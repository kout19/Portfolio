import React from "react";

const SectionLabel = ({ index, label, tone = "light" }) => {
  const color = tone === "dark" ? "text-white/55" : "text-[#8D8794]";

  return (
    <p className={`text-[11px] font-medium uppercase tracking-[0.22em] ${color}`}>
      {index}
      <span className="mx-2 opacity-70">/</span>
      {label}
    </p>
  );
};

export default SectionLabel;
