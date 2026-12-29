# catalog Specification

## Purpose

Definir el catálogo de ejercicios de VIGOR, las plantillas y la edición de rutinas propias.

## Requirements

### Requirement: Catálogo estable
El catálogo MUST incluir las 38 imágenes locales, admitir búsqueda normalizada y ofrecer cuatro plantillas clonables.

#### Scenario: Aplicar una plantilla
- **WHEN** el usuario confirma la aplicación
- **THEN** se crea una rutina propia editable con IDs y nombres de ejercicio.

### Requirement: Ejercicios privados
Las tres plataformas MUST validar identidad y propiedad en cada operación. La tabla SHALL aplicar RLS por propietario.

#### Scenario: Acceso desde Dúo
- **WHEN** la pareja intenta modificar un ejercicio ajeno
- **THEN** la operación se rechaza y se conservan los snapshots de la rutina.

### Requirement: Constructor compatible
El constructor MUST editar rutinas, días y bloques propios y guardar los metadatos nuevos junto con campos existentes.

#### Scenario: Cargar una rutina previa
- **WHEN** un ejercicio carece de ID
- **THEN** se usa el nombre previo para resolver el catálogo si corresponde.
