import { z } from "zod";
import { MAX_MEMO_LENGTH } from "@/lib/report-constants";

export const reportRequestSchema = z.object({
  memo: z
    .string({ error: "수업 메모를 입력해 주세요." })
    .trim()
    .min(1, "수업 메모를 입력해 주세요.")
    .max(MAX_MEMO_LENGTH, `수업 메모는 ${MAX_MEMO_LENGTH.toLocaleString()}자까지 입력할 수 있습니다.`),
}).strict();

export type ReportRequest = z.infer<typeof reportRequestSchema>;
