# Notas Asesoría

Aplicación de escritorio para preparar avisos de resultados de IRPF y documentos de honorarios de forma rápida, uniforme y lista para compartir con clientes.

## Uso

- **Resultado IRPF:** complete los datos, revise la vista previa y copie o exporte el aviso.
- **Honorarios:** seleccione cliente, servicios y tipo de documento; el total se calcula automáticamente.
- **Catálogo adaptable:** edite nombres internos, textos para el cliente, categorías y tarifas habituales sin afectar al precio puntual de un aviso.
- **Trabajo rápido:** use plantillas, conceptos frecuentes aprendidos automáticamente y edición puntual de líneas, orden y descuentos.
- **Configuración:** los datos de la gestoría y el diseño se conservan entre sesiones y pueden guardarse en una copia de seguridad.

La aplicación busca actualizaciones al arrancar, las descarga automáticamente y ofrece reiniciar para instalarlas.

## Desarrollo

```bash
npm ci
npm test
npm start
```

La prueba de regresión comprueba que los avisos finales de IRPF y Honorarios no cambian accidentalmente al modificar la interfaz de trabajo.
