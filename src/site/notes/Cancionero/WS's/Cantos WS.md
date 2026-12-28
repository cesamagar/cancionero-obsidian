---
{"Tipo":["WS"],"cssclasses":["wide-page"],"dg-publish":true,"banner":"https://i0.wp.com/medievalbooks.nl/wp-content/uploads/2013/11/scriptorium.jpg?fit=1200%2C529&ssl=1","permalink":"/cancionero/ws-s/cantos-ws/","dgPassFrontmatter":true,"dg-note-properties":{"Tipo":["WS"],"cssclasses":["wide-page"],"banner":"https://i0.wp.com/medievalbooks.nl/wp-content/uploads/2013/11/scriptorium.jpg?fit=1200%2C529&ssl=1"}}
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

