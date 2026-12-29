---
{"Tipo":["WS"],"cssclasses":null,"dg-publish":true,"banner":"https://adoremus.org/wp-content/uploads/2021/09/20210928-%E2%80%93-Ksie%CC%A8ga-_-XIV-wieczna-ksie%CC%A8ga-liturgiczna-muzeum-klasztoru-ka%E2%80%A6-_-Flickr.jpg","permalink":"/cancionero/ws-s/ws-cancioneros/","dgPassFrontmatter":true,"dg-note-properties":{"Tipo":["WS"],"cssclasses":null,"banner":"https://adoremus.org/wp-content/uploads/2021/09/20210928-%E2%80%93-Ksie%CC%A8ga-_-XIV-wieczna-ksie%CC%A8ga-liturgiczna-muzeum-klasztoru-ka%E2%80%A6-_-Flickr.jpg"}}
---


```base
filters:
  and:
    - Tipo.containsAny("Cancionero")
views:
  - type: cards
    name: Todos
    order:
      - file.name
      - Ciclo
      - Tiempo-Litúrgico
      - N. Semana
      - Día-Semana
      - Lugar-uso
    sort:
      - property: Tiempo-Litúrgico
        direction: ASC
      - property: N. Semana
        direction: ASC
      - property: Día-Semana
        direction: ASC
      - property: Ciclo
        direction: ASC
      - property: Lugar-uso
        direction: ASC
    cardSize: 280
    imageAspectRatio: 1.1

```
