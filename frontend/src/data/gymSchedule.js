// Front-end mock data for the gym schedule (edit freely)
const IMG = "/src/assets/gym/hero.jpg"; // hero image
const IMG_BY_TYPE = {
  yoga: "/src/assets/gym/yoga.svg",
  pilates: "/src/assets/gym/pilates.svg",
  aerobics: "/src/assets/gym/aerobics.svg",
  zumba: "/src/assets/gym/zumba.svg",
  "cross circuit": "/src/assets/gym/cross-circuit.svg",
  "kick-boxing": "/src/assets/gym/kick-boxing.svg",
};

export const SCHEDULE = [
  // === OCTOBER 2025 ===
  { id: "25-10-01-yoga-1", type: "yoga", title: "Yoga Morning Session",
    startsAt: "2025-10-01T08:00:00", endsAt: "2025-10-01T09:00:00",
  location: "Gym Hall B", coach: "Nora", imageUrl: IMG_BY_TYPE.yoga, description: "Stress-relief flow." },

  { id: "25-10-02-pilates-1", type: "pilates", title: "Pilates Core",
    startsAt: "2025-10-02T17:00:00", endsAt: "2025-10-02T18:00:00",
  location: "Studio 2", coach: "Layla", imageUrl: IMG_BY_TYPE.pilates },

  { id: "25-10-03-aerobics-1", type: "aerobics", title: "Cardio Aerobics",
    startsAt: "2025-10-03T18:30:00", endsAt: "2025-10-03T19:30:00",
  location: "Main Hall", coach: "Omar", imageUrl: IMG_BY_TYPE.aerobics },

  { id: "25-10-04-zumba-1", type: "zumba", title: "Zumba Party",
    startsAt: "2025-10-04T19:00:00", endsAt: "2025-10-04T20:00:00",
  location: "Main Hall", coach: "Sara", imageUrl: IMG_BY_TYPE.zumba },

  { id: "25-10-05-cross-1", type: "cross circuit", title: "Cross Circuit",
    startsAt: "2025-10-05T18:00:00", endsAt: "2025-10-05T19:00:00",
  location: "Gym A", coach: "Hussein", imageUrl: IMG_BY_TYPE["cross circuit"] },

  { id: "25-10-06-kick-1", type: "kick-boxing", title: "Kick-boxing Fundamentals",
    startsAt: "2025-10-06T20:00:00", endsAt: "2025-10-06T21:00:00",
  location: "Combat Room", coach: "Karim", imageUrl: IMG_BY_TYPE["kick-boxing"] },

  { id: "25-10-08-yoga-2", type: "yoga", title: "Sunset Yoga",
    startsAt: "2025-10-08T18:00:00", endsAt: "2025-10-08T19:00:00",
  location: "Roof", coach: "Nora", imageUrl: IMG_BY_TYPE.yoga },

  { id: "25-10-10-pilates-2", type: "pilates", title: "Reformer Basics",
    startsAt: "2025-10-10T16:00:00", endsAt: "2025-10-10T17:00:00",
  location: "Studio 1", coach: "Layla", imageUrl: IMG_BY_TYPE.pilates },

  { id: "25-10-12-aerobics-2", type: "aerobics", title: "High-Impact Aerobics",
    startsAt: "2025-10-12T17:30:00", endsAt: "2025-10-12T18:30:00",
  location: "Main Hall", coach: "Omar", imageUrl: IMG_BY_TYPE.aerobics },

  { id: "25-10-14-zumba-2", type: "zumba", title: "Zumba Burn",
    startsAt: "2025-10-14T19:00:00", endsAt: "2025-10-14T20:00:00",
  location: "Main Hall", coach: "Sara", imageUrl: IMG_BY_TYPE.zumba },

  { id: "25-10-16-cross-2", type: "cross circuit", title: "Cross Circuit Advanced",
    startsAt: "2025-10-16T18:00:00", endsAt: "2025-10-16T19:15:00",
  location: "Gym A", coach: "Hussein", imageUrl: IMG_BY_TYPE["cross circuit"] },

  { id: "25-10-18-kick-2", type: "kick-boxing", title: "Kick-boxing Drills",
    startsAt: "2025-10-18T20:00:00", endsAt: "2025-10-18T21:00:00",
  location: "Combat Room", coach: "Karim", imageUrl: IMG_BY_TYPE["kick-boxing"] },

  // === NOVEMBER 2025 (examples) ===
  { id: "25-11-01-yoga-1", type: "yoga", title: "Vinyasa Flow",
    startsAt: "2025-11-01T09:00:00", endsAt: "2025-11-01T10:00:00",
  location: "Gym Hall B", coach: "Nora", imageUrl: IMG_BY_TYPE.yoga },

  { id: "25-11-02-zumba-1", type: "zumba", title: "Zumba Weekend",
    startsAt: "2025-11-02T18:00:00", endsAt: "2025-11-02T19:00:00",
  location: "Main Hall", coach: "Sara", imageUrl: IMG_BY_TYPE.zumba },
];

// Helper: filter by month "YYYY-MM"
export function getScheduleForMonth(month /* 'YYYY-MM' */) {
  if (!month) return SCHEDULE;
  return SCHEDULE.filter((s) => String(s.startsAt).slice(0, 7) === month);
}
