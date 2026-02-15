// Mock workshops created by professors
export const WORKSHOPS = [
  {
    id: 'ws-1',
    title: 'Advanced Machine Learning',
    name: 'Advanced Machine Learning',
    type: 'Workshop',
    location: 'Room 201',
    startsAt: '2025-10-20T10:00:00',
    endsAt: '2025-10-20T12:00:00',
    imageUrl: '/src/assets/gym/yoga.svg',
    professorId: 'prof-123',
    description: 'Deep dive into advanced ML topics.'
  },
  {
    id: 'ws-2',
    title: 'Research Methods in CS',
    name: 'Research Methods in CS',
    type: 'Workshop',
    location: 'Room 104',
    startsAt: '2025-10-22T14:00:00',
    endsAt: '2025-10-22T16:00:00',
    imageUrl: '/src/assets/gym/pilates.svg',
    professorId: 'prof-123',
    description: 'How to design and publish research.'
  },
  {
    id: 'ws-4',
    title: 'Data Visualization Workshop',
    name: 'Data Visualization',
    type: 'Workshop',
    location: 'Lab A',
    startsAt: '2025-10-24T09:30:00',
    endsAt: '2025-10-24T11:30:00',
    imageUrl: '/src/assets/gym/aerobics.svg',
    professorId: 'prof-123',
    description: 'Hands-on with D3 and interactive charts.'
  },
  {
    id: 'ws-5',
    title: 'Natural Language Processing',
    name: 'NLP Workshop',
    type: 'Workshop',
    location: 'Room 210',
    startsAt: '2025-10-27T13:00:00',
    endsAt: '2025-10-27T15:00:00',
    imageUrl: '/src/assets/gym/zumba.svg',
    professorId: 'prof-123',
    description: 'NLP pipelines, transformers, and practical tips.'
  },
  {
    id: 'ws-6',
    title: 'Reproducible Research',
    name: 'Reproducible Research',
    type: 'Workshop',
    location: 'Online',
    startsAt: '2025-10-29T10:00:00',
    endsAt: '2025-10-29T12:00:00',
    imageUrl: '/src/assets/gym/cross-circuit.svg',
    professorId: 'prof-123',
    description: 'Containerization, CI, and reproducible pipelines.'
  },
  {
    id: 'ws-7',
    title: 'Teaching with Technology',
    name: 'Teaching with Tech',
    type: 'Workshop',
    location: 'Room 102',
    startsAt: '2025-11-03T14:00:00',
    endsAt: '2025-11-03T16:00:00',
    imageUrl: '/src/assets/gym/kick-boxing.svg',
    professorId: 'prof-123',
    description: 'Strategies for integrating tech in coursework.'
  },
  {
    id: 'ws-8',
    title: 'Efficient Algorithms',
    name: 'Efficient Algorithms',
    type: 'Workshop',
    location: 'Room 301',
    startsAt: '2025-11-05T09:00:00',
    endsAt: '2025-11-05T11:00:00',
    imageUrl: '/src/assets/gym/hero.jpg',
    professorId: 'prof-123',
    description: 'Algorithmic patterns and performance tuning.'
  },
  {
    id: 'ws-9',
    title: 'Grant Writing Basics',
    name: 'Grant Writing',
    type: 'Workshop',
    location: 'Room 220',
    startsAt: '2025-11-10T10:00:00',
    endsAt: '2025-11-10T12:00:00',
    imageUrl: '/src/assets/gym/hero.jpg',
    professorId: 'prof-123',
    description: 'How to prepare competitive grant proposals.'
  },
  {
    id: 'ws-3',
    title: 'Intro to Quantum Computing',
    name: 'Intro to Quantum Computing',
    type: 'Workshop',
    location: 'Room 305',
    startsAt: '2025-11-01T09:00:00',
    endsAt: '2025-11-01T11:00:00',
    imageUrl: '/src/assets/gym/hero.jpg',
    professorId: 'prof-456',
    description: "Basics of quantum algorithms."
  }
]

export function getWorkshopsByProfessor(professorId){
  return Promise.resolve(WORKSHOPS.filter(w => w.professorId === professorId))
}
