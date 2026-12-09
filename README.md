# MorningForge

[![Build Android APK](https://github.com/iabreuIjam99/rutinapersonal/actions/workflows/build-apk.yml/badge.svg)](https://github.com/iabreuIjam99/rutinapersonal/actions/workflows/build-apk.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

MorningForge es una aplicación personal de entrenamiento matutino, mobile-first y diseñada para
funcionar sin conexión. Incluye una rutina rápida de siete ejercicios y un constructor de
entrenamientos en tres pasos que adapta el plan al equipo y a los grupos musculares disponibles.

La aplicación guía cada sesión serie a serie, registra el progreso en el dispositivo y avanza por
tres fases de entrenamiento según el número de sesiones completadas. No hay cuentas, nube,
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
- **Catálogo local de 40 ejercicios**: músculos primarios y secundarios, requisitos de equipo y
  objetivos para cada fase.
- **Flujo de sesión guiado**: serie actual, descanso con cuenta atrás y resumen final.
- **Progresión por fases**: Adaptación, Progresión e Intensidad; cada ocho sesiones completadas se
  avanza de fase.
- **Historial y progreso**: sesiones completadas, racha de días, distribución por fase y estado de
  cada bloque.
- **Técnica integrada**: fotos y explicación de cada ejercicio en un panel que no interrumpe la
  sesión.
- **Diseño táctil y accesible**: modo oscuro, objetivos de toque amplios, estados accesibles y
  respeto por `prefers-reduced-motion`.
- **Offline de extremo a extremo**: todo el contenido, incluidas las fotos de técnica, viaja dentro
  de la aplicación. La única consulta de red es la comprobación opcional de actualizaciones en
  Android.

## Stack

| Capa | Tecnología |
|---|---|
| Interfaz | React 19, TypeScript, Tailwind CSS v4 |
| Build | Vite 8 |
| Persistencia | Dexie.js sobre IndexedDB (solo local) |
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

Equipo disponible: peso corporal, mancuernas, kettlebell, tabla de flexiones, rueda abdominal, barra
y banda elástica. Grupos musculares: pecho, espalda, hombros, bíceps, tríceps, core, cuádriceps y
cadena posterior (isquiotibiales y glúteos).

## Arquitectura

La aplicación separa dominio, datos, servicios y presentación. La regla de dependencias es:

```text
pages -> services -> engine / db
```

- `src/engine/` contiene lógica de dominio pura: fases, planes, duraciones, progreso y equilibrio
  del constructor. No importa React ni Dexie.
- `src/db/` define el esquema Dexie y las operaciones de datos.
- `src/services/` orquesta casos de uso: sesión, registro de series, preferencias y actualizaciones.
- `src/pages/` compone las pantallas y llama a los servicios.
- `src/components/` reúne componentes compartidos, primitivas de interfaz y el constructor.
- `src/data/` contiene el catálogo curado de ejercicios y la definición de la rutina base.

Las rutas se resuelven con `HashRouter`: Hoy (`/`), Sesión (`/session`), Resumen (`/summary`),
Historial (`/history`) y Progreso (`/progress`).

## Datos y privacidad

- Toda la información se guarda en IndexedDB, en el propio dispositivo.
- Las preferencias de equipo se guardan en `localStorage`.
- No hay cuentas, sincronización, analítica ni telemetría.
- Solo puede existir una sesión activa. Al arrancar, cualquier sesión que haya quedado abierta se
  marca como abandonada y no cuenta para el progreso.
- Cada serie se guarda en el momento en que se completa.
- La aplicación no realiza peticiones de red durante el entrenamiento. La comprobación de
  actualizaciones es opcional, solo se ejecuta en la app Android y falla en silencio sin conexión.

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
  "version": "0.2.0",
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
│   └── exercises/            Pares de fotos de técnica por ejercicio
├── scripts/                  Herramientas de build (descarga de assets)
├── src/
│   ├── components/           Componentes compartidos y primitivas de UI
│   │   ├── builder/          Constructor de entrenamientos
│   │   └── ui/               Botones, barras y diálogos
│   ├── data/                 Catálogo de ejercicios y rutina base
│   ├── db/                   Esquema Dexie y repositorios
│   ├── engine/               Lógica de dominio pura
│   ├── pages/                Pantallas de ruta
│   └── services/             Casos de uso y servicios de aplicación
├── android/                  Proyecto nativo de Capacitor
├── capacitor.config.ts
├── vite.config.ts
└── package.json
```

## Alcance

La aplicación es deliberadamente acotada:

- Interfaz solo en español.
- Sin cuentas, nube, notas por sesión, pesos, RPE, notificaciones ni recordatorios.
- Sin internacionalización ni temas claros.
- Sin peticiones de red durante el uso normal, salvo la comprobación OTA descrita arriba.

## Licencia

El código de MorningForge se distribuye bajo la licencia MIT. Consulta [`LICENSE`](LICENSE) para el
texto completo.

Copyright (c) 2026 Isai Abreu

## Atribución de terceros

Los datos y las fotos de técnica provienen de
[`yuhonas/free-exercise-db`](https://github.com/yuhonas/free-exercise-db), publicado bajo la
[Unlicense](https://github.com/yuhonas/free-exercise-db/blob/main/LICENSE.md). Los assets se
descargan en tiempo de build y se empaquetan con la aplicación; el runtime nunca los solicita por
red.

Referencia visual consultada: [`Snouzy/workout-cool`](https://github.com/Snouzy/workout-cool),
MIT, Copyright (c) 2023 Mathias Bradiceanu. MorningForge usa una silueta SVG y un conjunto de iconos
propios; no se copiaron assets de ese proyecto. Si en el futuro se reutiliza código suyo, debe
conservarse el aviso MIT completo.
