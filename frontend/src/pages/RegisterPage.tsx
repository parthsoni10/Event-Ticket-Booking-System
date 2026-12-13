import { useState } from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  TicketIcon,
  EyeIcon,
  EyeSlashIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import toast from 'react-hot-toast';
import type { ApiError } from '@/types';

const registerSchema = z
  .object({
    name: z.string().min(1, 'Name is required').max(100),
    email: z.string().email('Invalid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterForm = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const navigate = useNavigate();
  const { register: registerUser, isAuthenticated } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  if (isAuthenticated) {
    return <Navigate to="/events" replace />;
  }

  const onSubmit = async (data: RegisterForm) => {
    setIsLoading(true);
    try {
      await registerUser(data.name, data.email, data.password);
      toast.success('Account created successfully!');
      navigate('/events', { replace: true });
    } catch (error: unknown) {
      const err = error as ApiError;
      toast.error(err.response?.data?.error?.message || 'Registration failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
        {/* Left Editorial Info */}
        <div className="hidden lg:block space-y-7 pr-6">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-xl bg-stone-900 flex items-center justify-center shadow-sm">
              <TicketIcon className="h-5 w-5 text-white" />
            </div>
            <span className="text-2xl font-extrabold tracking-tight text-stone-900 font-display">
              EventBook
            </span>
          </Link>

          <div className="space-y-3">
            <h1 className="text-4xl font-extrabold text-stone-900 leading-tight tracking-tight">
              Create your pass wallet in under a minute.
            </h1>
            <p className="text-stone-600 text-base leading-relaxed">
              Get instant access to live concerts, tech conferences, championships, and theatre shows with transparent pricing.
            </p>
          </div>

          <div className="glass-surface rounded-2xl p-6 space-y-3.5 max-w-md">
            <div className="flex items-center gap-3 text-sm text-stone-700 font-medium">
              <CheckCircleIcon className="h-5 w-5 text-emerald-600 flex-shrink-0" />
              Real-time seat counts &amp; instant confirmation
            </div>
            <div className="flex items-center gap-3 text-sm text-stone-700 font-medium">
              <CheckCircleIcon className="h-5 w-5 text-emerald-600 flex-shrink-0" />
              Filter by venue, date range, category &amp; budget
            </div>
            <div className="flex items-center gap-3 text-sm text-stone-700 font-medium">
              <CheckCircleIcon className="h-5 w-5 text-emerald-600 flex-shrink-0" />
              Self-service cancellations before event start
            </div>
          </div>
        </div>

        {/* Right Glass Form Card */}
        <div className="w-full max-w-md mx-auto">
          <div className="lg:hidden flex items-center justify-center gap-2.5 mb-8">
            <div className="h-9 w-9 rounded-xl bg-stone-900 flex items-center justify-center">
              <TicketIcon className="h-5 w-5 text-white" />
            </div>
            <Link to="/" className="text-2xl font-extrabold text-stone-900 font-display">
              EventBook
            </Link>
          </div>

          <div className="glass-surface rounded-3xl p-8 sm:p-10 shadow-glass">
            <div className="mb-7">
              <h2 className="text-3xl font-extrabold text-stone-900 tracking-tight">
                Create your account
              </h2>
              <p className="mt-2 text-sm text-stone-600">
                Already have an account?{' '}
                <Link
                  to="/login"
                  className="font-semibold text-primary-600 hover:text-primary-700 transition-colors"
                >
                  Sign in
                </Link>
              </p>
            </div>

            <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
              <Input
                label="Full Name"
                type="text"
                autoComplete="name"
                placeholder="Jane Doe"
                data-cy="name-input"
                error={errors.name?.message}
                {...register('name')}
              />
              <Input
                label="Email address"
                type="email"
                autoComplete="email"
                placeholder="jane@example.com"
                data-cy="email-input"
                error={errors.email?.message}
                {...register('email')}
              />
              <div className="relative">
                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Create a strong password"
                  data-cy="password-input"
                  error={errors.password?.message}
                  helperText="Must be at least 8 characters"
                  className="pr-11"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-9 text-stone-400 hover:text-stone-700 p-1"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeSlashIcon className="h-5 w-5" />
                  ) : (
                    <EyeIcon className="h-5 w-5" />
                  )}
                </button>
              </div>
              <Input
                label="Confirm Password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Repeat your password"
                data-cy="confirm-password-input"
                error={errors.confirmPassword?.message}
                {...register('confirmPassword')}
              />
              <Button
                type="submit"
                isLoading={isLoading}
                className="w-full mt-2"
                size="lg"
                data-cy="register-button"
              >
                Create account
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
