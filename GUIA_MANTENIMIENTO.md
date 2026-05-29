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
1. Subir el número de versión en `package.json` (ej. `1.3.0` → `1.4.0`) y en el pie de `shell.html`.
2. Generar un **token** en GitHub (caduca / se borra después):
   avatar → Settings → Developer settings → Personal access tokens → **Tokens (classic)**
   → Generate new token (classic) → marcar **repo** → copiar `ghp_...`.
3. Compilar y publicar:
   ```
   cd ~/Downloads/"programa asesoria"
   GH_TOKEN=ghp_TU_TOKEN npm_config_cache=/tmp/npmcache-asesoria npx electron-builder --win nsis --x64 --publish always
   ```
4. **Publicar el borrador:** electron-builder crea la release como *borrador*. Entra en
   `https://github.com/Soakkk/notas-asesoria-releases/releases`, edita la release y pulsa
   **Publish release** (marca *Set as the latest release*).
5. **Borra el token** en GitHub cuando termines.

A partir de ahí, cada PC con la versión 1.3.0 o superior detectará la actualización al abrir el
programa, la descargará sola y ofrecerá *Reiniciar ahora / Más tarde*.

> Nota: el repo `notas-asesoria-releases` debe tener al menos 1 archivo (tiene un README) para
> que GitHub pueda crear la etiqueta de versión. No hace falta tocarlo más.

---

## Pendiente / hoja de ruta (ideas)
- Logo de la gestoría en la cabecera del aviso + icono propio del .exe.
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
