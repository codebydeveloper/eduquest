'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import clsx from 'clsx';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useController, useForm } from 'react-hook-form';
import { z } from 'zod';

import { ROLE_HOME_ROUTE, teacherRegisterSchema } from '@eduquest/shared';
import type { TeacherRegisterInput } from '@eduquest/shared';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/hooks/useAuth';
import { ApiError } from '@/lib/api-client';

/** Single pilot institute for MVP (architecture §4/§15) — same rationale as the student register page. */
const PILOT_INSTITUTE_ID = process.env.NEXT_PUBLIC_PILOT_INSTITUTE_ID ?? '';

const SUBJECT_OPTIONS = [
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'English',
  'Computer Science',
  'Social Science',
  'Economics',
  'Accountancy',
  'Business Studies',
  'Hindi',
  'General Knowledge',
] as const;

const teacherRegisterFormSchema = teacherRegisterSchema.omit({ instituteId: true }).extend({
  // See student register page for why this tolerates an untouched empty
  // string rather than reusing the base schema's strict optional() phone.
  phone: z
    .string()
    .optional()
    .refine((value) => !value || /^[6-9]\d{9}$/.test(value), {
      message: 'Must be a valid 10-digit Indian mobile number.',
    }),
});

type TeacherRegisterFormValues = z.infer<typeof teacherRegisterFormSchema>;

export default function TeacherRegisterPage(): JSX.Element {
  const router = useRouter();
  const { registerTeacher, isLoading } = useAuth();

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<TeacherRegisterFormValues>({
    resolver: zodResolver(teacherRegisterFormSchema),
    defaultValues: { name: '', email: '', phone: '', password: '', subjectSpecialization: [] },
  });

  const {
    field: subjectField,
    fieldState: { error: subjectError },
  } = useController({ name: 'subjectSpecialization', control });

  const onSubmit = handleSubmit(async (values) => {
    if (!PILOT_INSTITUTE_ID) {
      setError('root', {
        type: 'manual',
        message: 'Registration is temporarily unavailable. Please try again later.',
      });
      return;
    }

    const payload: TeacherRegisterInput = {
      name: values.name,
      email: values.email,
      password: values.password,
      phone: values.phone && values.phone.length > 0 ? values.phone : undefined,
      subjectSpecialization: values.subjectSpecialization,
      instituteId: PILOT_INSTITUTE_ID,
    };

    try {
      const user = await registerTeacher(payload);
      if (user.role === 'TEACHER') {
        router.push(ROLE_HOME_ROUTE.TEACHER);
      }
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : 'Something went wrong. Please try again.';
      setError('root', { type: 'manual', message });
    }
  });

  function toggleSubject(subject: string): void {
    const isSelected = subjectField.value.includes(subject);
    const next = isSelected
      ? subjectField.value.filter((value) => value !== subject)
      : [...subjectField.value, subject];
    subjectField.onChange(next);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="w-full max-w-lg"
      >
        <Card className="flex flex-col gap-6">
          <div className="flex flex-col gap-1 text-center">
            <h1 className="font-display text-3xl font-bold text-ink">Join as a teacher 📚</h1>
            <p className="text-ink-soft">Create tests, track your class, and save hours of grading.</p>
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

            <div className="flex flex-col gap-1.5">
              <span className="font-display text-sm font-semibold text-ink">
                Subjects you teach
                <span className="text-danger" aria-hidden="true">
                  {' '}
                  *
                </span>
              </span>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Subjects you teach">
                {SUBJECT_OPTIONS.map((subject) => {
                  const isSelected = subjectField.value.includes(subject);
                  return (
                    <button
                      key={subject}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => toggleSubject(subject)}
                      className={clsx(
                        'rounded-full border px-4 py-2 text-sm font-semibold transition-colors',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-paper',
                        isSelected
                          ? 'border-brand bg-brand text-white'
                          : 'border-ink/10 bg-white text-ink-soft hover:border-brand/40',
                      )}
                    >
                      {subject}
                    </button>
                  );
                })}
              </div>
              {subjectError?.message ? (
                <p className="text-sm text-danger" role="alert">
                  {subjectError.message}
                </p>
              ) : (
                <p className="text-sm text-ink-soft">Select at least one subject.</p>
              )}
            </div>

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
            <Link href="/auth/login/teacher" className="font-semibold text-brand hover:underline">
              Log in
            </Link>
          </p>
        </Card>
      </motion.div>
    </main>
  );
}
