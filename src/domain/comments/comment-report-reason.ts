/** Why a reader reports a comment; the words the backend accepts. */
export const CommentReportReason = {
  Harassment: 'harassment',
  Offensive: 'offensive',
  Spam: 'spam',
  UnsafeAdvice: 'unsafe_advice',
} as const;

export type CommentReportReasonType = (typeof CommentReportReason)[keyof typeof CommentReportReason];
