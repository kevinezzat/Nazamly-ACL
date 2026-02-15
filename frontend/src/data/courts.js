// Mock courts data
export const COURTS = [
  {
    id: 'court-basket-1',
    type: 'Basketball',
    name: 'Main Basketball Court',
    location: 'Sports Complex',
    imageUrl: '/src/assets/gym/cross-circuit.svg',
    availability: [
      { startsAt: '2025-10-18T08:00:00', endsAt: '2025-10-18T10:00:00' },
      { startsAt: '2025-10-19T14:00:00', endsAt: '2025-10-19T16:00:00' },
    ],
  },
  {
    id: 'court-tennis-1',
    type: 'Tennis',
    name: 'North Tennis Court',
    location: 'North Grounds',
    imageUrl: '/src/assets/gym/yoga.svg',
    availability: [
      { startsAt: '2025-10-18T06:00:00', endsAt: '2025-10-18T08:00:00' },
      { startsAt: '2025-10-20T16:00:00', endsAt: '2025-10-20T18:00:00' },
    ],
  },
  {
    id: 'court-football-1',
    type: 'Football',
    name: 'Practice Field',
    location: 'South Field',
    imageUrl: '/src/assets/gym/kick-boxing.svg',
    availability: [
      { startsAt: '2025-10-19T09:00:00', endsAt: '2025-10-19T11:00:00' },
      { startsAt: '2025-10-21T15:00:00', endsAt: '2025-10-21T17:00:00' },
    ],
  },
];

export function getAllCourts() {
  // this simulates an API; in future replace with fetch
  return Promise.resolve(COURTS);
}
