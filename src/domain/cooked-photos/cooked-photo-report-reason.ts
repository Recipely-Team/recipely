/** Why a reader reports a cooked photo; the words the backend accepts. */
export const CookedPhotoReportReason = {
  WrongDish: 'wrong_dish',
  Offensive: 'offensive',
  Spam: 'spam',
  StolenPhoto: 'stolen_photo',
} as const;

export type CookedPhotoReportReasonType = (typeof CookedPhotoReportReason)[keyof typeof CookedPhotoReportReason];
