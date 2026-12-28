<div align="center">

<img src="public/icon.svg" width="88" alt="">

# The Little Atelier

**Un cuaderno digital para organizar la universidad, los proyectos y la vida personal.**

Hecho para una estudiante de Arquitectura. Privado, en español, y pensado para computadora, tablet y celular.

</div>

![Home](docs/home.jpg)

## Qué se puede hacer

| Sección | Para qué sirve |
| --- | --- |
| **Home** | Saludo, semana de un vistazo, pendientes, próximas entregas, avance y frase del día |
| **My Planner** | Calendario por mes, semana y día, con repeticiones, recordatorios y arrastrar para mover |
| **To-Do List** | Tareas por prioridad, área y materia: vencidas, de hoy, próximas y sin fecha |
| **My University** | Un cuaderno por materia con horario, proyectos, archivos, apuntes y notas |
| **My Habits** | Hábitos, rutinas, objetivos y ejercicio, con un jardín que florece según la constancia |
| **My Finances** | Ingresos, gastos, presupuesto por categoría, ahorros y dinero disponible |
| **My Notes** | Notas, listas, ideas y avisos, con guardado mientras se escribe |
| **Inspiration** | Galería tipo Pinterest con tableros y categorías |
| **My Grades** | Promedios ponderados y la nota que falta para llegar a la meta |

Todo está conectado: una tarea con fecha aparece en el calendario, en su materia y en Home.
Además hay un buscador general (`Ctrl K`), guardado automático que también funciona sin conexión y se puede instalar como app.

![Materias como cuadernos](docs/universidad.jpg)

![Jardín de hábitos](docs/habitos.jpg)

### En el celular

El menú lateral pasa a una barra inferior, al alcance del pulgar.
En iPhone se instala desde Safari: **Compartir → Agregar a inicio**. Luego abre a pantalla completa, como cualquier app.

<img src="docs/celular.jpg" width="280" alt="Home en el celular">

Las capturas usan datos de ejemplo.

## Tecnología

- **Vite, React y TypeScript** para la interfaz, con CSS propio y [Motion](https://motion.dev) solo donde hace falta.
- **Supabase** para el inicio de sesión, la base de datos (PostgreSQL) y los archivos privados.
- **Vitest** para probar los cálculos de notas, dinero, hábitos y calendario.

```
src/
  lib/      lógica: datos y cola de guardado, fechas, agenda, estadísticas, archivos
  ui/       piezas compartidas: formularios, menú, buscador, ilustraciones
  pages/    una por sección
  styles/   base (colores y componentes), shell (menú y entrada), pages
supabase/
  migrations/   esquema completo de la base de datos
```

## Puesta en marcha

### 1. Base de datos

1. Crea un proyecto en [Supabase](https://supabase.com), región **East US (North Virginia)**.
2. En **SQL Editor**, pega y ejecuta [`supabase/migrations/20261228000000_atelier.sql`](supabase/migrations/20261228000000_atelier.sql). Se ejecuta una sola vez.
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

Desde entonces, cada cambio en `main` ejecuta las pruebas y se publica solo. La versión de Node está en [`.node-version`](.node-version) y las cabeceras de seguridad en [`public/_headers`](public/_headers).

### 4. Estrenarla

Abre la página y crea la cuenta. **La primera cuenta es la dueña y después el registro se cierra solo**, así que conviene hacerlo apenas se publique.

## Privacidad

- Cada tabla tiene *Row Level Security*: sin sesión no se puede leer ni escribir nada.
- Los archivos están en un espacio privado y se abren con enlaces que caducan.
- La clave `publishable` puede ir en el navegador. La `secret` o `service_role` **nunca** debe estar en este proyecto.

## Límites que conviene conocer

- Los recordatorios avisan mientras la página está abierta. Para recibirlos siempre, desde Ajustes se descarga la agenda (`.ics`) y se abre con el calendario del celular.
- El plan gratuito de Supabase incluye 1 GB para archivos y pausa el proyecto tras cerca de una semana sin uso. Se reactiva desde su panel.
- Las fotos se optimizan al subirlas para cuidar el espacio. Cada archivo puede pesar hasta 50 MB.
