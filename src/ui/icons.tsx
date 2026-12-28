import { FlowerIcon, DropIcon, BarbellIcon, BookOpenIcon, GraduationCapIcon, MoonIcon, HeartIcon, ForkKnifeIcon, PencilLineIcon, WindIcon } from '@phosphor-icons/react'
const MAP = { flor: FlowerIcon, agua: DropIcon, ejercicio: BarbellIcon, libro: BookOpenIcon, estudio: GraduationCapIcon, luna: MoonIcon, corazon: HeartIcon, comida: ForkKnifeIcon, dibujo: PencilLineIcon, calma: WindIcon }
export const HabitIcon = ({ name, size = 20 }: { name: string; size?: number }) => { const I = MAP[name as keyof typeof MAP] ?? FlowerIcon; return <I size={size} /> }
