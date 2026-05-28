# Proyecto: Herramientas para Gestoría / Asesoría Fiscal

## Qué es esto

Dos aplicaciones web (HTML standalone, sin dependencias de servidor) creadas para una
gestoría/asesoría fiscal en España. Funcionan abriendo el archivo directamente en el navegador.
El objetivo ahora es empaquetarlas como aplicación de escritorio (Electron) y mantenerlas
versionadas con Git.

---

## Las dos herramientas

### 1. IRPF_2025_Pro.html — Comunicador de resultado de la Renta
Genera una "tarjeta" visual para enviar al cliente (por WhatsApp) con el resultado de su
declaración de la renta.

Características:
- Declaración individual o conjunta (titular + cónyuge, cada uno con su nombre y DNI claramente separados).
- Tipo de resultado: a pagar / a devolver / sin cuota.
- Parser inteligente de importes en formato español (acepta "1.156,80", "-1.156,80", "1156.80").
  Si el importe es negativo, detecta automáticamente que es "a devolver".
- Pago fraccionado 60/40 con fechas oficiales AEAT (1 jul. 2026 y 5 nov. 2026).
- Campo de nota adicional con preset automático: al elegir "a devolver" se rellena con el aviso
  oficial de la AEAT sobre el plazo de devolución y verificación del IBAN.
- Título y ejercicio editables (para reutilizar en años siguientes).
- Pestaña de Diseño: fuente, tamaños (nombre/importe/cuerpo), colores por elemento, color de cabecera.
- Datos de la gestoría configurables (aparecen en el pie).
- Exportar: JPG, copiar imagen al portapapeles (PNG), y PDF.

### 2. Honorarios_Gestoria_Pro.html — Generador de notas de cargo / presupuestos
Genera notas de cargo, presupuestos y facturas con un catálogo de servicios fiscales.

Características:
- Tipos de documento: nota de cargo (por defecto), presupuesto, factura, proforma.
- Número de documento automático con formato AÑO/NNNN (apariencia correlativa).
- Catálogo de ~33 servicios fiscales organizados en 5 categorías: IRPF/Renta,
  Obligaciones periódicas, Contabilidad y gestión, Altas y censos, Procedimientos AEAT.
  Nomenclatura profesional con modelos entre paréntesis (ej: "Autoliquidación trimestral de IVA (modelo 303)").
- Filtros por campaña (chips) + buscador para trabajar solo con un grupo de servicios.
- Cada servicio: casilla (se marca clicando en el nombre), cantidad y precio editable.
- Servicios personalizados que el usuario puede añadir.
- Descuento con botones rápidos: 1.er año 25%, 2.º año 15%, Limpiar.
- IVA configurable (por defecto sin IVA, documento informativo).
- Campo de cargo/fecha de texto libre con sugerencias rápidas (ej: "Primera quincena de junio").
- Pestaña de Diseño: fuente, tamaños, colores, textos de etiquetas personalizables.
- Datos de la gestoría configurables (aparecen en el pie).
- Exportar: JPG, copiar imagen al portapapeles, y PDF.

---

## Decisiones técnicas importantes

- **Persistencia:** ambas usan `localStorage` del navegador para guardar la configuración
  (datos de la gestoría, diseño, catálogo de servicios con precios editados). NO se guardan
  los datos del cliente concreto (nombre, DNI, importe), para empezar limpio en cada uso.
  Esto significa que la configuración es POR ORDENADOR: cada equipo de la asesoría se configura
  una vez y se queda guardado ahí.

- **Exportación de imagen:** usan la librería html2canvas (cargada por CDN). Al exportar/copiar,
  la tarjeta se captura como rectángulo plano con fondo blanco (se le quita temporalmente el
  borde redondeado) para que no salgan esquinas raras al pegar en WhatsApp.

- **Estética:** interfaz de configuración en tema oscuro; la tarjeta/documento resultante en
  tema claro (fondo blanco, cabecera de color). Tipografía limpia, formato español para números
  (1.234,56 €) y fechas.

---

## Objetivos con Claude Code

1. Inicializar Git y versionar el proyecto desde el estado actual.
2. Empaquetar ambas herramientas como una sola app de escritorio con Electron:
   una ventana con menú/navegación lateral para cambiar entre "Resultado IRPF" y "Honorarios".
3. Generar el instalador .exe para Windows, para repartir a los ordenadores de la asesoría.
4. A futuro: seguir añadiendo mejoras manteniendo el versionado.

## Notas
- El usuario (Ricardo) no es programador, así que conviene explicar los pasos con claridad
  y ejecutar los comandos por él.
- El idioma de la app y de la comunicación es español (España).
- Los precios de los servicios son orientativos de mercado; el usuario los ajusta a su zona.
