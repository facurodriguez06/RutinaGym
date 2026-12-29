## Alcance

Agregar un catálogo local con IDs estables, ejercicios privados y un constructor compatible con rutinas existentes. La Fase 4 podrá consumir los metadatos del catálogo.

La base real es 285bdcb. Hay 38 imágenes locales y las rutinas guardan sus días y ejercicios en routines.data (JSONB). La migración de ejercicios es independiente del vínculo Dúo.

Quedan fuera el generador IA, las aplicaciones nativas y el despliegue. Para revertir, volver al bundle anterior y conservar la tabla privada y el JSON publicado.
