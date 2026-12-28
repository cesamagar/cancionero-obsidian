---
{"Tipo":["WS"],"dg-publish":true,"permalink":"/cancionero/ws-s/ws-cancioneros/","dgPassFrontmatter":true,"dg-note-properties":{"Tipo":["WS"]}}
---

```base
filters:
  and:
    - Tipo.containsAny("Cancionero")
views:
  - type: cards
    name: Vista
    order:
      - file.name
      - Ciclo
      - Tiempo-Litúrgico
      - N. Semana
      - Día-Semana
    cardSize: 800
    imageAspectRatio: 1.1

```
