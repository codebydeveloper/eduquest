'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';

import { ROLE_HOME_ROUTE, loginSchema } from '@eduquest/shared';
import type { LoginInput } from '@eduquest/shared';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/hooks/useAuth';
import { ApiError } from '@/lib/api-client';

export default function TeacherLoginPage(): JSX.Element {
  const router = useRouter();
  const { login, isLoading } = useAuth();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const user = await login(values);

      if (user.role !== 'TEACHER') {
        setError('email', {
          type: 'manual',
          message: 'This login is for teachers. Students can log in from the student portal.',
        });
        return;
      }

      router.push(ROLE_HOME_ROUTE.TEACHER);
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : 'Something went wrong. Please try again.';
      setError('root', { type: 'manual', message });
    }
  });

  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="w-full max-w-md"
      >
        <Card className="flex flex-col gap-6">
          <div className="flex flex-col gap-1 text-center">
            <h1 className="font-display text-3xl font-bold text-ink">Welcome back, Teacher! 👋</h1>
            <p className="text-ink-soft">Log in to manage your tests and classes.</p>
          </div>

          <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              required
              errorMessage={errors.email?.message}
              {...register('email')}
            />
            <Input
              label="Password"
              type="password"
              autoComplete="current-password"
              required
              errorMessage={errors.password?.message}
              {...register('password')}
            />
            {errors.root?.message ? (
              <p className="text-sm text-danger" role="alert">
                {errors.root.message}
              </p>
            ) : null}
            <Button type="submit" isLoading={isLoading} className="mt-2 w-full">
              Log In
            </Button>
          </form>

          <p className="text-center text-sm text-ink-soft">
            New to EduQuest?{' '}
            <Link href="/auth/register/teacher" className="font-semibold text-brand hover:underline">
              Create a teacher account
            </Link>
          </p>
        </Card>
      </motion.div>
    </main>
  );
}
