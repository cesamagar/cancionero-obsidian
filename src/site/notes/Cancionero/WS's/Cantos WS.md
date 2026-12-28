---
{"Tipo":["WS"],"dg-publish":true,"permalink":"/cancionero/ws-s/cantos-ws/","dgPassFrontmatter":true,"dg-note-properties":{"Tipo":["WS"]}}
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
      - Ámbito

```

