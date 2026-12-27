---
{"dg-publish":true,"dg-home":true,"cssclasses":["wide-page"],"permalink":"/cancionero/cancionero-digital/","tags":["gardenEntry"],"dgPassFrontmatter":true,"dg-note-properties":{"cssclasses":["wide-page"]}}
---


```base
filters:
  and:
    - Tipo.containsAny("Contenido/Audio/Música/Canción")
views:
  - type: cards
    name: Todo
    order:
      - file.name
      - Autor
  - type: cards
    name: Navidad
    filters:
      and:
        - note["Tiempo-Litúrgico"].contains("Navidad")
    order:
      - file.name
      - Autor

```

