<div align="center">

<img src="public/icon.svg" width="88" alt="">

# The Little Atelier

**Un organizador personal para la universidad y la vida diaria.**

Calendario, tareas, materias, hábitos, dinero y notas en un solo lugar.
En español, para computadora, tablet y celular.

</div>

![Home](docs/home.jpg)

## Qué se puede hacer

| Sección | Para qué sirve |
| --- | --- |
| **Home** | Saludo, semana de un vistazo, cuenta regresiva de cumpleaños y fechas importantes, pendientes, próximas entregas, avance y frase del día |
| **My Planner** | Calendario por mes, semana y día, con repeticiones, recordatorios y arrastrar para mover |
| **To-Do List** | Tareas por prioridad, área y materia: vencidas, de hoy, próximas y sin fecha |
| **My University** | Un libro por materia, con color y portada a elección: horario, proyectos, archivos, apuntes y notas |
| **My Habits** | Hábitos, rutinas, objetivos y ejercicio, con un jardín que florece según la constancia |
| **My Finances** | Ingresos, gastos, presupuesto por categoría, ahorros y dinero disponible |
| **My Notes** | Notas, listas, ideas y avisos estilo cuaderno: resaltador, imágenes con marco, papeles, bordes, encabezados y dibujos de fondo, con guardado mientras se escribe. Se ordenan por materia, con carpetas y subcarpetas |
| **Inspiration** | Galería tipo Pinterest con tableros y categorías |
| **My Grades** | Notas por cortes con ponderaciones propias, el mínimo que se necesita en el examen final, pronóstico y sugerencias |
| **My Focus** | Temporizador de concentración y reloj a pantalla completa, con registro del tiempo de estudio |

Todo está conectado: una tarea con fecha aparece en el calendario, en su materia y en Home.
Además hay un buscador general (`Ctrl K`), guardado automático que también funciona sin conexión y se puede instalar como app.

![Materias como libros](docs/universidad.jpg)

![Jardín de hábitos](docs/habitos.jpg)

### Cuánto necesito en el examen

La calculadora sigue la forma de calificar de la UTEQ: 35% el primer corte, 35% el segundo y 30% el examen final.
Se puede llenar con lo que se tenga a mano:

- la **nota final actual**, es decir, los puntos acumulados entre los dos cortes (de 0 a 7);
- la nota de **cada corte**, tal como sale en el SGA;
- las **partes** de cada corte (trabajos autónomos 35%, prácticas experimentales 35% y evaluaciones 30%) o cada actividad con el peso que puso el docente.

Cada parte se puede dividir en **grupos con su porcentaje**, como los reparte cada docente: por ejemplo, exposiciones 29% y práctica experimental 71%. Las notas de un grupo se promedian entre sí, y los grupos se copian de un corte a otro.
Lo que todavía no tiene nota queda como pendiente, no como cero. Al cerrar, el corte se redondea a un decimal, igual que en el SGA.

El **pronóstico** calcula cómo terminaría la materia si todo sigue igual, y también con un punto menos o un punto más. Cada cosa que falta se estima con las notas más parecidas que ya existen: el mismo grupo, la misma parte o el promedio.
Las **sugerencias** dicen cuánto hace falta para cerrar el corte, qué es lo que más pesa y qué conviene reforzar.

Siempre manda la nota más general que se haya escrito. El mínimo se redondea hacia arriba, para que nunca falte una centésima.
Si con el examen no se llega a 7, aparece una línea discreta para el **supletorio**, que no se menciona en ningún otro lugar. Reemplaza a la nota del examen, y la nota final no pasa de 7.
Las materias que no usan cortes pueden seguir con la **tabla libre**.

### Cumpleaños y fechas importantes

Una tarjeta pequeña de Home muestra cuántos días faltan para las tres fechas más cercanas. El año de nacimiento es opcional y sirve para mostrar la edad.
El cumpleaños propio se guarda en Ajustes y ese día cambia el saludo.

### Concentración

Bloques de 25/5, 50/10 o a medida, con materia y tarea opcionales. Una flor se abre a medida que pasa el tiempo.
Al terminar, los minutos se suman solos al registro de estudio. El bloque sigue corriendo aunque se cambie de sección o se cierre la página.

![Modo concentración](docs/concentracion.jpg)

También está en pequeño: como tarjeta en Home y como una ventanita que acompaña por las demás secciones. Se abre con el reloj de arena de la barra superior.

![Temporizador pequeño sobre el calendario](docs/temporizador.jpg)

### Personalización

Tres temas de color (Vino, Palo rosa y Cacao), cuatro portadas para los libros, una frase propia y los bloques que se quieren ver en Home.

El **efecto vidrio** se elige en tres niveles: Sólido, Vidrio (ventanas, buscador, temporizador y barra del celular) y Más vidrio (también las tarjetas).
Si el dispositivo pide menos transparencia, todo se ve sólido.

![Home con el tema Palo rosa](docs/tema-palo-rosa.jpg)

### En el celular

El menú lateral pasa a una barra inferior, al alcance del pulgar.
En iPhone se instala desde Safari: **Compartir → Agregar a inicio**. Luego abre a pantalla completa, como cualquier app.

<img src="docs/celular.jpg" width="280" alt="Home en el celular">

Las capturas usan datos de ejemplo.

## The Study

Una segunda app, con su propio estilo (grafito y vino, modo claro, oscuro o automático) y sus propias secciones: ideas del día, detalles, hábitos y entrenamiento, dinero, planes, enlaces y concentración.

Comparte código y base de datos con The Little Atelier, pero se compila y se publica aparte, con su dirección y su icono. Cada cuenta solo ve lo suyo: ninguna de las dos puede leer ni cambiar los datos de la otra.

## Tecnología

- **Vite, React y TypeScript** para la interfaz, con CSS propio y [Motion](https://motion.dev) solo donde hace falta.
- **Supabase** para el inicio de sesión, la base de datos (PostgreSQL) y los archivos privados.
- **Vitest** para probar los cálculos de notas, dinero, hábitos, calendario y concentración.

```
src/
  lib/      lógica: datos y cola de guardado, fechas, agenda, estadísticas, archivos
  ui/       piezas compartidas: formularios, menú, buscador, ilustraciones
  pages/    una por sección
  styles/   base (colores, temas y componentes), shell (menú y entrada), pages, focus
  study/    pantallas y estilo de The Study
study/      página de entrada e iconos de The Study
supabase/
  migrations/   esquema completo de la base de datos
```

## Puesta en marcha

### 1. Base de datos

1. Crea un proyecto en [Supabase](https://supabase.com), región **East US (North Virginia)**.
2. En **SQL Editor**, pega y ejecuta en orden los archivos de [`supabase/migrations`](supabase/migrations), una sola vez cada uno:
   1. [`20261228000000_atelier.sql`](supabase/migrations/20261228000000_atelier.sql): tablas, permisos y archivos.
   2. [`20261229000000_personalizacion.sql`](supabase/migrations/20261229000000_personalizacion.sql): temas y portadas.
   3. [`20261230000000_cortes_y_cumpleanos.sql`](supabase/migrations/20261230000000_cortes_y_cumpleanos.sql): notas por cortes y cumpleaños.
   4. [`20261231000000_notas_cuaderno.sql`](supabase/migrations/20261231000000_notas_cuaderno.sql): decoración, resaltado e imágenes en las notas.
   5. [`20261231120000_carpetas_notas.sql`](supabase/migrations/20261231120000_carpetas_notas.sql): carpetas y subcarpetas de las notas.
   6. [`20261231125000_ponderaciones.sql`](supabase/migrations/20261231125000_ponderaciones.sql): grupos con su peso en las calificaciones.
   7. [`20261231130000_the_study.sql`](supabase/migrations/20261231130000_the_study.sql): invitación para la segunda cuenta y tablas de The Study. Solo hace falta si se va a usar esa app.
3. En **Authentication → URL Configuration**, pon la dirección de la página publicada como *Site URL*.
4. En **Authentication → Sign In / Providers → Email**, desactiva *Confirm email* para entrar apenas se crea la cuenta.

### 2. En tu computadora

Necesitas Node 22 o superior.

```bash
npm install
cp .env.example .env.local   # completa la URL y la clave publishable
npm run dev
```

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Abre la app en modo desarrollo |
| `npm test` | Ejecuta las pruebas |
| `npm run build` | Revisa tipos y genera `dist/`, lista para publicar |
| `npm run dev:study` | Abre The Study en modo desarrollo |
| `npm run build:study` | Revisa tipos y genera `dist-study/` |
| `npm run db:start` | Levanta un Supabase local con Docker, para probar sin tocar los datos reales |

### 3. Publicarla en Cloudflare Pages

1. En el panel de [Cloudflare](https://dash.cloudflare.com), crea un proyecto de **Pages** conectado a este repositorio, con la rama `main`.
2. Usa estos valores:

   | Campo | Valor |
   | --- | --- |
   | Build command | `npm test && npm run build` |
   | Build output directory | `dist` |
   | `VITE_SUPABASE_URL` | la dirección del proyecto de Supabase |
   | `VITE_SUPABASE_KEY` | la clave `publishable` |

3. Publica y copia la dirección `https://….pages.dev` en *Site URL* de Supabase.

Desde entonces, cada cambio en `main` ejecuta las pruebas y se publica solo. Si una versión trae una migración nueva, ejecútala en Supabase **antes** de publicar. La versión de Node está en [`.node-version`](.node-version) y las cabeceras de seguridad en [`public/_headers`](public/_headers).

### 4. Estrenarla

Abre la página y crea la cuenta. **La primera cuenta es la dueña y después el registro se cierra solo**, así que conviene hacerlo apenas se publique.

### 5. Publicar The Study (opcional)

1. Ejecuta en Supabase la migración 7.
2. En Cloudflare, crea **otro** proyecto de Pages con este mismo repositorio y las mismas variables. Cambia solo estos valores:

   | Campo | Valor |
   | --- | --- |
   | Build command | `npm test && npm run build:study` |
   | Build output directory | `dist-study` |

3. En Supabase, **Authentication → URL Configuration**, añade la dirección nueva en *Redirect URLs*. La *Site URL* no se cambia.
4. Invita el correo de la segunda cuenta desde el **SQL Editor**, en minúsculas:

   ```sql
   insert into public.invitados (email) values ('correo@ejemplo.com');
   ```

5. Abre The Study y crea la cuenta con ese correo enseguida. La invitación sirve una sola vez, y después el registro vuelve a quedar cerrado.

## Privacidad

- Cada tabla tiene *Row Level Security*: sin sesión no se puede leer ni escribir nada.
- Los archivos están en un espacio privado y se abren con enlaces que caducan.
- La clave `publishable` puede ir en el navegador. La `secret` o `service_role` **nunca** debe estar en este proyecto.

## Límites que conviene conocer

- En iPhone, el temporizador no suena con la pantalla bloqueada. El tiempo sigue siendo correcto al volver.
- Los recordatorios avisan mientras la página está abierta. Para recibirlos siempre, desde Ajustes se descarga la agenda (`.ics`) y se abre con el calendario del celular.
- El plan gratuito de Supabase incluye 1 GB para archivos y pausa el proyecto tras cerca de una semana sin uso. Se reactiva desde su panel.
- Las fotos se optimizan al subirlas para cuidar el espacio. Cada archivo puede pesar hasta 50 MB.
