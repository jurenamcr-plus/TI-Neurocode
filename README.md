# TI Neurocode · Aula TI

Módulos interactivos de hardware e infraestructura, hechos solo con HTML, CSS y JavaScript.

| Carpeta | Módulo |
|---|---|
| `index.html` | Pantalla principal: elige el módulo |
| `modulo1-componentes/` | Módulo 1: Componentes de la computadora |
| `placas-madre/` | Módulo 2: Placas madre, de cero a experto |
| `servidores-intro/` | Módulo 3: Servidores y Active Directory |

## Agregar el módulo 1

Copia tu página de componentes dentro de `modulo1-componentes/` con el nombre `index.html`
(reemplaza la página provisional). Para que tenga un botón de regreso, agrega este enlace en su menú:

```html
<a href="../index.html">← Volver al inicio</a>
```

## Publicar con GitHub Pages

1. Sube estos archivos a la rama `main` del repositorio.
2. En GitHub: **Settings → Pages**.
3. En *Source* elige **Deploy from a branch**, rama `main`, carpeta `/ (root)`, y pulsa **Save**.
4. En uno o dos minutos la página queda en `https://<tu-usuario>.github.io/<repositorio>/`.

El archivo `.nojekyll` le indica a GitHub que sirva los archivos tal cual, sin procesarlos.

## Probar en tu computadora

Abre `index.html` con doble clic, o, mejor, levanta un servidor local:

```bash
python3 -m http.server 8000
```

y entra a http://localhost:8000
