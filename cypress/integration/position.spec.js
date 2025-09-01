describe('Positions Page', () => {
  beforeEach(() => {
    // Visit the dashboard page before each test
    cy.visit('http://localhost:3000');
  });

  it('should navigate to positions page and validate its content', () => {
    // Click on the "Ir a Posiciones" button
    cy.contains('Ir a Posiciones').click();

    // Verify URL changed to positions page
    cy.url().should('include', '/positions');

    // Verify position cards are displayed
    cy.get('.card').should('exist');

    // For each position card, verify the required information
    cy.get('.card').each(($card) => {
      // Verify title exists
      cy.wrap($card).find('.card-title').should('exist').and('not.be.empty');

      // Verify manager information
      cy.wrap($card).find('.card-text')
        .should('contain', 'Manager:');

      // Verify deadline information
      cy.wrap($card).find('.card-text:contains("Deadline:")')
        .should('be.visible')
        .and(($el) => {
          // Extrae solo el texto de la fecha, ej: "25/12/2024"
          const text = $el.text();
          const dateString = text.replace('Deadline:', '').trim();

          // 1. Verifica el formato DD/MM/YYYY
          expect(dateString).to.match(/^\d{2}\/\d{2}\/\d{4}$/);

          // 2. Valida que sea una fecha real
          const [day, month, year] = dateString.split('/').map(Number);
          const date = new Date(year, month - 1, day); // El mes en JS Date es 0-indexed
          expect(date.getFullYear()).to.equal(year);
          expect(date.getMonth()).to.equal(month - 1);
        });

      // Verify status badge exists and has appropriate class
      cy.wrap($card).find('.badge')
        .should('exist')
        .and('have.class', 'badge')
        .and('be.visible')
        .and('satisfy', ($el) => {
          const text = $el.text().trim();
          return ['Open', 'Contratado', 'Cerrado', 'Borrador'].includes(text);
        });

      // Verify action buttons exist
      cy.wrap($card).find('button').should(($buttons) => {
        expect($buttons).to.have.length(2);
        expect($buttons.eq(0)).to.contain('Ver proceso');
        expect($buttons.eq(1)).to.contain('Editar');
      });
    });
  });

  it('should have working navigation buttons', () => {
    // Navigate to positions page
    cy.contains('Ir a Posiciones').click();

    // Click "Ver proceso" button on first position
    cy.get('.card').first().contains('Ver proceso').click();
    
    // URL should change to include position ID
    cy.url().should('match', /\/positions\/\d+/);

    // Navigate back to positions page
    cy.go('back');

    // Verify we're back on the positions page
    cy.url().should('include', '/positions');
  });
});