import stagesJson from './generated/stages.json';
import lessonsJson from './generated/lessons.json';
import placementJson from './generated/placement.json';
import projectsJson from './generated/projects.json';
import careerJson from './generated/career.json';
import interviewJson from './generated/interview.json';
import type { CareerLevel, InterviewArea, Lesson, PlacementArea, Project, Question, Stage } from './types';

export const stages = stagesJson as unknown as Stage[];
export const lessons = lessonsJson as unknown as Lesson[];
export const placement = placementJson as unknown as PlacementArea[];
export const projects = projectsJson as unknown as Project[];
export const career = careerJson as unknown as CareerLevel[];
export const interview = interviewJson as unknown as InterviewArea[];
export const interviewById = new Map(interview.flatMap((a) => a.items.map((q) => [q.id, { q, area: a }] as const)));
export const projectById = new Map(projects.map((p) => [p.id, p]));

export const stageById = new Map(stages.map((s) => [s.id, s]));
export const lessonById = new Map(lessons.map((l) => [l.id, l]));
export const lessonsOf = (stageId: string) => lessons.filter((l) => l.stage === stageId);
export const lessonsForTopic = (stageId: string, courseId: string, topic: string) =>
  lessons.filter((l) => l.stage === stageId && l.course === courseId && l.topics.includes(topic));
export const questionById = new Map<string, { q: Question; lesson: Lesson }>(
  lessons.flatMap((l) => l.quiz.map((q) => [q.id, { q, lesson: l }] as const)),
);
