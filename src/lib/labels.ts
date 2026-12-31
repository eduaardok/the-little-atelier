import { STUDY } from './app'

export const PRIORITY = [['alta', 'Alta'], ['media', 'Media'], ['baja', 'Baja']] as const
export const AREA = [['universidad', 'Universidad'], ['personal', 'Personal']] as const
export const TASK_KIND = [['tarea', 'Tarea'], ['entrega', 'Entrega'], ['exposicion', 'Exposición'], ['examen', 'Examen']] as const
export const EVENT_KIND = [['evento', 'Evento'], ['cita', 'Cita'], ['actividad', 'Actividad'], ['clase', 'Clase'], ['fecha', 'Fecha importante'], ['cumple', 'Cumpleaños']] as const
export const REPEAT = [['no', 'No se repite'], ['diario', 'Cada día'], ['semanal', 'Cada semana'], ['mensual', 'Cada mes'], ['anual', 'Cada año']] as const
export const REMIND = [['', 'Sin recordatorio'], ['0', 'A la hora exacta'], ['10', '10 minutos antes'], ['30', '30 minutos antes'], ['60', '1 hora antes'], ['180', '3 horas antes'], ['1440', '1 día antes'], ['4320', '3 días antes'], ['10080', '1 semana antes']] as const
/** De la misma familia que la página. Los nombres internos vienen de la primera paleta y no se cambian: ya están guardados. */
export const COLORS = [['vino', 'Vino'], ['ciruela', 'Borgoña'], ['terracota', 'Cereza'], ['miel', 'Frambuesa'], ['rosa', 'Palo rosa'], ['niebla', 'Rosa empolvado'], ['salvia', 'Malva'], ['cacao', 'Cacao rosado']] as const
export const COVERS = [['lisa', 'Lisa'], ['lazo', 'Lazo'], ['flores', 'Flores'], ['encaje', 'Encaje']] as const
export const STATUS = [['idea', 'Idea'], ['proceso', 'En proceso'], ['revision', 'En revisión'], ['entregado', 'Entregado']] as const
export const FILE_KIND = [['maqueta', 'Maqueta'], ['avance', 'Avance'], ['plano', 'Plano'], ['render', 'Render'], ['documento', 'Documento'], ['material', 'Material de estudio'], ['referencia', 'Referencia']] as const
export const FILE_KIND_PLURAL = { maqueta: 'Maquetas', avance: 'Avances', plano: 'Planos', render: 'Renders', documento: 'Documentos', material: 'Material de estudio', referencia: 'Referencias' } as const
export const GRADE_KIND = [['trabajo', 'Trabajo'], ['taller', 'Taller'], ['proyecto', 'Proyecto'], ['examen', 'Examen'], ['otro', 'Otro']] as const
export const ACTIVITY = [['ejercicio', 'Ejercicio'], ['lectura', 'Lectura'], ['estudio', 'Estudio']] as const
export const MOMENT = [['manana', 'Mañana'], ['tarde', 'Tarde'], ['noche', 'Noche']] as const
export const NOTE_KIND = [['nota', 'Nota'], ['lista', 'Lista'], ['idea', 'Idea'], ['recordatorio', 'Recordatorio']] as const
export const PIN_CATEGORY = [['arquitectura', 'Arquitectura'], ['interiores', 'Diseño de interiores'], ['decoracion', 'Decoración'], ['moda', 'Moda y outfits'], ['belleza', 'Belleza'], ['personal', 'Inspiración personal'], ['materiales', 'Colores y materiales']] as const
export const EXPENSES = STUDY ? ['Comida', 'Transporte', 'Universidad', 'Salidas', 'Regalos', 'Entrenamiento', 'Salud', 'Ropa', 'Tecnología', 'Hogar', 'Suscripciones', 'Otros'] : ['Comida', 'Transporte', 'Materiales y maquetas', 'Impresiones', 'Universidad', 'Salud', 'Belleza', 'Ropa', 'Salidas', 'Hogar', 'Suscripciones', 'Otros']
export const INCOMES = ['Mesada', 'Trabajo', 'Beca', 'Regalo', 'Venta', 'Otros']
export const HABIT_ICONS = [['flor', 'Flor'], ['agua', 'Agua'], ['ejercicio', 'Ejercicio'], ['libro', 'Lectura'], ['estudio', 'Estudio'], ['luna', 'Descanso'], ['corazon', 'Cuidado personal'], ['comida', 'Alimentación'], ['dibujo', 'Dibujo'], ['calma', 'Calma']] as const

export const label = <T extends string>(list: readonly (readonly [T, string])[], k: T) => list.find((x) => x[0] === k)?.[1] ?? k
export const cash = (n: number, currency = '$') => `${n < 0 ? '−' : ''}${currency}${Math.abs(n).toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
export const dec = (n: number) => n.toLocaleString('es-EC', { maximumFractionDigits: 2 })
export const duration = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`)
export const fileSize = (b: number) => (b < 1e6 ? `${Math.max(1, Math.round(b / 1e3))} KB` : `${(b / 1e6).toFixed(1).replace('.', ',')} MB`)
