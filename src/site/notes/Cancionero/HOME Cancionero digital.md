---
{"dg-publish":true,"dg-home":true,"cssclasses":["wide-page"],"permalink":"/cancionero/home-cancionero-digital/","tags":["gardenEntry"],"dgPassFrontmatter":true,"dg-note-properties":{"cssclasses":["wide-page"]}}
---

## Cantos

```base
filters:
  and:
    - file.inFolder("Cancionero/Cantos")
    - Tipo.containsAny("Contenido/Audio/Música/Canción")
views:
  - type: cards
    name: Todos los cantos
    order:
      - file.name
      - Autor
  - type: table
    name: Todo 2
    order:
      - file.name
      - Autor
      - Tiempo-Litúrgico
      - Ámbito
  - type: cards
    name: Navidad
    filters:
      and:
        - note["Tiempo-Litúrgico"].contains("Navidad")
    order:
      - file.name
      - Autor

```


## Cancioneros
```base
filters:
  and:
    - Tipo.containsAny("Cancionero")
views:
  - type: table
    name: Vista
    order:
      - file.name
      - Ámbito
      - Ciclo
      - Tiempo-Litúrgico
      - N. Semana
      - Día-Semana
      - Fecha
    columnSize:
      note.N. Semana: 106

```
