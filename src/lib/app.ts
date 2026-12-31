/** Las dos apps comparten código y base de datos. Esta marca la pone vite.study.config.ts al compilar la segunda. */
export const STUDY = import.meta.env.VITE_STUDY === '1'
export const APP = STUDY ? { name: 'The Study', file: 'study' } : { name: 'The Little Atelier', file: 'atelier' }
