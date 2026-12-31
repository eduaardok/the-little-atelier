export type Area = 'universidad' | 'personal'
export type Priority = 'alta' | 'media' | 'baja'
interface Base { id: string; created_at: string }

export interface Profile {
  id: string; display_name: string; currency: string; grade_scale: number; pass_mark: number
  semester_name: string; semester_start: string | null; semester_end: string | null
  prefs?: Prefs
}
export type Cover = 'lisa' | 'lazo' | 'flores' | 'encaje'
/** Gustos de la dueña. Todo es opcional: lo que falta usa el diseño original. */
export interface Prefs {
  theme?: string; glass?: string; quote?: string; hide?: string[]
  focus?: { work: number; rest: number; custom?: boolean; mute?: boolean }
  /** Su cumpleaños. Sin año, `date` usa 2024 para que exista el 29 de febrero. */
  birth?: { date: string; year: number | null } | null
  /** Diseños de hoja que guardó con su propio nombre. */
  looks?: { name: string; look: NoteLook }[]
  /** The Study: claro, oscuro o según el dispositivo, las ideas ya hechas hoy y las fechas que son de los dos. */
  modo?: string; ideas?: { date: string; done: string[] }; hers?: string[]
}
export interface Subject extends Base {
  name: string; code: string; teacher: string; room: string; color: string; cover: Cover
  credits: number | null; target_grade: number | null; description: string; archived: boolean
  grading?: Grading
}
/** Parte de un corte: `c1a` son los trabajos autónomos del primer corte. */
export type Slot = `${'c1' | 'c2'}${'a' | 'p' | 'e'}`
/** Grupo de actividades dentro de una parte del corte, con el peso que puso el docente. */
export interface GradeGroup { id: string; name: string; weight: number }
/** Notas escritas a mano. `acc` es la nota final actual: los puntos ya ganados entre los dos cortes. */
export interface Grading { mode?: 'cortes' | 'libre'; scores?: Partial<Record<Slot | 'c1' | 'c2' | 'ex' | 'su' | 'acc', number>>; groups?: Partial<Record<Slot, GradeGroup[]>> }
export interface ClassSlot extends Base { subject_id: string; weekday: number; start_time: string; end_time: string; room: string }
export type ProjectStatus = 'idea' | 'proceso' | 'revision' | 'entregado'
export interface Project extends Base {
  subject_id: string; title: string; mode: 'individual' | 'grupal'; members: string; status: ProjectStatus
  progress: number; due_date: string | null; presentation_date: string | null; description: string
}
export type TaskKind = 'tarea' | 'entrega' | 'exposicion' | 'examen'
export interface Task extends Base {
  title: string; notes: string; kind: TaskKind; area: Area; priority: Priority
  due_date: string | null; due_time: string | null; remind_minutes: number | null
  subject_id: string | null; project_id: string | null; done: boolean; done_at: string | null
}
export type EventKind = 'evento' | 'cita' | 'actividad' | 'clase' | 'fecha' | 'cumple'
export type Repeat = 'no' | 'diario' | 'semanal' | 'mensual' | 'anual'
export interface CalEvent extends Base {
  title: string; kind: EventKind; area: Area; date: string; start_time: string | null; end_time: string | null
  location: string; notes: string; repeat: Repeat; repeat_until: string | null
  remind_minutes: number | null; subject_id: string | null; birth_year?: number | null
}
export type FileKind = 'maqueta' | 'avance' | 'plano' | 'render' | 'documento' | 'material' | 'referencia'
export interface FileRow extends Base {
  subject_id: string; project_id: string | null; name: string; kind: FileKind; path: string | null
  thumb_path: string | null; url: string | null; mime: string; size: number; width: number | null; height: number | null
}
export type GradeKind = 'trabajo' | 'taller' | 'proyecto' | 'examen' | 'otro'
export interface GradeItem extends Base {
  subject_id: string; name: string; kind: GradeKind; weight: number; score: number | null; max_score: number; date: string | null; slot?: Slot | null; group_id?: string | null
}
export interface Habit extends Base { name: string; icon: string; days: number[]; archived: boolean }
export interface HabitLog extends Base { habit_id: string; date: string }
export type ActivityKind = 'ejercicio' | 'lectura' | 'estudio'
export interface Activity extends Base { kind: ActivityKind; title: string; date: string; minutes: number; subject_id: string | null }
export interface Step { id: string; text: string }
export interface Routine extends Base { name: string; moment: 'manana' | 'tarde' | 'noche'; steps: Step[] }
export interface RoutineLog extends Base { routine_id: string; date: string; done_steps: string[] }
export interface Goal extends Base { title: string; period: 'semanal' | 'mensual'; period_start: string; target: number; progress: number; unit: string }
export interface Saving extends Base { name: string; target: number; deadline: string | null }
export type TxKind = 'ingreso' | 'gasto' | 'ahorro'
export interface Transaction extends Base { kind: TxKind; amount: number; category: string; note: string; date: string; savings_id: string | null }
export interface Budget extends Base { month: string; category: string; amount: number }
/** Resaltado: desde, hasta y color. */
export type Mark = [number, number, string]
export interface TextBlock { t: 'p'; x: string; k?: 'h' | 'l'; m?: Mark[] }
export interface ImageBlock { t: 'i'; id: string; path: string; thumb: string | null; ratio: number; w: number; side: 'l' | 'c' | 'r'; frame: 'sencilla' | 'cinta' | 'polaroid' | 'redonda' }
export type NoteBlock = TextBlock | ImageBlock
export interface NoteLook {
  tint: string; acc: string; paper: string; dood: string; dens: string; size: string; edge: string
  head: string; tall: string; mini: string; tf: string; bf: string; fs: string
}
export interface NoteItem { id: string; text: string; done: boolean }
/** Carpeta de My Notes. `subject_id` solo se usa en las de primer nivel. */
export interface NoteFolder extends Base { name: string; color: string; parent_id: string | null; subject_id: string | null }
export type NoteKind = 'nota' | 'lista' | 'idea' | 'recordatorio'
export interface Note extends Base {
  title: string; body: string; kind: NoteKind; items: NoteItem[]; subject_id: string | null
  pinned: boolean; remind_at: string | null; updated_at: string; folder_id?: string | null
  /** Cómo se ve la hoja. Lo que falta usa la hoja sencilla. */
  look?: Partial<NoteLook>
  /** Contenido por bloques. Vacío en las notas de antes: ahí vale `body`. */
  doc?: NoteBlock[] | null
}
export interface Board extends Base { name: string; description: string }
export type PinCategory = 'arquitectura' | 'interiores' | 'decoracion' | 'moda' | 'belleza' | 'personal' | 'materiales'
export interface Pin extends Base {
  board_id: string | null; category: PinCategory; title: string; description: string; source_url: string
  path: string; thumb_path: string | null; width: number | null; height: number | null
}

/** Tablas de The Study. */
export type DetailKind = 'gusto' | 'regalo' | 'talla' | 'lugar' | 'otro'
export interface Detail extends Base { kind: DetailKind; title: string; note: string; done: boolean }
export interface Plan extends Base { title: string; note: string; date: string | null; done: boolean }
export interface LinkRow extends Base { title: string; url: string; topic: string; note: string; pinned: boolean }

export interface Tables {
  subjects: Subject; class_slots: ClassSlot; projects: Project; tasks: Task; events: CalEvent; files: FileRow
  grade_items: GradeItem; habits: Habit; habit_logs: HabitLog; activities: Activity; routines: Routine
  routine_logs: RoutineLog; goals: Goal; savings: Saving; transactions: Transaction; budgets: Budget
  note_folders: NoteFolder; notes: Note; boards: Board; pins: Pin
  details: Detail; plans: Plan; links: LinkRow
}
export type TableName = keyof Tables
export type Data = { [K in TableName]: Tables[K][] }
