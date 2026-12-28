---
{"dg-publish":true,"permalink":"/cancionero/cantos-ws/","dgPassFrontmatter":true,"dg-note-properties":{}}
---


```base
filters:
  and:
    - Tipo.containsAny("Contenido/Audio/Música/Canción")
    - file.path.contains("Cancionero")
views:
  - type: table
    name: Vista

```

