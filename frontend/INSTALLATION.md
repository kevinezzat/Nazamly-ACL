# 🚀 Installation & Setup Instructions

## Prerequisites
- Node.js (v18+ recommended)
- npm or yarn

## 📦 Step 1: Install Dependencies

Navigate to the frontend folder and install all packages:

```bash
cd frontend
npm install
```

This will install:
- React 19.1.1
- Vite 7.1.7
- Tailwind CSS 3.4.1
- React Router Dom
- React Hook Form
- Zod (validation)
- Framer Motion (animations)
- Axios (HTTP client)
- React Toastify (notifications)
- React Icons
- And more...

## ⚙️ Step 2: Environment Setup

Create a `.env` file in the frontend folder:

```bash
cp .env.example .env
```

Edit `.env` with your backend API URL:

```env
VITE_API_URL=http://localhost:5000/api
```

## 🎨 Step 3: Verify Tailwind Setup

The `tailwind.config.js` is already configured with:
- Custom colors (purple, pink, cyan gradients)
- Custom animations (blob, float, glow)
- Glassmorphism utilities

The `index.css` should have:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

## 🚀 Step 4: Run Development Server

```bash
npm run dev
```

Visit `http://localhost:5173` (or the port Vite assigns)

## 🏗️ Project Structure Created

```
frontend/
├── src/
│   ├── components/
│   │   ├── ui/
│   │   │   ├── Button.jsx
│   │   │   ├── Input.jsx
│   │   │   └── GlassCard.jsx
│   │   ├── auth/
│   │   │   ├── LoginForm.jsx
│   │   │   └── SocialLogin.jsx
│   │   └── animations/
│   │       └── FloatingShapes.jsx
│   ├── pages/
│   │   └── Login/
│   │       └── Login.jsx
│   ├── hooks/
│   │   └── useAuth.js
│   ├── utils/
│   │   ├── cn.js
│   │   ├── validators.js
│   │   └── constants.js
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── tailwind.config.js
├── package.json
└── .env.example
```

## 🧪 Step 5: Test the Login Page

1. The login page should be accessible at `/login`
2. Features to test:
   - Email validation
   - Password validation
   - Remember me checkbox
   - Social login buttons (Google, Apple)
   - Animated background shapes
   - Glassmorphism effect
   - Responsive design

## 🔧 Customization

### Change Colors
Edit `tailwind.config.js`:
```javascript
theme: {
  extend: {
    colors: {
      primary: '#YOUR_COLOR',
      secondary: '#YOUR_COLOR',
    },
  },
}
```

### Add Background Image
Place your cyberpunk cityscape image in `public/images/` and update `Login.jsx`:
```jsx
backgroundImage: 'url(/images/your-image.jpg)',
```

### Modify Animations
Edit animation durations in `FloatingShapes.jsx` or add new keyframes in `tailwind.config.js`

## 🐛 Troubleshooting

### Tailwind classes not working
```bash
# Make sure Tailwind is processing files
npm run dev

# Check tailwind.config.js content paths
content: ["./src/**/*.{js,jsx}"]
```

### Framer Motion errors
```bash
npm install framer-motion@latest
```

### React Router errors
```bash
# Make sure BrowserRouter is set up in main.jsx
npm install react-router-dom
```

## 📱 Responsive Breakpoints

The design is responsive with Tailwind's default breakpoints:
- `sm`: 640px
- `md`: 768px
- `lg`: 1024px
- `xl`: 1280px
- `2xl`: 1536px

## 🚀 Production Build

```bash
npm run build
```

This creates an optimized build in the `dist/` folder.

### Preview Production Build
```bash
npm run preview
```

## 📊 Performance Tips

1. **Code Splitting**: Lazy load pages
2. **Image Optimization**: Use WebP format
3. **Bundle Analysis**: 
   ```bash
   npm run build -- --analyze
   ```

## 🔐 Security Checklist

- ✅ Environment variables for sensitive data
- ✅ Input validation on client and server
- ✅ HTTPS in production
- ✅ XSS protection (React does this by default)
- ✅ CORS configuration
- ✅ Rate limiting on API

## 📚 Next Steps

1. Connect to your backend API
2. Implement Google OAuth flow
3. Add more pages (Dashboard, Profile, etc.)
4. Add loading states
5. Implement protected routes
6. Add unit tests
7. Set up CI/CD pipeline

## 🆘 Need Help?

- Check `BEST_PRACTICES.md` for detailed explanations
- Review component files for inline documentation
- Check browser console for errors
- Verify API endpoints are correct

---

**Happy Coding! 🎉**
