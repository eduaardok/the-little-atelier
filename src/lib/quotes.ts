// Frases propias, escritas para este espacio: una distinta cada día.
const QUOTES = [
  'Las casas más bonitas también empezaron siendo una línea torcida.', 'Hoy no tienes que terminar la obra, solo poner la siguiente pieza.',
  'Dibuja despacio: lo que se mira con calma se construye mejor.', 'Tu ritmo también es una forma de belleza.', 'La luz entra mejor cuando dejas espacio.',
  'Una maqueta rota enseña más que un plano perfecto.', 'Lo delicado también puede ser muy fuerte.', 'Ordenar tu día es otra manera de cuidarte.',
  'Cada entrega es un cuarto nuevo en la casa que estás haciendo de ti.', 'Empieza por lo pequeño; los detalles sostienen todo.', 'Descansar también es parte del proceso.',
  'Que lo que hagas hoy se parezca a lo que sueñas.', 'Borrar es diseñar.', 'Una buena idea se reconoce porque te hace volver a la mesa.', 'Haz espacio para lo que quieres que florezca.',
  'La constancia es una puntada tras otra.', 'No compares tu boceto con el edificio terminado de nadie.', 'Todo gran espacio empezó siendo una intención.',
  'Hazlo con cariño y se va a notar.', 'Hay días de planos y días de ventanas abiertas. Los dos cuentan.', 'Lo que hoy parece mucho, mañana será un recuerdo de lo capaz que eres.',
  'La elegancia es saber qué dejar fuera.', 'Pregúntale a tu proyecto qué necesita, no qué le falta.', 'Un café, una hoja en blanco y tú: suficiente para empezar.',
  'Tu mirada es tu mejor herramienta.', 'Avanzar un poquito también es avanzar.', 'Construye una vida en la que te guste quedarte.', 'Las flores no se apuran y aun así llegan.',
  'Confía en tus manos: ya han hecho cosas difíciles.', 'Un error a tiempo es solo otra versión del plano.', 'Sé amable contigo, sobre todo en semana de entregas.',
]
export const quoteFor = (date: string) => { const [y, m, d] = date.split('-').map(Number); return QUOTES[Math.floor(Date.UTC(y, m - 1, d) / 864e5) % QUOTES.length] }
