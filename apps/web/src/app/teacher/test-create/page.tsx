'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { FormProvider, useFieldArray, useForm, useFormContext } from 'react-hook-form';
import { z } from 'zod';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Sidebar } from '@/components/layout/Sidebar';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { ApiError, createTestRequest, getTeacherDashboardRequest } from '@/lib/api-client';

const optionFormSchema = z.object({
  text: z.string().trim().min(1, 'Option text is required.').max(500, 'Option text is too long.'),
  isCorrect: z.boolean(),
});

const questionFormSchema = z.object({
  text: z.string().trim().min(1, 'Question text is required.').max(2000, 'Question text is too long.'),
  marks: z.coerce.number().int().min(1, 'Marks must be at least 1.').max(100, 'Marks cannot exceed 100.'),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']),
  options: z
    .array(optionFormSchema)
    .min(2, 'Add at least 2 options.')
    .max(6, 'You can add at most 6 options.')
    .refine((options) => options.filter((option) => option.isCorrect).length === 1, {
      message: 'Mark exactly one option as correct.',
    }),
});

const createTestFormSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(150, 'Title is too long.'),
  subject: z.string().trim().min(1, 'Select a subject.'),
  batchId: z.string().uuid().optional().or(z.literal('')),
  durationMinutes: z.coerce
    .number()
    .int()
    .min(1, 'Duration must be at least 1 minute.')
    .max(300, 'Duration cannot exceed 300 minutes.'),
  xpReward: z.coerce.number().int().min(0, 'XP reward cannot be negative.').max(1000, 'XP reward is too high.'),
  questions: z.array(questionFormSchema).min(1, 'Add at least one question.').max(100, 'Too many questions.'),
});

type CreateTestFormValues = z.infer<typeof createTestFormSchema>;

function createEmptyQuestion(): CreateTestFormValues['questions'][number] {
  return {
    text: '',
    marks: 1,
    difficulty: 'MEDIUM',
    options: [
      { text: '', isCorrect: true },
      { text: '', isCorrect: false },
    ],
  };
}

interface QuestionEditorProps {
  questionIndex: number;
  onRemoveQuestion: () => void;
  canRemoveQuestion: boolean;
}

function QuestionEditor({ questionIndex, onRemoveQuestion, canRemoveQuestion }: QuestionEditorProps): JSX.Element {
  const {
    control,
    register,
    setValue,
    watch,
    formState: { errors },
  } = useFormContext<CreateTestFormValues>();

  const {
    fields: optionFields,
    append: appendOption,
    remove: removeOption,
  } = useFieldArray({ control, name: `questions.${questionIndex}.options` });

  const options = watch(`questions.${questionIndex}.options`);
  const questionErrors = errors.questions?.[questionIndex];

  function markCorrect(optionIndex: number): void {
    options.forEach((_, index) => {
      setValue(`questions.${questionIndex}.options.${index}.isCorrect`, index === optionIndex, {
        shouldDirty: true,
        shouldValidate: true,
      });
    });
  }

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-base font-bold text-ink">Question {questionIndex + 1}</h3>
        {canRemoveQuestion && (
          <button
            type="button"
            onClick={onRemoveQuestion}
            className="flex items-center gap-1 text-sm font-semibold text-danger hover:underline"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Remove
          </button>
        )}
      </div>

      <Input
        label="Question text"
        required
        errorMessage={questionErrors?.text?.message}
        {...register(`questions.${questionIndex}.text` as const)}
      />

      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Marks"
          type="number"
          min={1}
          max={100}
          required
          errorMessage={questionErrors?.marks?.message}
          {...register(`questions.${questionIndex}.marks` as const, { valueAsNumber: true })}
        />
        <Select
          label="Difficulty"
          required
          options={[
            { value: 'EASY', label: 'Easy' },
            { value: 'MEDIUM', label: 'Medium' },
            { value: 'HARD', label: 'Hard' },
          ]}
          {...register(`questions.${questionIndex}.difficulty` as const)}
        />
      </div>

      <div className="flex flex-col gap-2">
        <span className="font-display text-sm font-semibold text-ink">
          Options <span className="font-normal text-ink-soft">(tap to mark the correct one)</span>
        </span>
        {optionFields.map((optionField, optionIndex) => (
          <div key={optionField.id} className="flex items-end gap-3">
            <button
              type="button"
              onClick={() => markCorrect(optionIndex)}
              aria-pressed={options?.[optionIndex]?.isCorrect ?? false}
              aria-label={`Mark option ${optionIndex + 1} as the correct answer`}
              className={
                options?.[optionIndex]?.isCorrect
                  ? 'mb-3 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-brand bg-brand'
                  : 'mb-3 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-ink/20'
              }
            >
              {options?.[optionIndex]?.isCorrect && <span className="h-2.5 w-2.5 rounded-full bg-white" />}
            </button>
            <div className="flex-1">
              <Input
                label={`Option ${optionIndex + 1}`}
                required
                errorMessage={questionErrors?.options?.[optionIndex]?.text?.message}
                {...register(`questions.${questionIndex}.options.${optionIndex}.text` as const)}
              />
            </div>
            {optionFields.length > 2 && (
              <button
                type="button"
                onClick={() => removeOption(optionIndex)}
                aria-label={`Remove option ${optionIndex + 1}`}
                className="mb-3 text-ink-soft hover:text-danger"
              >
                <Trash2 className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
          </div>
        ))}
        {questionErrors?.options?.message ? (
          <p className="text-sm text-danger" role="alert">
            {questionErrors.options.message}
          </p>
        ) : null}
        {optionFields.length < 6 && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            leadingIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
            onClick={() => appendOption({ text: '', isCorrect: false })}
          >
            Add option
          </Button>
        )}
      </div>
    </Card>
  );
}

export default function CreateTestPage(): JSX.Element {
  const router = useRouter();
  const { data: user, isLoading: isUserLoading, isError, error } = useCurrentUser();
  const isTeacher = Boolean(user && user.role === 'TEACHER');

  const { data: dashboardSummary } = useQuery({
    queryKey: ['teacherDashboardSummary'],
    queryFn: getTeacherDashboardRequest,
    enabled: isTeacher,
  });

  useEffect(() => {
    if (isError && error instanceof ApiError && (error.code === 'UNAUTHORIZED' || error.code === 'TOKEN_INVALID')) {
      router.replace('/auth/login/teacher');
    }
  }, [isError, error, router]);

  const formMethods = useForm<CreateTestFormValues>({
    resolver: zodResolver(createTestFormSchema),
    defaultValues: {
      title: '',
      subject: '',
      batchId: '',
      durationMinutes: 30,
      xpReward: 50,
      questions: [createEmptyQuestion()],
    },
  });

  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = formMethods;

  const {
    fields: questionFields,
    append: appendQuestion,
    remove: removeQuestion,
  } = useFieldArray({ control, name: 'questions' });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await createTestRequest({
        title: values.title,
        subject: values.subject,
        batchId: values.batchId && values.batchId.length > 0 ? values.batchId : undefined,
        durationMinutes: values.durationMinutes,
        xpReward: values.xpReward,
        questions: values.questions,
      });
      router.push('/teacher/dashboard');
    } catch (caughtError) {
      const message =
        caughtError instanceof ApiError ? caughtError.message : 'Something went wrong. Please try again.';
      setError('root', { type: 'manual', message });
    }
  });

  if (isUserLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-paper">
        <p className="font-display text-lg font-semibold text-ink-soft">Loading…</p>
      </main>
    );
  }

  if (!user || user.role !== 'TEACHER') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-paper px-4">
        <Card className="max-w-sm text-center">
          <p className="text-ink-soft">This page is for teachers. Please log in as a teacher.</p>
        </Card>
      </main>
    );
  }

 // ❌ YEH HATAO (purana code)
// const subjectOptions = user.teacherProfile?.subjectSpecialization?.map((subject) => ({
//   value: subject,
//   label: subject,
// })) ?? [];

// ✅ YEH DAALO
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
];

const subjectOptions = SUBJECT_OPTIONS.map((subject) => ({
  value: subject,
  label: subject,
}));

  const batchOptions = (dashboardSummary?.batches ?? []).map((batch) => ({
    value: batch.id,
    label: `${batch.name} · ${batch.studentCount} student${batch.studentCount === 1 ? '' : 's'}`,
  }));

  return (
    <div className="min-h-screen bg-paper">
      <Sidebar />
      <main className="flex flex-col gap-6 px-4 py-8 md:ml-64 md:px-8">
        <header>
          <h1 className="font-display text-2xl font-bold text-ink">Create a Test 📝</h1>
          <p className="text-ink-soft">Build an MCQ test for your students.</p>
        </header>

        <FormProvider {...formMethods}>
          <form onSubmit={onSubmit} className="mx-auto flex w-full max-w-3xl flex-col gap-6" noValidate>
            <Card className="flex flex-col gap-4">
              <Input label="Test title" required errorMessage={errors.title?.message} {...register('title')} />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Select
  label="Subject"
  options={subjectOptions}
  placeholder="Select a subject"
  required
  errorMessage={errors.subject?.message}
  {...register('subject')}
/>
                <Select
                  label="Batch (optional)"
                  placeholder="No batch — assign later"
                  options={batchOptions}
                  helperText={batchOptions.length === 0 ? "You don't have any batches yet." : undefined}
                  {...register('batchId')}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Duration (minutes)"
                  type="number"
                  min={1}
                  max={300}
                  required
                  errorMessage={errors.durationMinutes?.message}
                  {...register('durationMinutes', { valueAsNumber: true })}
                />
                <Input
                  label="XP reward"
                  type="number"
                  min={0}
                  max={1000}
                  required
                  helperText="XP a student earns for completing this test."
                  errorMessage={errors.xpReward?.message}
                  {...register('xpReward', { valueAsNumber: true })}
                />
              </div>
            </Card>

            {questionFields.map((field, index) => (
              <QuestionEditor
                key={field.id}
                questionIndex={index}
                onRemoveQuestion={() => removeQuestion(index)}
                canRemoveQuestion={questionFields.length > 1}
              />
            ))}

            {errors.questions?.message ? (
              <p className="text-sm text-danger" role="alert">
                {errors.questions.message}
              </p>
            ) : null}

            <Button
              type="button"
              variant="secondary"
              leadingIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
              onClick={() => appendQuestion(createEmptyQuestion())}
            >
              Add question
            </Button>

            {errors.root?.message ? (
              <p className="text-sm text-danger" role="alert">
                {errors.root.message}
              </p>
            ) : null}

            <Button type="submit" isLoading={isSubmitting} className="w-full">
              Save as Draft
            </Button>
          </form>
        </FormProvider>
      </main>
    </div>
  );
}
