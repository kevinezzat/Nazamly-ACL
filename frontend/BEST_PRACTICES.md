# 🎨 Frontend Development Best Practices Guide

## 📁 Project Structure

```
frontend/
├── src/
│   ├── components/          # Reusable components
│   │   ├── ui/             # Base UI components (Button, Input, Card)
│   │   ├── auth/           # Authentication components
│   │   ├── layout/         # Layout components (Header, Footer)
│   │   └── animations/     # Animation components
│   ├── pages/              # Page components (routes)
│   ├── hooks/              # Custom React hooks
│   ├── utils/              # Utility functions
│   ├── styles/             # Global styles
│   └── assets/             # Images, fonts, etc.
```

## 🎯 Best Practices Implemented

### 1. **Component Architecture**

#### ✅ Atomic Design Pattern
- **Atoms**: Button, Input, GlassCard (smallest units)
- **Molecules**: LoginForm, SocialLogin (groups of atoms)
- **Organisms**: Complete sections
- **Pages**: Full page layouts

#### ✅ Component Composition
```jsx
// ❌ Bad: Monolithic component
function LoginPage() {
  return (
    <div>
      {/* 500 lines of code */}
    </div>
  );
}

// ✅ Good: Composed components
function LoginPage() {
  return (
    <PageLayout>
      <GlassCard>
        <LoginForm />
      </GlassCard>
    </PageLayout>
  );
}
```

### 2. **State Management**

#### ✅ Custom Hooks for Logic Separation
```jsx
// Business logic in hooks
const { user, login, logout } = useAuth();

// Component stays clean
function LoginForm() {
  const handleSubmit = (data) => {
    login(data);
  };
}
```

#### ✅ Form State with React Hook Form
- Reduces re-renders
- Built-in validation
- Better performance

### 3. **Validation**

#### ✅ Schema-based Validation (Zod)
```jsx
// Define once, use everywhere
const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

// Auto type-safety
const { register } = useForm({
  resolver: zodResolver(loginSchema),
});
```

### 4. **Styling Best Practices**

#### ✅ Tailwind CSS Utilities
- Utility-first approach
- No CSS file bloat
- Responsive by default

#### ✅ Custom Utility Function (cn)
```jsx
// Conditional classes made easy
className={cn(
  'base-styles',
  isActive && 'active-styles',
  error && 'error-styles'
)}
```

#### ✅ Design System in Tailwind Config
```javascript
// Centralized theme
theme: {
  extend: {
    colors: {
      primary: { ... },
      secondary: { ... },
    },
  },
}
```

### 5. **Performance Optimization**

#### ✅ Code Splitting
```jsx
// Lazy load pages
const Dashboard = lazy(() => import('./pages/Dashboard'));
```

#### ✅ Memoization
```jsx
// Prevent unnecessary re-renders
const expensiveValue = useMemo(() => {
  return computeExpensiveValue(a, b);
}, [a, b]);
```

#### ✅ Debouncing & Throttling
```jsx
// For search inputs, scroll handlers
const debouncedSearch = debounce(handleSearch, 300);
```

### 6. **Accessibility (a11y)**

#### ✅ Semantic HTML
```jsx
// ❌ Bad
<div onClick={handleClick}>Click me</div>

// ✅ Good
<button onClick={handleClick}>Click me</button>
```

#### ✅ ARIA Labels
```jsx
<input
  aria-label="Email address"
  aria-invalid={!!error}
  aria-describedby={error ? "email-error" : undefined}
/>
```

### 7. **Error Handling**

#### ✅ Toast Notifications
```jsx
import { toast } from 'react-toastify';

try {
  await login(data);
  toast.success('Welcome back!');
} catch (error) {
  toast.error(error.message);
}
```

#### ✅ Error Boundaries
```jsx
<ErrorBoundary fallback={<ErrorPage />}>
  <App />
</ErrorBoundary>
```

### 8. **Security**

#### ✅ Environment Variables
```javascript
// Never commit API keys
const API_URL = import.meta.env.VITE_API_URL;
```

#### ✅ Input Sanitization
```jsx
// Validate all user input
const sanitized = DOMPurify.sanitize(userInput);
```

#### ✅ XSS Prevention
```jsx
// React escapes by default, but be careful with:
// - dangerouslySetInnerHTML
// - href="javascript:"
```

### 9. **Testing**

#### ✅ Component Testing
```jsx
import { render, screen } from '@testing-library/react';

test('renders login button', () => {
  render(<LoginForm />);
  expect(screen.getByText('Sign In')).toBeInTheDocument();
});
```

### 10. **Code Organization**

#### ✅ Feature-based Folders
```
features/
├── auth/
│   ├── components/
│   ├── hooks/
│   ├── utils/
│   └── index.js
```

#### ✅ Barrel Exports
```javascript
// components/index.js
export { default as Button } from './Button';
export { default as Input } from './Input';

// Usage
import { Button, Input } from '@/components';
```

## 🚀 Getting Started

### 1. Install Dependencies
```bash
cd frontend
npm install
```

### 2. Setup Environment
```bash
cp .env.example .env
# Edit .env with your API URL
```

### 3. Run Development Server
```bash
npm run dev
```

### 4. Build for Production
```bash
npm run build
```

## 📦 Key Libraries Used

| Library | Purpose | Why? |
|---------|---------|------|
| React | UI Framework | Industry standard, component-based |
| Vite | Build Tool | Fast HMR, modern build system |
| Tailwind CSS | Styling | Utility-first, highly customizable |
| React Hook Form | Forms | Performance, less re-renders |
| Zod | Validation | Type-safe schema validation |
| Framer Motion | Animations | Declarative animations |
| React Router | Routing | Standard routing solution |
| Axios | HTTP Client | Request/response interceptors |
| React Toastify | Notifications | User feedback |

## 🎨 Design Patterns

### 1. **Compound Components**
```jsx
<Select>
  <Select.Trigger />
  <Select.Options>
    <Select.Option value="1">One</Select.Option>
  </Select.Options>
</Select>
```

### 2. **Render Props**
```jsx
<DataFetcher
  url="/api/data"
  render={({ data, loading }) => (
    loading ? <Spinner /> : <DataList data={data} />
  )}
/>
```

### 3. **Higher-Order Components (HOC)**
```jsx
const withAuth = (Component) => {
  return (props) => {
    const { isAuthenticated } = useAuth();
    return isAuthenticated ? <Component {...props} /> : <Login />;
  };
};
```

### 4. **Custom Hooks Pattern**
```jsx
// Encapsulate logic
function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    return localStorage.getItem(key) || initialValue;
  });

  useEffect(() => {
    localStorage.setItem(key, value);
  }, [key, value]);

  return [value, setValue];
}
```

## 🔧 Development Tips

### 1. **Use ESLint & Prettier**
```bash
npm run lint
npm run format
```

### 2. **Git Commit Conventions**
```
feat: Add login page
fix: Resolve input validation bug
docs: Update README
style: Format code
refactor: Simplify auth logic
test: Add login form tests
```

### 3. **Performance Monitoring**
```jsx
import { Profiler } from 'react';

<Profiler id="LoginPage" onRender={logPerformance}>
  <LoginPage />
</Profiler>
```

## 📚 Further Reading

- [React Best Practices](https://react.dev/learn/thinking-in-react)
- [Tailwind CSS Best Practices](https://tailwindcss.com/docs/reusing-styles)
- [Component Patterns](https://www.patterns.dev/posts/react-patterns)
- [Performance Optimization](https://react.dev/learn/render-and-commit)

---

**Remember**: Write code that is:
- ✅ Readable
- ✅ Maintainable
- ✅ Testable
- ✅ Performant
- ✅ Accessible
