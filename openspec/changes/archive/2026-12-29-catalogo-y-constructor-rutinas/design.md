# Diseño

## Contexto

VIGOR comparte el mismo catálogo entre web y Capacitor. Las rutinas previas se hidratan desde `routines.data` y el alcance de Dúo permite leer las rutinas de una pareja activa.

## Decisiones

- Los ejercicios base tienen IDs estables, alias e imágenes locales. Las plantillas se clonan antes de editarse.
- Los bloques de rutina guardan el nombre y el ID del ejercicio. Los registros nuevos guardan snapshots en `training_history.exercise_snapshots` para conservar la identidad después de reordenar o borrar ejercicios.
- El constructor usa el JSONB de rutinas para guardar días y bloques. La baja lógica en `routines.deleted_at` evita que una sincronización atrasada restaure la rutina.
- Los tres adaptadores HTTP comparten la validación y el alcance del CRUD. Supabase aplica RLS y los cambios se escriben con el JWT del titular.

## Migración

Aplicar `20261229_catalogo_y_constructor.sql` sobre la base de autenticación antes de publicar el frontend. Si hace falta volver a desplegar la versión anterior, conservar los cambios aditivos de la base para preservar las rutinas y el historial.
