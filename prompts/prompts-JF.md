# 🧪 Pruebas con Cypress

> Resumen de los prompts utilizados para generar pruebas E2E en Cypress.

---

- 🛠️ **Herramienta:** Github Copilot
- 🤖 **Modelo:** Claude Sonnet 3.5

---

### 📝 PROMPT 1

Actúa como un experto en pruebas end-to-end con Cypress para una aplicación web. Revisa el backend y frontend del proyecto que corresponde a un sistema LTI para estar en contexto del código y funcionalidades ya desarrolladas. Necesito que escribas un caso de prueba para la funcionalidad de la página `positions` del proyecto en la carpeta `/cypress`.

El flujo de prueba debe ser el siguiente:
1. Visitar la página Dashboard o inicial.
2. Presiona el botón "Ir a Posiciones", en esta se muestra las posiciones disponibles en nuestro LTI.
3. Verificar que el usuario es redirigido a `/positions`.
4. Validar la información de la página:
    1. Cada posición es presentada en un cuadro.
    2. Por cada posición debe presentarse correctamente su información:
        - `a.` título del puesto, campo `title` de tabla `Position`
        - `b.` manager, campo `contactInfo` de tabla `Position`
        - `c.` deadline, campo `applicationDeadline` de tabla `Position`
        - `d.` status, campo `status` de tabla `Position`
        - `e.` botón "Ver proceso"
        - `f.` botón "Editar"

---

### 📝 PROMPT 2

Tengo problema con esta validación de fecha:
```javascript
cy.wrap($card).find('.card-text')
  .should('contain', 'Deadline:')
  .and('match', /Deadline: \d{2}\/\d{2}\/\d{4}/);
```
En la página si está con el formato correcto, por ejemplo "Deadline: 30/12/2024".

---

### 📝 PROMPT 3

Continuando con la definición de pruebas en Cypress. Ahora continua con las pruebas en la página Posiciones, `/positions`.
1. Por cada posición, presiona el botón "Ver proceso".
2. Verificar que el usuario es redirigido a la página `/positions/{id}`.
3. Validar la información de la página:
    - La página es un tablero KanBan, donde se muestra cada etapa de entrevista del puesto como un cuadro.
    - Por cada etapa debe presentarse correctamente su información:
        - `a.` nombre de la etapa, campo `name` de tabla `InterviewStep` del puesto relacionado
        - `b.` por cada etapa debe mostrarse sus candidatos, campo `firstName` + `lastName` de tabla `Candidate`, de la etapa relacionada
        - `c.` por cada candidato debe mostrarse un círculo de rating, correspondiente al campo `score` de la tabla `Interview`, relacionada a la etapa y puesto

---

### 📝 PROMPT 4

La prueba agregada está mal, porque no existe el elemento `.kanban-board`.

---

### 📝 PROMPT 5

En la página Posiciones, de un puesto determinado `/positions/{id}`, genera un nuevo caso de prueba E2E:
1. Aplica el arrastre de una tarjeta de candidato de una columna a otra, hacia una etapa adelante y hacia atrás.
2. Verifica que la tarjeta del candidato se mueve a la nueva columna.
3. Verifica que la fase del candidato se actualiza correctamente en el backend mediante el endpoint `PUT /candidate/{id}`.

---

### 📝 PROMPT 6

Revisa el código y estilo de las páginas, ya que los selectores utilizados no son correctos.

---

### 📝 PROMPT 7

Tengo este error al ejecutar `npx cypress run`:
```bash
CypressError: Timed out retrying after 4000ms: `cy.trigger()` failed because this element:

          `<div class="card-title h5">John Doe</div>`

          has CSS `pointer-events: none`, inherited from this element:

`<div data-rbd-draggable-context-id="0" ... style="... pointer-events: none;">...</div>`

          `pointer-events: none` prevents user mouse interaction.

          Fix this problem, or use {force: true} to disable error checking.
```

---

### 📝 PROMPT 8

Tengo este error:
```bash
1) Positions Page
       should allow dragging candidates between columns and update backend:
     CypressError: `cy.focus()` can only be called on a valid focusable element. Your subject is a: `<div class="card-title h5">John Doe</div>`

https://on.cypress.io/focus
```

---

### 📝 PROMPT 9

Tengo este error:
```bash
1) Positions Page
       should allow dragging candidates between columns and update backend:
     AssertionError: Timed out retrying after 4000ms: Expected to find element: `[data-rbd-draggable-id="1"]`, but never found it. Queried from:

              > cy.get(@targetColumn)
```

---

### 📝 PROMPT 10

Otro error:
```bash
1) Positions Page
       should allow dragging candidates between columns and update backend:
     CypressError: `cy.trigger()` can only be called on a single element. Your subject contained 2 elements.

https://on.cypress.io/trigger
```

---

### 📝 PROMPT 11 
*(Nota: El archivo original tenía dos "PROMPT 10", se ha corregido a 11)*

Tengo este error, los problemas son con los selectores, una y otra vez, podríamos modificar el frontend para que el selector sea más exacto y así mejorar la prueba:
```bash
1) Positions Page
       should allow dragging candidates between columns and update backend:
     AssertionError: Timed out retrying after 4000ms: Expected to find element: `[data-rbd-draggable-id]`, but never found it. Queried from:

              > cy.get(@targetColumn)
```

---

### 📝 PROMPT 12

Te coloco el html de un cuadro de candidato que puede arrastrarse, verifica como se visualiza en el navegador.
```html
<div data-rbd-draggable-context-id="0" data-rbd-draggable-id="1" tabindex="0" role="button" aria-describedby="rbd-hidden-text-0-hidden-text-0" data-rbd-drag-handle-draggable-id="1" data-rbd-drag-handle-context-id="0" draggable="false" data-testid="candidate-card-1" data-candidate-id="1" data-candidate-name="John Doe" class="mb-2 card">
    <div class="card-body">
        <div class="card-title h5">John Doe</div>
        <div>
            <span role="img" aria-label="rating">🟢</span>
            <span role="img" aria-label="rating">🟢</span>
            <span role="img" aria-label="rating">🟢</span>
            <span role="img" aria-label="rating">🟢</span>
            <span role="img" aria-label="rating">🟢</span>
        </div>
    </div>
</div>
```
Aplica las correcciones necesarias, porque tengo este error con la prueba de arrastrar:
```bash
1) Positions Page
       should allow dragging candidates between columns and update backend:
     AssertionError: Timed out retrying after 4000ms: Expected to find content: 'John Doe' within the element: <div.mb-4.card> and with the selector: '.card-title' but never did.
```

---

### 📝 PROMPT 13
*(Nota: El archivo original tenía este prompt sin numerar, se ha corregido a 13)*

Tengo el error:
```bash
1) Positions Page
       should allow dragging candidates between columns and update backend:
     AssertionError: Timed out retrying after 4000ms: Expected to find element: `[data-testid="candidate-card-1"]`, but never found it.
```
Verifica que la prueba sea en el enlace como `http://localhost:3000/positions/1` y que sea después de la ejecución del API `http://localhost:3010/positions/1/candidates`.
