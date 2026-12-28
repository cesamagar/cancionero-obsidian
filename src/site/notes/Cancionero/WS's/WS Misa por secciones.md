---
{"Tipo":["WS"],"cssclasses":["wide-page"],"dg-publish":true,"banner":"https://images.unsplash.com/photo-1551759138-3a1d9214d973?q=80&w=1470&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D","permalink":"/cancionero/ws-s/ws-misa-por-secciones/","dgPassFrontmatter":true,"dg-note-properties":{"Tipo":["WS"],"cssclasses":["wide-page"],"banner":"https://images.unsplash.com/photo-1551759138-3a1d9214d973?q=80&w=1470&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"}}
---


```base
filters:
  and:
    - Tipo.toString().contains("Canción")
    - Ámbito.toString().contains("Misa")
views:
  - type: cards
    name: Entrada
    filters:
      and:
        - Ámbito.toString().contains("Misa/Entrada")
    order:
      - file.name
      - Autor
  - type: cards
    name: Gloria
    filters:
      and:
        - Ámbito.toString().contains("Misa/Gloria")
    order:
      - file.name
      - Autor
      - Ámbito
  - type: cards
    name: Aleluya
    filters:
      and:
        - Ámbito.toString().contains("Misa/Aleluya")
    order:
      - file.name
      - Autor
  - type: cards
    name: Aclam. Evangelio
    filters:
      and:
        - Ámbito.toString().contains("Misa/Aclamación-Evangelio")
    order:
      - file.name
      - Autor
  - type: cards
    name: Ofertorio
    filters:
      and:
        - Ámbito.toString().contains("Misa/Ofertorio")
    order:
      - file.name
      - Autor
  - type: cards
    name: Santo
    filters:
      and:
        - Ámbito.toString().contains("Misa/Santo")
    order:
      - file.name
      - Autor
  - type: cards
    name: Cordero
    filters:
      and:
        - Ámbito.toString().contains("Misa/Cordero")
    order:
      - file.name
      - Autor
  - type: cards
    name: Comunión
    filters:
      and:
        - Ámbito.toString().contains("Misa/Comunión")
    order:
      - file.name
      - Autor
  - type: cards
    name: Salida
    filters:
      and:
        - Ámbito.toString().contains("Misa/Salida")
    order:
      - file.name
      - Autor
  - type: cards
    name: Todo
    order:
      - file.name
      - Autor
      - Ámbito

```
