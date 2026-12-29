---
{"Tipo":["WS"],"dg-publish":true,"banner":"https://www.swissinfo.ch/content/wp-content/uploads/sites/13/2020/07/484d99a5fe6637d827e4f3cb428ea93a-200715_nuns2-data.jpg","permalink":"/cancionero/ws-s/ws-liturgia-de-las-horas/","dgPassFrontmatter":true,"dg-note-properties":{"Tipo":["WS"],"banner":"https://www.swissinfo.ch/content/wp-content/uploads/sites/13/2020/07/484d99a5fe6637d827e4f3cb428ea93a-200715_nuns2-data.jpg"}}
---


```base
filters:
  and:
    - Ámbito.toString().contains("LH")
views:
  - type: cards
    name: Todo
    order:
      - file.name
      - Ámbito
    sort:
      - property: file.name
        direction: ASC
  - type: cards
    name: 4 versos + amén
    filters:
      and:
        - note["N. Versos"].contains("4+1")
    order:
      - file.name
      - Ámbito
  - type: cards
    name: 4 versos
    filters:
      and:
        - note["N. Versos"].contains("4")
    order:
      - file.name
      - Ámbito
  - type: cards
    name: 2 versos
    filters:
      and:
        - note["N. Versos"].contains("2")
    order:
      - file.name
      - Ámbito
  - type: cards
    name: Benedictus
    filters:
      and:
        - Ámbito.toString().contains("Benedictus")
    order:
      - file.name
      - Ámbito
  - type: cards
    name: Magníficat
    filters:
      and:
        - Ámbito.toString().contains("Magníficat")
    order:
      - file.name
      - Ámbito

```
