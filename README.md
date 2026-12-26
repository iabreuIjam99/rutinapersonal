# MorningForge

[![Build Android APK](https://github.com/iabreuIjam99/rutinapersonal/actions/workflows/build-apk.yml/badge.svg)](https://github.com/iabreuIjam99/rutinapersonal/actions/workflows/build-apk.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

MorningForge es una aplicación personal de entrenamiento matutino, mobile-first y diseñada para
funcionar sin conexión. Incluye una rutina rápida de siete ejercicios, un constructor de
entrenamientos en tres pasos que adapta el plan al equipo y a los grupos musculares disponibles y
seis programas de entrenamiento de cuatro semanas con inscripción y progreso local. El constructor
admite banco ajustable (combinado con mancuernas) y la técnica de cada ejercicio combina fotos o
diagramas locales con videos de YouTube opcionales bajo demanda y fallback local.

La aplicación guía cada sesión serie a serie, registra el progreso en el dispositivo y avanza por
tres fases de entrenamiento según el número de sesiones completadas. La interfaz está disponible en
español (por defecto) e inglés, con diccionarios locales que no requieren red. No hay cuentas, nube,
notificaciones ni publicidad.

## Contenido

- [Características](#características)
- [Stack](#stack)
- [Requisitos](#requisitos)
- [Puesta en marcha](#puesta-en-marcha)
- [Scripts](#scripts)
- [Modelo de entrenamiento](#modelo-de-entrenamiento)
- [Arquitectura](#arquitectura)
- [Datos y privacidad](#datos-y-privacidad)
- [Android](#android)
- [Actualizaciones OTA](#actualizaciones-ota)
- [Pruebas](#pruebas)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Alcance](#alcance)
- [Licencia](#licencia)
- [Atribución de terceros](#atribución-de-terceros)

## Características

- **Rutina rápida**: siete ejercicios base con objetivos por fase y descansos definidos.
- **Constructor en tres pasos**: equipo, músculos y ejercicios. Genera entre cinco y siete
  ejercicios compatibles y permite ajustar la selección final entre tres y diez.
- **Catálogo local de 46 ejercicios**: músculos primarios y secundarios, requisitos de equipo y
  objetivos para cada fase. Incluye seis ejercicios de banco ajustable que requieren banco y
  mancuernas a la vez.
- **Programas de entrenamiento**: seis programas curados de cuatro semanas (incluido
  *Principiante con Banco*), con inscripción, progreso por sesión y una tarjeta de continuar en
  Inicio. Cada semana fija la fase de sus sesiones (Adaptación, Progresión o Intensidad).
- **Interfaz bilingüe**: español por defecto e inglés, con diccionarios TypeScript empaquetados y
  selectores en Inicio, Perfil y Progreso. El historial guardado se vuelve a renderizar en el idioma
  activo sin migrar datos.
- **Flujo de sesión guiado**: serie actual, descanso con cuenta atrás y resumen final.
- **Progresión por fases**: Adaptación, Progresión e Intensidad; cada ocho sesiones completadas se
  avanza de fase.
- **Historial y progreso**: sesiones completadas, racha de días, distribución por fase y estado de
  cada bloque.
- **Técnica integrada**: fotos, diagramas y explicación de cada ejercicio en un panel que no
  interrumpe la sesión. Si hay conexión y un video de YouTube configurado, muestra un póster con
  botón de reproducción bajo demanda; sin conexión o sin video usa la guía local. Las listas del
  constructor solo muestran miniaturas, nunca iframes.
- **Diseño táctil y accesible**: modo oscuro, objetivos de toque amplios, estados accesibles y
  respeto por `prefers-reduced-motion`.
- **Offline de extremo a extremo**: todo el contenido, incluidas las fotos y los diagramas de
  técnica, viaja dentro de la aplicación. Solo hay dos excepciones de red opcionales: la
  comprobación de actualizaciones OTA en Android y la multimedia de YouTube (miniaturas y
  reproductor) cuando el dispositivo tiene conexión y el ejercicio tiene un ID configurado. Los 46
  IDs están configurados y verificados con oEmbed (46/46 OK), con la guía local como respaldo.

## Stack

| Capa | Tecnología |
|---|---|
| Interfaz | React 19, TypeScript, Tailwind CSS v4 |
| Build | Vite 8 |
| Persistencia | Dexie.js sobre IndexedDB (solo local) y `localStorage` para preferencias |
| Idiomas | Diccionarios TypeScript locales `es`/`en` (sin librerías externas) |
| Móvil | Capacitor 9 (Android) |
| Pruebas | Vitest, Testing Library, jsdom, fake-indexeddb |
| Paquetes | pnpm |

## Requisitos

- Node.js 24
- pnpm 11
- Para compilar el APK: JDK 21 y Android SDK 37 (Android Studio los incluye)

## Puesta en marcha

```bash
pnpm install
pnpm dev
```

Vite sirve la aplicación en modo desarrollo. La app funciona igual en el navegador y en Android; en
el navegador la actualización OTA queda desactivada.

Para una compilación de producción:

```bash
pnpm build
```

El resultado se genera en `dist/`.

### Variables de entorno

Copia `.env.example` a `.env.local` solo si necesitas probar la actualización OTA en un dispositivo:

```bash
VITE_UPDATE_URL=https://github.com/<owner>/<repo>/releases/latest/download/update.json
```

Si la variable está vacía o no existe, la comprobación de actualizaciones se desactiva sin afectar
al resto de la aplicación.

## Scripts

| Comando | Descripción |
|---|---|
| `pnpm dev` | Servidor de desarrollo de Vite. |
| `pnpm build` | Comprobación de tipos con `tsc --noEmit` y build de producción. |
| `pnpm preview` | Sirve el build de producción localmente. |
| `pnpm test` | Ejecuta la suite de Vitest una vez. |
| `pnpm test:watch` | Vitest en modo interactivo. |
| `pnpm assets:fetch` | Descarga las fotos de técnica a `public/exercises/` (solo desarrollo; idempotente, acepta `--force`). |
| `pnpm verify:videos` | Verificación manual de los IDs de YouTube configurados contra oEmbed (requiere red; no forma parte de `test`, CI ni `android:sync`). Informa de `OK`/`FAIL` por ejercicio y sale con código 1 si alguno falla; con los 46 IDs actuales da 46/46 OK. |
| `pnpm android:sync` | Build web y sincronización con el proyecto Android (`pnpm build && cap sync android`). |
| `pnpm exec cap open android` | Abre el proyecto nativo en Android Studio. |

## Modelo de entrenamiento

### Rutina rápida

| # | Ejercicio | Adaptación | Progresión | Intensidad |
|---|---|---|---|---|
| 1 | Calentamiento (hombros, cadera, rodillas) | 1 x 10 reps | 1 x 10 reps | 1 x 10 reps |
| 2 | Sentadilla Goblet | 2 x 8 reps | 3 x 10 reps | 3 x 12 reps |
| 3 | Remo a una mano (por lado) | 2 x 8 reps | 3 x 10 reps | 3 x 12 reps |
| 4 | Press de suelo | 2 x 8 reps | 3 x 10 reps | 3 x 12 reps |
| 5 | Flexiones en tabla | 2 x 6 reps | 3 x 8 reps | 3 x 10 reps |
| 6 | Plancha de core | 2 x 20 s | 3 x 30 s | 3 x 45 s |
| 7 | Rueda abdominal | 2 x 5 reps | 3 x 6 reps | 3 x 8 reps |

### Fases

| Fase | Descanso entre series | Sesiones para avanzar |
|---|---|---|
| Adaptación | 90 s | 8 |
| Progresión | 75 s | 8 |
| Intensidad | 60 s | Fase final |

La fase se calcula con `phaseIndex = min(floor(sesionesCompletadas / 8), 2)`. Solo cuentan las
sesiones con estado `completed`; las abandonadas no avanzan la progresión.

### Constructor

El constructor parte de una selección de equipo y grupos musculares, propone entre cinco y siete
ejercicios compatibles y permite editar la lista antes de empezar. El resultado se ejecuta con el
mismo flujo, los mismos objetivos por fase y los mismos descansos que la rutina rápida.

Equipo disponible: peso corporal, mancuernas, kettlebell, tabla de flexiones, rueda abdominal, barra,
banda elástica y banco ajustable. El banco se combina con mancuernas como requisito conjunto en los
seis ejercicios de banco. Grupos musculares: pecho, espalda, hombros, bíceps, tríceps, core,
cuádriceps y cadena posterior (isquiotibiales y glúteos).

### Programas

Seis programas curados de cuatro semanas. Cada programa tiene entre tres y cuatro sesiones por
semana y se inscribe una sola vez; el progreso se guarda en `localStorage` bajo
`morningforge.v2.programs`.

| Programa | Nivel | Impacto | Frecuencia | Sesión | Equipo |
|---|---|---|---|---|---|
| Cuerpo Completo en Casa | Principiante | Bajo | 3/sem | ≈ 25 min | Mancuernas, Kettlebell, Peso corporal |
| Titan Core y Espalda Fuerte | Principiante | Bajo | 3/sem | ≈ 20 min | Rueda abdominal, Peso corporal, Mancuernas |
| Quema Metabólica Sin Saltos | Intermedio | Bajo | 4/sem | ≈ 30 min | Kettlebell, Mancuernas, Peso corporal |
| Fuerza Total con Mancuernas | Intermedio | Medio | 4/sem | ≈ 35 min | Mancuernas, Kettlebell |
| Empuje y Tren Superior | Principiante | Medio | 3/sem | ≈ 25 min | Tabla de flexiones, Mancuernas |
| Principiante con Banco | Principiante | Bajo | 3/sem | ≈ 25 min | Banco ajustable, Mancuernas |

Cada sesión de programa usa los objetivos de la fase que marca su semana:

| Semana | Fase de la sesión |
|---|---|
| 1 | Adaptación |
| 2–3 | Progresión |
| 4 | Intensidad |

La inscripción es única. Si hay una sesión activa, el detalle del programa solo permite continuarla;
si no hay sesión activa, el botón de cada sesión la arranca y, si el programa no estaba inscrito, lo
inscribe automáticamente. Las sesiones de programa también suman al contador global de fases.

## Arquitectura

La aplicación separa dominio, datos, servicios y presentación. La regla de dependencias es:

```text
pages -> services / data -> engine / db
```

- `src/engine/` contiene lógica de dominio pura: fases, planes, duraciones, progreso y equilibrio
  del constructor. No importa React ni Dexie.
- `src/db/` define el esquema Dexie y las operaciones de datos.
- `src/services/` orquesta casos de uso: sesión, registro de series, preferencias y actualizaciones.
- `src/pages/` compone las pantallas y llama a los servicios y datos.
- `src/components/` reúne componentes compartidos, primitivas de interfaz, selectores de idioma y el
  constructor. La técnica usa `ExerciseThumbnail` (miniatura `loading="lazy"` sin iframe) y
  `ExerciseVideoPlayer` (póster + botón de reproducción; el iframe de YouTube solo se monta al
  pulsar, nunca en listas).
- `src/data/` contiene el catálogo de ejercicios, la definición de la rutina base, los programas y su
  progreso local, y el mapa opcional de videos de YouTube (`exerciseVideos.ts`, con los 46 IDs hoy
  en `undefined`).
- `src/hooks/` incluye `useOnlineStatus`, que refleja `navigator.onLine` y los eventos
  `online`/`offline`.
- `src/i18n/` contiene el motor bilingüe offline: diccionarios tipados `es`/`en`, `LocaleProvider` y
  `useI18n`.

Las rutas se resuelven con `HashRouter`: Hoy (`/`), Programas (`/programs`), Detalle de programa
(`/programs/:programId`), Sesión (`/session`), Resumen (`/summary`), Historial (`/history`), Progreso
(`/progress`) y Perfil (`/profile`).

## Datos y privacidad

- El historial de sesiones y series se guarda en IndexedDB, en el propio dispositivo.
- El perfil, las preferencias de equipo, el idioma y el progreso de programas se guardan en
  `localStorage` (`morningforge.v2.profile`, `morningforge.v2.equipment`,
  `morningforge.v2.locale` y `morningforge.v2.programs`).
- Dexie solo guarda IDs y valores de dominio. Los textos se resuelven al renderizar, así que cambiar
  de idioma no migra ni duplica datos. `programRef` vive solo en la sesión activa en memoria y nunca
  se escribe en Dexie.
- No hay cuentas, sincronización, analítica ni telemetría.
- Solo puede existir una sesión activa. Al arrancar, cualquier sesión que haya quedado abierta se
  marca como abandonada y no cuenta para el progreso.
- Cada serie se guarda en el momento en que se completa.
- La aplicación no realiza peticiones de red durante el entrenamiento, con dos excepciones
  opcionales: la comprobación de actualizaciones OTA (solo en la app Android, falla en silencio sin
  conexión) y la multimedia de técnica de YouTube. Si un ejercicio tiene un ID configurado y hay
  conexión, la app puede solicitar la miniatura a `img.youtube.com` y, al pulsar reproducir o "Abrir
  en YouTube", contenido de `www.youtube-nocookie.com` o `www.youtube.com`; no se envían datos
  propios de la aplicación. Sin conexión, o si falla la carga, se muestra la guía local. Los 46 IDs
  actuales están configurados y verificados con oEmbed (46/46 OK); sin conexión no se solicita video.

## Android

Requisitos: JDK 21 y Android SDK 37. El proyecto usa `applicationId` `com.morningforge.app`,
`minSdkVersion` 26 y `compileSdkVersion`/`targetSdkVersion` 37.

```bash
pnpm android:sync
pnpm exec cap open android
```

En Android Studio, compila con **Build > Build Bundle(s)/APK(s) > Build APK(s)**. El APK de
depuración queda en:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

Instalación en un dispositivo con depuración USB:

```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

El workflow `.github/workflows/build-apk.yml` compila el APK en GitHub Actions con Node 24, pnpm 11
y JDK 21. Se ejecuta en cada push a `master`/`main`, en tags `v*` y de forma manual. Publica una
release con el APK de depuración, el bundle web y el manifiesto de actualización.

El APK de CI está firmado con la clave de depuración: sirve para probar en dispositivos, no para
publicar en Google Play. Un APK de release requiere un keystore propio.

## Actualizaciones OTA

La capa web (JavaScript, CSS y fotos) puede actualizarse sin reinstalar el APK mediante
[`@capgo/capacitor-updater`](https://github.com/Cap-go/capacitor-updater). El primer APK sigue siendo
obligatorio: la OTA no añade código nativo ni permisos.

### Cómo funciona

1. Al arrancar, la app llama a `notifyAppReady()` para confirmar que el bundle actual es válido.
2. Si `VITE_UPDATE_URL` está configurada, consulta el manifiesto mediante el bridge nativo
   (`CapacitorHttp`). Los assets de GitHub Releases no envían cabeceras CORS, por lo que `fetch` no
   sirve en el WebView.
3. Si la versión remota es mayor que la local, descarga el ZIP y lo deja pendiente.
4. La actualización nunca se aplica sola: el usuario pulsa "Aplicar ahora" en el banner de Inicio o
   de Progreso. Si hay una sesión activa, la aplicación bloquea el reinicio para no perder el
   entrenamiento.
5. `CapacitorUpdater.set()` recarga la app con el bundle nuevo. El bundle anterior queda disponible
   como rollback.

### Manifiesto

`update.json` se publica junto al ZIP en la release:

```json
{
  "version": "1.0.0",
  "url": "https://github.com/<owner>/<repo>/releases/latest/download/dist.zip"
}
```

`version` debe ser semver y la URL debe usar HTTPS. El ZIP contiene el contenido de `dist/` en la
raíz, con `index.html` incluido.

### Publicar una actualización

1. Incrementa `version` en `package.json`.
2. Haz push a `master`/`main` o crea un tag `v*`.
3. El workflow empaqueta `dist.zip`, genera `update.json` y publica la release `v<version>`.

Si la versión no cambia, la release existente se reescribe y no se ofrece una actualización nueva.

### Límites

- Solo se actualiza la capa web. Los cambios en `android/`, plugins nativos o permisos requieren un
  APK nuevo.
- El ZIP no se firma ni se verifica con checksum; la confianza depende de HTTPS y del repositorio de
  releases.
- Se usa `releases/latest`: hay un único canal, la última release publicada.
- El bundle pendiente vive en memoria. Si se cierra la app antes de aplicarlo, se vuelve a descargar
  en el siguiente arranque.

## Pruebas

```bash
pnpm test
```

La suite usa Vitest con entorno jsdom, Testing Library y `fake-indexeddb` para probar la capa de
datos real. Cubre dominio, servicios, componentes y páginas. `pnpm build` ejecuta además
`tsc --noEmit`, por lo que una compilación correcta implica que los tipos pasan.

## Estructura del proyecto

```text
.
├── public/
│   └── exercises/            Fotos y diagramas de técnica por ejercicio
├── scripts/                  Herramientas de build (descarga de assets) y verificación manual de videos
├── src/
│   ├── components/           Componentes compartidos y primitivas de UI
│   │   ├── builder/          Constructor de entrenamientos
│   │   └── ui/               Botones, barras y diálogos
│   ├── data/                 Catálogo de ejercicios, videos opcionales, rutina base, programas y progreso
│   ├── db/                   Esquema Dexie y repositorios
│   ├── engine/               Lógica de dominio pura
│   ├── hooks/                Hooks de dispositivo (wake lock, estado online)
│   ├── i18n/                 Diccionarios es/en, LocaleProvider y useI18n
│   ├── pages/                Pantallas de ruta
│   └── services/             Casos de uso y servicios de aplicación
├── android/                  Proyecto nativo de Capacitor
├── capacitor.config.ts
├── vite.config.ts
└── package.json
```

## Alcance

La aplicación es deliberadamente acotada:

- Interfaz bilingüe español/inglés, español por defecto.
- Sin cuentas, nube, notas por sesión, pesos, RPE, notificaciones ni recordatorios.
- Sin idiomas distintos de español e inglés ni temas claros.
- Sin peticiones de red durante el uso normal, salvo la comprobación OTA descrita arriba y la
  multimedia opcional de YouTube (miniaturas y reproductor) cuando hay conexión y un ID configurado;
  los 46 IDs actuales están verificados con oEmbed y cualquier fallo cae a la guía local.

## Licencia

El código de MorningForge se distribuye bajo la licencia MIT. Consulta [`LICENSE`](LICENSE) para el
texto completo.

Copyright (c) 2026 Isai Abreu

## Atribución de terceros

Los datos y las fotos de técnica provienen de
[`yuhonas/free-exercise-db`](https://github.com/yuhonas/free-exercise-db), publicado bajo la
[Unlicense](https://github.com/yuhonas/free-exercise-db/blob/main/LICENSE.md). Los assets se
descargan en tiempo de build y se empaquetan con la aplicación. Los videos de técnica no se
empaquetan: son enlaces/embeds de YouTube que solo se solicitan si se configura un ID y hay conexión
(los 46 IDs actuales están configurados y verificados con oEmbed). Los 6 diagramas de banco son ilustraciones propias
de MorningForge.

Referencia visual consultada: [`Snouzy/workout-cool`](https://github.com/Snouzy/workout-cool),
MIT, Copyright (c) 2023 Mathias Bradiceanu. MorningForge usa una silueta SVG y un conjunto de iconos
propios; no se copiaron assets de ese proyecto. Si en el futuro se reutiliza código suyo, debe
conservarse el aviso MIT completo.
