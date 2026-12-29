## Implementación y verificación

- [x] 1. Incorporar catálogo y validación en catalog-core.js. Las pruebas de inventario, alias, plantillas y límites viven en tests/catalog-core.test.js.
- [x] 2. Empaquetar los módulos en build.js y precargar la caché v34 en sw.js. Verificar www y la exclusión de API en tests/sw-cache.test.js.
- [x] 3. Agregar ejercicios privados, snapshots y bajas persistentes en supabase/migrations/20261229_catalogo_y_constructor.sql. Aplicar dos veces y verificar permisos, cupo y bajas en PostgreSQL local.
- [x] 4. Implementar CRUD y estado en api/, functions/api/ y server.js. Verificar autenticación, propiedad, snapshots y paridad en tests/catalog-endpoints.test.js.
- [x] 5. Integrar biblioteca, plantillas y editor en routine-builder.js, index.html, script.js y styles.css. Verificar operaciones y compatibilidad en tests/routine-builder.test.js y en Chromium móvil.
- [x] 6. Documentar el contrato y la migración en docs/catalog-setup.md. Verificar OpenSpec, ejecutar npm test y npm run build, y revisar el diff local.
