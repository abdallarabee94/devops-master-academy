/** The rules behind every percentage in the app. Change them here only. */
export const partWeights = {
  /** When videos are optional (the default). */
  normal: { read: 0.3, video: 0, lab: 0.3, quiz: 0.4 },
  /** When the learner turns on "video is required" in settings. */
  withVideo: { read: 0.25, video: 0.15, lab: 0.25, quiz: 0.35 },
} as const;
export const defaults = { passMark: 80, dailyMinutes: 60, videoRequired: false };
export const quizSize = { lesson: 6, stage: 20, full: 40 };
/** The exam over everything opens after this many finished lessons. */
export const fullExamFrom = 10;
/** Readiness: what was really learnt, built and passed. */
export const readinessWeights = { skills: 0.5, projects: 0.3, exams: 0.2 };
/** Placement: share of right answers in an area. */
export const placementLevels = { known: 1, partial: 0.6 };
/** A day counts for the streak after this much study, or after finishing any lesson part. */
export const streakSeconds = 300;
/** The largest file kept with a note or a project. Backups carry these files, so they stay small. */
export const maxFile = 3_000_000;
