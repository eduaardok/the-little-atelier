import type { Data, TableName } from './types'
import { STUDY } from './app'

const ATELIER: TableName[] = ['subjects', 'class_slots', 'projects', 'tasks', 'events', 'files', 'grade_items', 'habits', 'habit_logs', 'activities', 'routines', 'routine_logs', 'goals', 'savings', 'transactions', 'budgets', 'note_folders', 'notes', 'boards', 'pins']
const STUDY_TABLES: TableName[] = ['events', 'habits', 'habit_logs', 'activities', 'routines', 'routine_logs', 'goals', 'savings', 'transactions', 'budgets', 'details', 'plans', 'links']
/** Lo que lee cada app. The Little Atelier no necesita las tablas de The Study, ni al revés. */
export const TABLES = STUDY ? STUDY_TABLES : ATELIER
export const emptyData = () => Object.fromEntries(Object.keys(DEFAULTS).map((t) => [t, []])) as unknown as Data

/** Valores iniciales: los mismos que pone la base de datos, para pintar al instante. */
export const DEFAULTS: { [K in TableName]: object } = {
  subjects: { code: '', teacher: '', room: '', color: 'vino', cover: 'lisa', credits: null, target_grade: null, description: '', archived: false, grading: {} },
  class_slots: { room: '' },
  projects: { mode: 'individual', members: '', status: 'idea', progress: 0, due_date: null, presentation_date: null, description: '' },
  tasks: { notes: '', kind: 'tarea', area: 'personal', priority: 'media', due_date: null, due_time: null, remind_minutes: null, subject_id: null, project_id: null, done: false, done_at: null },
  events: { kind: 'evento', area: 'personal', start_time: null, end_time: null, location: '', notes: '', repeat: 'no', repeat_until: null, remind_minutes: null, subject_id: null, birth_year: null },
  files: { project_id: null, kind: 'documento', path: null, thumb_path: null, url: null, mime: '', size: 0, width: null, height: null },
  grade_items: { kind: 'trabajo', weight: 0, score: null, max_score: 10, date: null, slot: null, group_id: null },
  habits: { icon: 'flor', days: [0, 1, 2, 3, 4, 5, 6], archived: false },
  habit_logs: {},
  activities: { title: '', subject_id: null },
  routines: { moment: 'manana', steps: [] },
  routine_logs: { done_steps: [] },
  goals: { period: 'semanal', target: 1, progress: 0, unit: '' },
  savings: { deadline: null },
  transactions: { category: 'Otros', note: '', savings_id: null },
  budgets: {},
  note_folders: { color: 'vino', parent_id: null, subject_id: null },
  notes: { title: '', body: '', kind: 'nota', items: [], subject_id: null, pinned: false, remind_at: null, look: {}, doc: null, folder_id: null },
  details: { kind: 'gusto', note: '', done: false },
  plans: { note: '', date: null, done: false },
  links: { topic: '', note: '', pinned: false },
  boards: { description: '' },
  pins: { board_id: null, category: 'personal', title: '', description: '', source_url: '', thumb_path: null, width: null, height: null },
}

/** Lo que se borra o se suelta en cascada, igual que en la base de datos. */
export const CASCADE: Partial<Record<TableName, { table: TableName; key: string; mode: 'delete' | 'null' }[]>> = {
  subjects: [
    ...(['class_slots', 'projects', 'files', 'grade_items'] as const).map((table) => ({ table, key: 'subject_id', mode: 'delete' as const })),
    ...(['tasks', 'events', 'notes', 'activities', 'note_folders'] as const).map((table) => ({ table, key: 'subject_id', mode: 'null' as const })),
  ],
  projects: [{ table: 'tasks', key: 'project_id', mode: 'null' }, { table: 'files', key: 'project_id', mode: 'null' }],
  habits: [{ table: 'habit_logs', key: 'habit_id', mode: 'delete' }],
  routines: [{ table: 'routine_logs', key: 'routine_id', mode: 'delete' }],
  savings: [{ table: 'transactions', key: 'savings_id', mode: 'delete' }],
  note_folders: [{ table: 'note_folders', key: 'parent_id', mode: 'null' }, { table: 'notes', key: 'folder_id', mode: 'null' }],
  boards: [{ table: 'pins', key: 'board_id', mode: 'null' }],
}
