---
{"dg-publish":true,"permalink":"/cancionero/cantos-ws/","dgPassFrontmatter":true,"dg-note-properties":{}}
---


```base
filters:
  and:
    - Tipo.containsAny("Contenido/Audio/Música/Canción")
    - file.path.contains("Cancionero")
views:
  - type: cards
    name: Todos
    order:
      - file.name
      - Autor
  - type: cards
    name: Por secciones de misa
    groupBy:
      property: Ámbito
      direction: ASC
    order:
      - file.name
      - Autor

```

