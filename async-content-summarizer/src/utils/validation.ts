import { z } from 'zod';

const urlSchema = z.string().url('Invalid URL format');

export const submitSchema = z.object({
  url: z.string().optional(),
  text: z.string().optional()
}).superRefine((data, ctx) => {
  const hasUrl = Boolean(data.url);
  const hasText = Boolean(data.text);

  if ((hasUrl && hasText) || (!hasUrl && !hasText)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Provide exactly one of url or text'
    });
    return;
  }

  if (data.url) {
    const parsed = urlSchema.safeParse(data.url);
    if (!parsed.success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: parsed.error.issues[0]?.message ?? 'Invalid URL'
      });
    }
  }

  if (data.text && data.text.trim().length < 30) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Text must be at least 30 characters long'
    });
  }
});

export type SubmitRequest = z.infer<typeof submitSchema>;
