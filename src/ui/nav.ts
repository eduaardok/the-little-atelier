import { HouseLineIcon, CalendarBlankIcon, CheckCircleIcon, CompassToolIcon, FlowerIcon, WalletIcon, NotePencilIcon, ImagesSquareIcon, ExamIcon, HourglassMediumIcon } from '@phosphor-icons/react'
export const NAV = [
  { to: '/', name: 'Home', sub: 'Página principal', icon: HouseLineIcon },
  { to: '/planner', name: 'My Planner', sub: 'Agenda y calendario', icon: CalendarBlankIcon },
  { to: '/tareas', name: 'To-Do List', sub: 'Tareas y pendientes', icon: CheckCircleIcon },
  { to: '/universidad', name: 'My University', sub: 'Mi vida en Arquitectura', icon: CompassToolIcon },
  { to: '/habitos', name: 'My Habits', sub: 'Hábitos y rutinas', icon: FlowerIcon },
  { to: '/finanzas', name: 'My Finances', sub: 'Finanzas personales', icon: WalletIcon },
  { to: '/notas', name: 'My Notes', sub: 'Apuntes y notas', icon: NotePencilIcon },
  { to: '/inspiracion', name: 'Inspiration', sub: 'Galería de inspiración', icon: ImagesSquareIcon },
  { to: '/calificaciones', name: 'My Grades', sub: 'Calificaciones', icon: ExamIcon },
  { to: '/concentracion', name: 'My Focus', sub: 'Modo concentración', icon: HourglassMediumIcon },
] as const
