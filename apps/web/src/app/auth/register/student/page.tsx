'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { ROLE_HOME_ROUTE, studentRegisterSchema } from '@eduquest/shared';
import type { StudentRegisterInput } from '@eduquest/shared';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/hooks/useAuth';
import { ApiError } from '@/lib/api-client';

/**
 * MVP is a single pilot institute (architecture §4/§15) — students never
 * choose or type an institute UUID. The full `studentRegisterSchema`
 * (imported from `@eduquest/shared`, shared with the backend) still
 * requires `instituteId`, so the *form-only* schema below omits it and the
 * pilot ID is merged in right before the real API call.
 */
const PILOT_INSTITUTE_ID = process.env.NEXT_PUBLIC_PILOT_INSTITUTE_ID ?? '';

const studentRegisterFormSchema = studentRegisterSchema.omit({ instituteId: true, batchId: true }).extend({
  // The base schema's phone validator rejects an empty string (only
  // `undefined` is treated as "not provided"), but an untouched optional
  // form field starts as `''`. This override tolerates the empty state at
  // validation time; the actual submit handler still normalizes `''` to
  // `undefined` before it reaches the API.
  phone: z
    .string()
    .optional()
    .refine((value) => !value || /^[6-9]\d{9}$/.test(value), {
      message: 'Must be a valid 10-digit Indian mobile number.',
    }),
});

type StudentRegisterFormValues = z.infer<typeof studentRegisterFormSchema>;

export default function StudentRegisterPage(): JSX.Element {
  const router = useRouter();
  const { registerStudent, isLoading } = useAuth();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<StudentRegisterFormValues>({
    resolver: zodResolver(studentRegisterFormSchema),
    defaultValues: { name: '', email: '', phone: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    if (!PILOT_INSTITUTE_ID) {
      setError('root', {
        type: 'manual',
        message: 'Registration is temporarily unavailable. Please try again later.',
      });
      return;
    }

    const payload: StudentRegisterInput = {
      name: values.name,
      email: values.email,
      password: values.password,
      phone: values.phone && values.phone.length > 0 ? values.phone : undefined,
      instituteId: PILOT_INSTITUTE_ID,
    };

    try {
      const user = await registerStudent(payload);
      if (user.role === 'STUDENT') {
        router.push(ROLE_HOME_ROUTE.STUDENT);
      }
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
            <h1 className="font-display text-3xl font-bold text-ink">Start your quest! 🚀</h1>
            <p className="text-ink-soft">Create your student account and earn your first XP today.</p>
          </div>

          <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
            <Input
              label="Full name"
              type="text"
              autoComplete="name"
              required
              errorMessage={errors.name?.message}
              {...register('name')}
            />
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              required
              errorMessage={errors.email?.message}
              {...register('email')}
            />
            <Input
              label="Phone number"
              type="tel"
              autoComplete="tel"
              helperText="Optional — 10-digit mobile number."
              errorMessage={errors.phone?.message}
              {...register('phone')}
            />
            <Input
              label="Password"
              type="password"
              autoComplete="new-password"
              required
              helperText="At least 8 characters, with an uppercase letter, a lowercase letter, and a number."
              errorMessage={errors.password?.message}
              {...register('password')}
            />
            {errors.root?.message ? (
              <p className="text-sm text-danger" role="alert">
                {errors.root.message}
              </p>
            ) : null}
            <Button type="submit" isLoading={isLoading} className="mt-2 w-full">
              Create Account
            </Button>
          </form>

          <p className="text-center text-sm text-ink-soft">
            Already have an account?{' '}
            <Link href="/auth/login/student" className="font-semibold text-brand hover:underline">
              Log in
            </Link>
          </p>
        </Card>
      </motion.div>
    </main>
  );
}
