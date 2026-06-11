# Guía de mantenimiento — notas asesoria

App de escritorio para Windows con dos herramientas de gestoría (Resultado IRPF y Honorarios)
que generan avisos para el cliente. Hecha con Electron.

- **Carpeta del proyecto:** `~/Downloads/programa asesoria` (este es el "código fuente").
- **Versionado:** git local (cada cambio es un commit). Historial: `git log --oneline`.
- **Releases / actualizaciones:** GitHub → `https://github.com/Soakkk/notas-asesoria-releases`
- **Versión actual:** ver `"version"` en `package.json`.

---

## Para retomar el trabajo con Claude Code
Abre Claude Code (mejor desde tu carpeta de usuario) y di algo como:
> "Seguimos con el proyecto *notas asesoria* (carpeta ~/Downloads/programa asesoria). Quiero añadir …"

Claude lee el código de la carpeta y continúa. No se pierde nada al cerrar el chat.

---

## Probar la app en el Mac
```
cd ~/Downloads/"programa asesoria"
npm start
```

## Generar el instalador .exe (sin publicar)
```
cd ~/Downloads/"programa asesoria"
npm_config_cache=/tmp/npmcache-asesoria npx electron-builder --win nsis --x64
```
El instalador queda en `dist/notas asesoria Setup X.Y.Z.exe`.

---

## Publicar una ACTUALIZACIÓN (para que los PC se actualicen solos)
Requisito: estar identificado una vez con GitHub CLI → `gh auth login` (web). Comprobar: `gh auth status`.

1. Subir el número de versión en `package.json` (ej. `1.9.0` → `1.10.0`).
   El pie de la app la muestra solo (la lee de la propia app); ya no hay que tocar `shell.html`.
2. Compilar y publicar (usa tu sesión de `gh`, sin pegar tokens):
   ```
   cd ~/Downloads/"programa asesoria"
   GH_TOKEN=$(gh auth token) npm_config_cache=/tmp/npmcache-asesoria npx electron-builder --win nsis --x64 --publish always
   ```
   La release sale **directa** (no como borrador), porque `package.json` tiene `publish.releaseType: "release"`.

A partir de ahí, cada PC con la versión 1.3.0 o superior detectará la actualización al abrir el
programa, la descargará sola y ofrecerá *Reiniciar ahora / Más tarde*.

> Nota: el repo `notas-asesoria-releases` debe tener al menos 1 archivo (tiene un README) para
> que GitHub pueda crear la etiqueta de versión. No hace falta tocarlo más.

---

## Icono de la app
El icono (recibo con distintivo €) se genera con `build/generar_icono.py` (Pillow):
produce `build/icon.ico` (el del .exe y los accesos directos) y `logo.png` (el del
menú lateral). Si se quiere cambiar el diseño, editar ese script y volver a ejecutarlo.

## Pendiente / hoja de ruta (ideas)
- Logo de la gestoría en la cabecera del aviso.
- Plantillas guardables ("Renta a devolver", "Trimestre IVA", …).
- Historial de avisos generados.
- Numeración correlativa real en Honorarios.
- (Firmar el instalador con certificado para quitar el aviso azul de Windows — opcional, de pago.)

## Hecho hasta v1.3.0
- Aviso unificado en ambas herramientas (cabecera de marca centrada + caja destinatario + pie).
- Exportación por captura nativa (imagen idéntica a la vista previa; PNG/JPG/PDF) — sin texto cortado.
- Estética de programa: menú lateral, barra de estado, atajos (Ctrl+Shift+C / Ctrl+S / Ctrl+P).
- Validación de IBAN / DNI / NIF-CIF (avisos suaves).
- Copia de seguridad / restaurar configuración (menú lateral).
- Auto-actualización vía GitHub Releases.
