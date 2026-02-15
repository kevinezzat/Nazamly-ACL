import React from "react";
import "./marquee.css";

export default function Marquee({ text }) {
  return (
    <div className="marquee">
      <div className="marquee__track">{text.repeat(10)}</div>
    </div>
  );
}
