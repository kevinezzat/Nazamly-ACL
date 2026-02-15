# Landing Page Implementation

## 📁 Structure

```
frontend/src/
├── pages/Landing/
│   ├── Landing.jsx          # Main landing page component
│   └── Landing.css          # Landing-specific styles
└── components/landing/
    ├── HeroSection.jsx      # Hero banner with search
    ├── EventCard.jsx        # Reusable event card
    ├── SectionHeader.jsx    # Section title component
    ├── UpcomingEvents.jsx   # Upcoming events section
    ├── HotOffers.jsx        # Hot offers/promotions
    ├── TopSelling.jsx       # Top selling events
    ├── BrowseArts.jsx       # Arts category section
    ├── BrowseConcerts.jsx   # Concerts category section
    ├── Navbar.jsx           # Main navigation bar
    ├── Footer.jsx           # Site footer
    └── index.js             # Barrel exports
```

## 🎨 Design Features

### 1. **Hero Section**
- Full-width banner with background image
- Gradient overlay for readability
- Search bar with date picker
- Animated background elements
- Responsive design

### 2. **Event Cards**
- Glassmorphism design
- Hover animations (lift + scale)
- Date badge overlay
- Category tags
- Location and price display
- Smooth transitions

### 3. **Scrollable Sections**
- Horizontal scroll containers
- Navigation arrows (appear on hover)
- Scroll indicator dots
- Touch-friendly for mobile
- Hidden scrollbars for clean look

### 4. **Hot Offers**
- Large promotional cards
- Gradient backgrounds
- Brand logos
- Discount highlights
- Glass effect overlays

### 5. **Navigation**
- Fixed navbar with backdrop blur
- Active route indicators
- Responsive mobile menu
- Smooth animations
- Sign in/Sign up buttons

### 6. **Footer**
- Multi-column layout
- Social media links
- Site map navigation
- Copyright information
- Responsive grid

## 🚀 Usage

### Basic Implementation
```jsx
import Landing from './pages/Landing/Landing';

// In App.jsx
<Route path="/" element={<Landing />} />
```

### Using Individual Components
```jsx
import { EventCard, HeroSection } from './components/landing';

// Use in your custom page
<HeroSection />
<EventCard event={eventData} />
```

## 📝 Component Props

### EventCard
```jsx
<EventCard 
  event={{
    id: '1',
    image: '/path/to/image.jpg',
    title: 'Event Title',
    date: '2024-11-09',
    time: '08:00 - 09:00',
    location: 'Jakarta',
    price: 'Rp. 250.000',
    category: 'Concert' // optional
  }}
/>
```

### SectionHeader
```jsx
<SectionHeader 
  title="Section Title"
  viewAllLink="/events" // optional
/>
```

## 🎯 Key Features

### Performance
- ✅ Lazy loading images
- ✅ Optimized animations with Framer Motion
- ✅ Viewport-triggered animations (scroll-based)
- ✅ Debounced search
- ✅ Minimal re-renders

### Accessibility
- ✅ Semantic HTML
- ✅ ARIA labels
- ✅ Keyboard navigation
- ✅ Focus indicators
- ✅ Alt text for images

### Responsive Design
- ✅ Mobile-first approach
- ✅ Breakpoints: sm, md, lg, xl
- ✅ Touch-friendly interactions
- ✅ Adaptive layouts
- ✅ Responsive images

### User Experience
- ✅ Smooth scrolling
- ✅ Hover effects
- ✅ Loading states
- ✅ Error handling
- ✅ Intuitive navigation

## 🔧 Customization

### Change Colors
Edit `tailwind.config.js`:
```javascript
theme: {
  extend: {
    colors: {
      primary: '#YOUR_COLOR',
    }
  }
}
```

### Modify Animations
Edit animation durations in components:
```jsx
transition={{ duration: 0.5, delay: 0.1 }}
```

### Add New Sections
1. Create component in `components/landing/`
2. Export in `index.js`
3. Import and use in `Landing.jsx`

## 📱 Mobile Responsiveness

### Breakpoints Used
- **Mobile**: < 768px
- **Tablet**: 768px - 1024px
- **Desktop**: > 1024px

### Mobile Optimizations
- Hamburger menu
- Stack layout
- Touch scrolling
- Larger tap targets
- Optimized images

## 🎨 Color Palette

### Primary Colors
- Purple: `#a855f7` (purple-500)
- Pink: `#ec4899` (pink-500)
- Indigo: `#6366f1` (indigo-500)

### Background
- Dark: `#0f172a` (slate-900)
- Medium: `#1e293b` (slate-800)

### Text
- White: `#ffffff`
- Gray: `#d1d5db` (gray-300)
- Muted: `#9ca3af` (gray-400)

## 🔥 Animation Patterns

### Card Hover
```jsx
whileHover={{ y: -8, scale: 1.02 }}
transition={{ duration: 0.3 }}
```

### Section Fade In
```jsx
initial={{ opacity: 0, y: 20 }}
whileInView={{ opacity: 1, y: 0 }}
viewport={{ once: true }}
```

### Stagger Children
```jsx
transition={{ duration: 0.5, delay: index * 0.1 }}
```

## 📊 Mock Data Structure

### Event Object
```javascript
{
  id: string,
  image: string,
  title: string,
  date: string, // ISO format
  time: string,
  location: string,
  price: string,
  category?: string
}
```

### Offer Object
```javascript
{
  id: string,
  title: string,
  subtitle: string,
  discount: string,
  image?: string,
  bgColor: string, // Tailwind gradient class
  logo?: string,
  description?: string
}
```

## 🚧 TODO: Integration

### API Integration
Replace mock data with API calls:
```jsx
// In UpcomingEvents.jsx
const [events, setEvents] = useState([]);

useEffect(() => {
  const fetchEvents = async () => {
    const response = await api.get('/events/upcoming');
    setEvents(response.data);
  };
  fetchEvents();
}, []);
```

### State Management
Consider using Zustand or Context API for:
- User authentication state
- Cart/booking state
- Favorite events
- Search filters

### Images
Replace placeholder images with:
- CDN-hosted images
- Optimized formats (WebP)
- Lazy loading
- Responsive images (srcset)

## 🐛 Known Issues

1. **Motion Import Warning**: Some components import `motion` but don't use it directly - safe to ignore or remove if not needed.

2. **Image Paths**: Update image paths to match your actual asset structure.

3. **Date Formatting**: Consider using `date-fns` for consistent date formatting.

## 🎓 Best Practices Applied

1. ✅ **Component Composition**: Small, reusable components
2. ✅ **Separation of Concerns**: Logic, UI, and styles separated
3. ✅ **DRY Principle**: Reusable EventCard for all sections
4. ✅ **Accessibility**: ARIA labels, semantic HTML
5. ✅ **Performance**: Lazy loading, optimized animations
6. ✅ **Responsive**: Mobile-first approach
7. ✅ **Documentation**: Inline comments and JSDoc
8. ✅ **Consistent Styling**: Tailwind utility classes

## 📚 Dependencies Used

- `react-router-dom` - Routing
- `framer-motion` - Animations
- `react-icons` - Icon library
- `tailwindcss` - Styling

## 🎉 Getting Started

1. **Install dependencies**:
   ```bash
   cd frontend
   npm install
   ```

2. **Start dev server**:
   ```bash
   npm run dev
   ```

3. **Visit**:
   ```
   http://localhost:5173
   ```

## 💡 Tips

- Use browser DevTools to debug animations
- Test on real devices for touch interactions
- Check performance with Lighthouse
- Validate accessibility with axe DevTools

---

**Created with ❤️ following React best practices**
