import { useState } from 'react';
import { useNavigate, useLocation, Link, Navigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  TicketIcon,
  EyeIcon,
  EyeSlashIcon,
  CalendarIcon,
  MapPinIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import toast from 'react-hot-toast';
import type { ApiError } from '@/types';

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginForm = z.infer<typeof loginSchema>;

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/events';

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  if (isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  const onSubmit = async (data: LoginForm) => {
    setIsLoading(true);
    try {
      await login(data.email, data.password);
      toast.success('Welcome back!');
      navigate(from, { replace: true });
    } catch (error: unknown) {
      const err = error as ApiError;
      toast.error(err.response?.data?.error?.message || 'Login failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
        {/* Left Editorial Showcase */}
        <div className="hidden lg:block space-y-8 pr-6">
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
              Your front-row pass to concerts, conferences &amp; live shows.
            </h1>
            <p className="text-stone-600 text-base leading-relaxed">
              Browse upcoming events by venue, date, and budget, lock in seats instantly, and keep every ticket organized in one wallet.
            </p>
          </div>

          {/* Real Ticket Stub Preview */}
          <div className="glass-surface rounded-3xl overflow-hidden max-w-md shadow-glass">
            <div className="bg-gradient-to-br from-[#1f1638] via-[#4a1d6e] to-[#be185d] p-5 text-white flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20">
                  Concert
                </span>
                <p className="text-lg font-bold mt-2 font-display">Rock Concert 2027</p>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-white/90 text-center leading-none">
                <span className="block text-[10px] font-bold uppercase text-primary-700">JUN</span>
                <span className="block text-lg font-extrabold text-stone-900">15</span>
              </div>
            </div>
            <div className="p-5 flex items-center justify-between text-xs text-stone-600 border-t border-dashed border-stone-300/70">
              <span className="flex items-center gap-1.5 font-medium">
                <MapPinIcon className="h-4 w-4 text-stone-400" />
                Madison Square Garden
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <CalendarIcon className="h-4 w-4 text-stone-400" />
                8:00 PM
              </span>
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
                Sign in to your account
              </h2>
              <p className="mt-2 text-sm text-stone-600">
                Or{' '}
                <Link
                  to="/register"
                  className="font-semibold text-primary-600 hover:text-primary-700 transition-colors"
                >
                  create a new account
                </Link>
              </p>
            </div>

            <form className="space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate>
              <Input
                label="Email address"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                data-cy="email-input"
                error={errors.email?.message}
                {...register('email')}
              />

              <div className="relative">
                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  data-cy="password-input"
                  error={errors.password?.message}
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

              <Button
                type="submit"
                isLoading={isLoading}
                className="w-full mt-2"
                size="lg"
                data-cy="login-button"
              >
                Sign in
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
