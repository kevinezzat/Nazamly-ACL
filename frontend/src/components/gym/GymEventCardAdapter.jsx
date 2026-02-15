import React from "react";
import EventCard from "../../components/RegisteredEvents/EventCard";

const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "");
const t = (dt) => new Date(dt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

/**
 * s = { id, type, title?, startsAt, endsAt?, location?, coach?, imageUrl?, description? }
 */
export default function GymEventCardAdapter({ s }) {
  const start = t(s.startsAt);
  const end   = s.endsAt ? t(s.endsAt) : "—";

  // Title should be the class type
  const heading = cap(s.type || s.title || "Session");

  // Compose the “line under title”
  const meta =
    [cap(s.type), s.location && `• ${s.location}`, s.coach && `• Coach ${s.coach}`]
      .filter(Boolean)
      .join(" ");

  // Pass many aliases so your EventCard will pick up *something* it knows
  const props = {
    // images
    imageUrl: s.heroImage || s.imageUrl, img: s.heroImage || s.imageUrl, banner: s.heroImage || s.imageUrl,

    // main heading
    title: heading, name: heading, eventTitle: heading, heading,

    // sub/meta line
    subtitle: meta, subTitle: meta, category: cap(s.type), typeLabel: cap(s.type),
    location: s.location, venue: s.location,

    // description (keep text only; we put time on the left badge)
    description: s.description || "", details: s.description || "",

    // left badge: show times (bold-styled via CSS)
    month: start, day: end, date: s.startsAt, startsAt: s.startsAt, endsAt: s.endsAt,

    // theme
    hover: "blue", showDate: true,

    // some cards read from an "event" object
    event: {
      id: s.id, title: heading, name: heading,
      subtitle: meta, category: cap(s.type),
      imageUrl: s.imageUrl, location: s.location,
      date: s.startsAt, month: start, day: end,
      description: s.description || "",
    },
  };

  return <EventCard {...props} />;
}
