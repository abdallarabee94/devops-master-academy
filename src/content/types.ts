export interface DiagramItem { t: string; s?: string }
export type Diagram =
  | { type: 'flow' | 'layers'; title?: string; items: DiagramItem[] }
  | { type: 'table'; title?: string; head: string[]; rows: string[][] }
  | { type: 'tree'; title?: string; text: string };

export interface Section { h: string; md: string; diagram?: Diagram }

export type QuestionKind = 'mcq' | 'code' | 'bug' | 'scenario' | 'tf' | 'fill' | 'command' | 'order';
interface QBase { id: string; q: string; code?: string; explain: string; level: 1 | 2 | 3; ref?: number }
/** options[0] is always the right one in the data; the quiz shuffles them. */
export interface ChoiceQ extends QBase { kind: 'mcq' | 'code' | 'bug' | 'scenario'; options: string[] }
export interface TfQ extends QBase { kind: 'tf'; answer: boolean }
export interface FillQ extends QBase { kind: 'fill' | 'command'; accept: string[] }
export interface OrderQ extends QBase { kind: 'order'; items: string[] }
export type Question = ChoiceQ | TfQ | FillQ | OrderQ;

export interface Term { t: string; ar: string }
export interface Command { c: string; d: string; ex?: string }
export interface LabStep { do: string; where?: string; cmd?: string; explain?: string; expect?: string }
export interface Lab {
  title: string; goal: string; tools: string[]; needs?: string[]; minutes: number;
  steps: LabStep[]; verify: string; troubleshooting: { p: string; s: string }[]; extra: string; cleanup?: string;
  /** What the same work costs on a real cloud account, and how to stop and delete it. */
  cost?: string;
}
export interface Video { id: string; title: string; channel: string; lang: 'ar' | 'en'; level: 1 | 2 | 3; about: string; duration?: string; start?: number }
export interface Source { t: string; url: string }

export interface Lesson {
  id: string; stage: string; course: string; n: number;
  title: string; en: string; level: 'beginner' | 'intermediate' | 'advanced'; minutes: number;
  topics: string[]; prereqs: string[]; objectives: string[];
  simple: string; why: string; where: string; example: string;
  sections: Section[]; commands: Command[]; lab: Lab;
  mistakes: { m: string; fix: string }[]; summary: string[]; terms: Term[];
  quiz: Question[]; exercise: { q: string; hint?: string; answer: string };
  sources: Source[]; videos: Video[];
  /** Added by the learner, or a lesson of the app that the learner changed. */ own?: boolean; edited?: boolean;
}
export interface Course { id: string; ar: string; en: string; topics: string[] }
export interface Stage {
  id: string; n: number; ar: string; en: string; tier: 'junior' | 'mid' | 'pro'; hours: number;
  requires: string[]; area?: string; paid?: boolean; desc: string; courses: Course[]; own?: boolean; edited?: boolean;
}
export interface PlacementArea { id: string; ar: string; en: string; stage: string; questions: ChoiceQ[] }
export interface Project {
  id: string; tier: 'beginner' | 'intermediate' | 'advanced'; title: string; en: string; stages: string[]; hours: number; paid?: boolean; repo: string;
  desc: string; goal: string; needs: string[]; tools: string[]; steps: { do: string; cmd?: string }[]; expect: string[]; rubric: string[]; mistakes: { m: string; fix: string }[]; own?: boolean; edited?: boolean;
}
export interface CareerLevel { id: 'junior' | 'mid' | 'senior'; ar: string; en: string; about: string; skills: { ar: string; en: string; stages: string[]; w: number }[]; projects: string[] }
/** One interview question: the model answer is written to be said aloud, and p holds the points it must cover. */
export interface InterviewQ { id: string; area: string; l: 1 | 2 | 3; r: string; q: string; a: string; p: string[] }
export interface InterviewArea { id: string; ar: string; en: string; items: InterviewQ[] }
