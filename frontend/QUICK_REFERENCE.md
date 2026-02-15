# 🎯 Quick Reference Guide

## Common Patterns for Future Pages

### 1. Creating a New Page

```jsx
// src/pages/Dashboard/Dashboard.jsx
import { motion } from 'framer-motion';
import GlassCard from '../../components/ui/GlassCard';
import FloatingShapes from '../../components/animations/FloatingShapes';

const Dashboard = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <FloatingShapes />
      
      <div className="relative z-10 container mx-auto p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <GlassCard className="p-6">
            <h1 className="text-3xl font-bold text-white">Dashboard</h1>
            {/* Your content */}
          </GlassCard>
        </motion.div>
      </div>
    </div>
  );
};

export default Dashboard;
```

### 2. Creating a Form

```jsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';

const schema = z.object({
  name: z.string().min(3),
  email: z.string().email(),
});

const MyForm = () => {
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
  });

  const onSubmit = (data) => {
    console.log(data);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <Input
        {...register('name')}
        placeholder="Name"
        error={errors.name?.message}
      />
      
      <Input
        {...register('email')}
        type="email"
        placeholder="Email"
        error={errors.email?.message}
      />
      
      <Button type="submit" variant="primary" fullWidth>
        Submit
      </Button>
    </form>
  );
};
```

### 3. API Integration

```jsx
// src/services/api.js
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// Request interceptor (add token)
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor (handle errors)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;

// Usage in component
import api from '../services/api';

const fetchUsers = async () => {
  try {
    const response = await api.get('/users');
    return response.data;
  } catch (error) {
    console.error('Error:', error);
  }
};
```

### 4. Protected Routes

```jsx
// src/components/auth/ProtectedRoute.jsx
import { Navigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <div>Loading...</div>;
  }

  return isAuthenticated ? children : <Navigate to="/login" />;
};

// Usage in App.jsx
<Route
  path="/dashboard"
  element={
    <ProtectedRoute>
      <Dashboard />
    </ProtectedRoute>
  }
/>
```

### 5. Custom Hook Pattern

```jsx
// src/hooks/useFetch.js
import { useState, useEffect } from 'react';
import api from '../services/api';

const useFetch = (url) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const response = await api.get(url);
        setData(response.data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [url]);

  return { data, loading, error };
};

// Usage
const { data, loading, error } = useFetch('/users');
```

### 6. Modal Component

```jsx
// src/components/ui/Modal.jsx
import { motion, AnimatePresence } from 'framer-motion';
import GlassCard from './GlassCard';

const Modal = ({ isOpen, onClose, title, children }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
          />
          
          {/* Modal */}
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
            >
              <GlassCard className="p-6 max-w-md w-full">
                <h2 className="text-2xl font-bold text-white mb-4">{title}</h2>
                {children}
              </GlassCard>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
};

// Usage
const [isOpen, setIsOpen] = useState(false);

<Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title="Confirm">
  <p className="text-gray-300">Are you sure?</p>
  <Button onClick={() => setIsOpen(false)}>Confirm</Button>
</Modal>
```

### 7. Table Component

```jsx
// src/components/ui/Table.jsx
const Table = ({ columns, data }) => {
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead className="bg-white/5 border-b border-white/10">
          <tr>
            {columns.map((col) => (
              <th key={col.key} className="px-4 py-3 text-left text-white">
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => (
            <tr key={idx} className="border-b border-white/10 hover:bg-white/5">
              {columns.map((col) => (
                <td key={col.key} className="px-4 py-3 text-gray-300">
                  {col.render ? col.render(row[col.key], row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

// Usage
const columns = [
  { key: 'name', label: 'Name' },
  { key: 'email', label: 'Email' },
  { 
    key: 'actions', 
    label: 'Actions',
    render: (_, row) => <Button size="sm">Edit</Button>
  },
];

<Table columns={columns} data={users} />
```

### 8. Loading States

```jsx
// src/components/ui/Loader.jsx
const Loader = ({ size = 'md', text }) => {
  const sizes = {
    sm: 'h-8 w-8',
    md: 'h-12 w-12',
    lg: 'h-16 w-16',
  };

  return (
    <div className="flex flex-col items-center justify-center gap-4">
      <div className={`${sizes[size]} border-4 border-purple-500 border-t-transparent rounded-full animate-spin`} />
      {text && <p className="text-gray-400">{text}</p>}
    </div>
  );
};

// Full page loader
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
    <Loader size="lg" text="Loading..." />
  </div>
);
```

### 9. Error Handling

```jsx
// src/components/ui/ErrorMessage.jsx
const ErrorMessage = ({ error, retry }) => {
  return (
    <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
      <p className="text-red-400 mb-2">⚠️ {error}</p>
      {retry && (
        <Button variant="outline" size="sm" onClick={retry}>
          Try Again
        </Button>
      )}
    </div>
  );
};
```

### 10. Search/Filter Component

```jsx
import { useState, useEffect } from 'react';
import { FaSearch } from 'react-icons/fa';
import Input from '../ui/Input';

const SearchBar = ({ onSearch, placeholder = "Search..." }) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      onSearch(query);
    }, 300); // Debounce

    return () => clearTimeout(timer);
  }, [query, onSearch]);

  return (
    <Input
      value={query}
      onChange={(e) => setQuery(e.target.value)}
      placeholder={placeholder}
      icon={<FaSearch />}
    />
  );
};
```

## 🎨 Common Tailwind Patterns

### Gradient Text
```jsx
<h1 className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
  Gradient Text
</h1>
```

### Glassmorphism
```jsx
<div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl">
  Glass effect
</div>
```

### Hover Effects
```jsx
<button className="transition-all hover:scale-105 hover:shadow-lg hover:shadow-purple-500/50">
  Hover me
</button>
```

### Grid Layout
```jsx
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
  {items.map(item => <Card key={item.id} {...item} />)}
</div>
```

### Flex Center
```jsx
<div className="flex items-center justify-center min-h-screen">
  Centered content
</div>
```

## 🚀 Performance Tips

1. **Lazy Loading**
```jsx
const Dashboard = lazy(() => import('./pages/Dashboard'));

<Suspense fallback={<PageLoader />}>
  <Dashboard />
</Suspense>
```

2. **Memoization**
```jsx
const expensiveComponent = useMemo(() => <ExpensiveComponent />, [deps]);
```

3. **Debounced Search**
```jsx
import { useDebouncedValue } from './hooks/useDebounce';
const debouncedSearch = useDebouncedValue(searchTerm, 500);
```

## 📚 Cheat Sheet

| Task | Solution |
|------|----------|
| Form handling | React Hook Form + Zod |
| API calls | Axios with interceptors |
| State management | Custom hooks or Zustand |
| Animations | Framer Motion |
| Routing | React Router v6 |
| Styling | Tailwind CSS |
| Icons | React Icons |
| Notifications | React Toastify |
| Date handling | date-fns |
| Validation | Zod schemas |

---

**Save this file for quick reference when building new features!**
