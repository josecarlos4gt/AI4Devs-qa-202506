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
      cy.wrap($card).find('.card-text strong')
        .contains('Deadline:')
        .parent()
        .invoke('text')
        .should('match', /Deadline: \d{2}\/\d{2}\/\d{4}/);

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

  it('should show correct Kanban board details for each position', () => {
    // Navigate to positions page
    cy.contains('Ir a Posiciones').click();

    // Get first position
    cy.get('.card').first().as('firstCard');
    
    // Click "Ver proceso" on first position
    cy.get('@firstCard').contains('Ver proceso').click();

    // Get position ID from URL and make API call
    cy.url().then(url => {
      const positionId = url.match(/\/positions\/(\d+)/)[1];
      
      // Make direct API call
      cy.request(`http://localhost:3010/positions/${positionId}/candidates`)
        .its('body')
        .then(candidates => {
          cy.log('API Response:', candidates);
          
          // Verify data structure
          expect(candidates).to.be.an('array');
          if (candidates.length > 0) {
            expect(candidates[0]).to.have.all.keys('fullName', 'currentInterviewStep', 'candidateId', 'applicationId', 'averageScore');
          }

          // Verify Kanban board exists
          cy.get('.row').should('exist');

          // Verify board columns
          cy.get('.col-md-3').each($column => {
            cy.wrap($column)
              .find('.card-header.text-center')
              .invoke('text')
              .then(stageName => {
                stageName = stageName.trim();
                cy.log('Found stage:', stageName);

                // Find candidates for this stage
                const stageCondidates = candidates.filter(c => 
                  c.currentInterviewStep === stageName
                );
                cy.log('Candidates in stage:', stageCondidates);

                // Verify number of candidates matches
                cy.wrap($column)
                  .find('.card-body .card-title')
                  .should('have.length', stageCondidates.length);

                // For each candidate in this stage
                stageCondidates.forEach(candidate => {
                  cy.wrap($column)
                    .contains('.card-body .card-title', candidate.fullName)
                    .should('be.visible');
                });
              });
          });
        });
    });

    // Go back to positions page
    cy.go('back');
  });

  it('should allow dragging candidates between columns and update backend', () => {
    // Navigate to positions page
    cy.contains('Ir a Posiciones').click();

    // Get first position
    cy.get('.card').first().as('firstCard');
    
    // Click "Ver proceso" on first position
    cy.get('@firstCard').contains('Ver proceso').click();

    // Get position ID and candidates data
    cy.url().then(url => {
      const positionId = url.match(/\/positions\/(\d+)/)[1];
      
      // Interceptar la llamada al backend antes de hacer el drag & drop
      cy.intercept('PUT', `http://localhost:3010/candidates/*`).as('updateCandidate');
      
      // Get initial candidates data
      cy.request(`http://localhost:3010/positions/${positionId}/candidates`)
        .its('body')
        .then(candidates => {
          // Get the first candidate that can be moved forward
          const sourceCandidate = candidates.find(c => 
            c.currentInterviewStep !== 'Contratado' && 
            c.currentInterviewStep !== 'Rechazado'
          );

          if (sourceCandidate) {
            // Get source column
            cy.contains('.col-md-3', sourceCandidate.currentInterviewStep)
              .as('sourceColumn');

            // Get next column
            cy.get('@sourceColumn').parent().then($row => {
              cy.wrap($row)
                .find('.col-md-3')
                .filter(`:contains("${sourceCandidate.currentInterviewStep}")`)
                .next()
                .as('targetColumn')
                .then($target => {
                  const targetName = $target.find('.card-header').text().trim();

                  // Esperar a que el elemento draggable esté presente y sea interactuable
                  cy.get('@sourceColumn')
                    .find(`[data-rbd-draggable-id="${sourceCandidate.candidateId}"]`)
                    .first()
                    .should('be.visible')
                    .as('dragCard')
                    .wait(1000) // Esperar a que react-beautiful-dnd esté listo
                    .then($el => {
                      // Obtener las coordenadas del elemento origen y destino
                      const rectSource = $el[0].getBoundingClientRect();
                      cy.get('@targetColumn').first().then($target => {
                        const rectTarget = $target[0].getBoundingClientRect();
                        
                        // Simular el drag and drop con coordenadas precisas
                        cy.get('@dragCard')
                          .trigger('mousedown', { 
                            button: 0,
                            clientX: rectSource.x,
                            clientY: rectSource.y,
                            force: true 
                          })
                          .wait(200)
                          .trigger('mousemove', { 
                            clientX: rectTarget.x + 10,
                            clientY: rectTarget.y + 10,
                            force: true 
                          })
                          .wait(200);

                        cy.get('@targetColumn')
                          .trigger('mousemove', {
                            clientX: rectTarget.x + 10,
                            clientY: rectTarget.y + 10,
                            force: true
                          })
                          .trigger('mouseup', { force: true });
                      });
                    });

                  // Verificar que la tarjeta se movió con reintento
                  cy.get('@targetColumn')
                    .find('[data-rbd-draggable-id]')
                    .should('have.attr', 'data-rbd-draggable-id', sourceCandidate.candidateId)
                    .should('be.visible');

                  // Verificar actualización del backend
                  cy.wait('@updateCandidate').its('response.statusCode').should('eq', 200);

                  // Verificar datos actualizados
                  cy.request(`http://localhost:3010/positions/${positionId}/candidates`)
                    .its('body')
                    .then(updatedCandidates => {
                      const updatedCandidate = updatedCandidates.find(c => 
                        c.candidateId === sourceCandidate.candidateId
                      );
                      expect(updatedCandidate.currentInterviewStep).to.equal(targetName);
                    });

                  // Ahora mover la tarjeta de vuelta
                  cy.get('@targetColumn')
                    .find(`[data-rbd-draggable-id="${sourceCandidate.candidateId}"]`)
                    .first()
                    .should('be.visible')
                    .as('dragCardBack')
                    .wait(1000)
                    .then($el => {
                      // Obtener las coordenadas del elemento origen y destino
                      const rectTarget = $el[0].getBoundingClientRect();
                      cy.get('@sourceColumn').first().then($source => {
                        const rectSource = $source[0].getBoundingClientRect();
                        
                        // Simular el drag and drop de vuelta con coordenadas precisas
                        cy.get('@dragCardBack')
                          .trigger('mousedown', { 
                            button: 0,
                            clientX: rectTarget.x,
                            clientY: rectTarget.y,
                            force: true 
                          })
                          .wait(200)
                          .trigger('mousemove', { 
                            clientX: rectSource.x + 10,
                            clientY: rectSource.y + 10,
                            force: true 
                          })
                          .wait(200);

                        cy.get('@sourceColumn')
                          .trigger('mousemove', {
                            clientX: rectSource.x + 10,
                            clientY: rectSource.y + 10,
                            force: true
                          })
                          .trigger('mouseup', { force: true });
                      });
                    });

                  // Verificar que la tarjeta volvió con reintento
                  cy.get('@sourceColumn')
                    .find('[data-rbd-draggable-id]')
                    .should('have.attr', 'data-rbd-draggable-id', sourceCandidate.candidateId)
                    .should('be.visible');

                  // Verificar actualización del backend
                  cy.wait('@updateCandidate').its('response.statusCode').should('eq', 200);

                  // Verificar datos restaurados
                  cy.request(`http://localhost:3010/positions/${positionId}/candidates`)
                    .its('body')
                    .then(finalCandidates => {
                      const finalCandidate = finalCandidates.find(c => 
                        c.candidateId === sourceCandidate.candidateId
                      );
                      expect(finalCandidate.currentInterviewStep)
                        .to.equal(sourceCandidate.currentInterviewStep);
                    });
                });
            });
          }
        });
    });
  });
});