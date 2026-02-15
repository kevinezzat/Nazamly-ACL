import React from "react";
import "./hero.css";

export default function Hero({ heading, sub, bg, primary, secondary }) {
  return (
    <header className="gym-hero">
      {bg && <img className="gym-hero__bg" src={bg} alt="" aria-hidden="true" />}
      <div className="gym-hero__overlay" />
      <div className="gym-hero__inner container">
        <h1 className="gym-hero__title">{heading}</h1>
        {sub && <p className="gym-hero__sub">{sub}</p>}
        <div className="gym-hero__cta">
          {primary && <a className="btn btn--primary" href={primary.href}>{primary.label}</a>}
          {secondary && <a className="btn btn--ghost" href={secondary.href}>{secondary.label}</a>}
        </div>
      </div>
    </header>
  );
}
