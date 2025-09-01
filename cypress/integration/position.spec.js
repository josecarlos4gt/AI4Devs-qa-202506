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

    // Asegurarnos de que hay posiciones disponibles
    cy.get('.card').should('have.length.at.least', 1).then($cards => {
      cy.log('Number of position cards found:', $cards.length);
    });

    // Get first position y verificar que es la correcta
    cy.get('.card').first()
      .should('be.visible')
      .and('exist')
      .as('firstCard')
      .then($card => {
        cy.log('First card content:', $card.text());
      });
    
    // Click "Ver proceso" on first position y verificar que el botón existe
    cy.get('@firstCard')
      .contains('Ver proceso')
      .should('be.visible')
      .and('not.be.disabled')
      .click();

    // Verificar que estamos en la URL correcta y extraer el ID
    cy.url().should('include', '/positions/')
      .should('match', /\/positions\/\d+/)
      .then(url => {
        cy.log('Current URL:', url);
        
        // Extraer el ID dinámicamente de la URL
        const positionId = url.match(/\/positions\/(\d+)/)[1];
        cy.log('Position ID:', positionId);
        
        // Interceptar la llamada al backend antes de hacer el drag & drop
        cy.intercept('PUT', `http://localhost:3010/candidates/*`).as('updateCandidate');
        
          // Get initial candidates data and verificar la respuesta
        cy.request(`http://localhost:3010/positions/${positionId}/candidates`)
          .then(response => {
            expect(response.status).to.eq(200);
            cy.log('API Response Status:', response.status);
            cy.log('API Response Body:', response.body);
            const candidates = response.body;
            
            // Verificar que hay candidatos
            expect(candidates).to.be.an('array').and.not.to.be.empty;
            cy.log('Number of candidates:', candidates.length);
            
            // Encontrar y loguear todos los candidatos disponibles para mover
            const movableCandidates = candidates.filter(c => 
              c.currentInterviewStep !== 'Contratado' && 
              c.currentInterviewStep !== 'Rechazado'
            );
            
            cy.log('Movable candidates:', movableCandidates);
            
            // Get the first candidate that can be moved forward
            const sourceCandidate = movableCandidates[0];          // Verificar que tenemos un candidato válido
          if (sourceCandidate) {
            cy.log('Selected candidate:', {
              id: sourceCandidate.candidateId,
              name: sourceCandidate.fullName,
              currentStep: sourceCandidate.currentInterviewStep
            });
            // Esperar a que el tablero Kanban esté cargado
            cy.get('.row').should('exist').and('be.visible');
            cy.get('.col-md-3').should('have.length.at.least', 2);
            
            // Esperar específicamente a que el candidato esté visible en el tablero
            cy.contains('.card-title', sourceCandidate.fullName)
              .should('exist')
              .and('be.visible')
              .then($el => {
                cy.log('Found candidate in board:', $el.text());
              });

            // Get source and target columns using los nuevos data attributes
            cy.get(`[data-stage-title="${sourceCandidate.currentInterviewStep}"]`)
              .should('exist')
              .and('be.visible')
              .as('sourceColumn');

            // Obtener y loguear todas las columnas disponibles para debug
            cy.get('[data-stage-title]').then($cols => {
              const titles = Array.from($cols).map(col => col.getAttribute('data-stage-title'));
              cy.log('Available stages:', titles);
            });

            // Log source candidate details for debugging
            cy.log('Source candidate:', sourceCandidate);
            
            // Encontrar la columna de destino
            cy.get('[data-stage-title]')
              .should('have.length.at.least', 2)
              .then($cols => {
                // Find the index of the source column
                const sourceIndex = Array.from($cols).findIndex(col => 
                  col.getAttribute('data-stage-title') === sourceCandidate.currentInterviewStep
                );
                
                if (sourceIndex !== -1 && sourceIndex < $cols.length - 1) {
                  // Get the next column element
                  const nextCol = $cols[sourceIndex + 1];
                  cy.wrap(nextCol).as('targetColumn');
                }
              }).then(() => {
                cy.get('@targetColumn').should('exist').invoke('attr', 'data-stage-title').then(targetName => {
                  cy.log('Target column name:', targetName);

                  // Verificar que la columna fuente tiene el candidato
                  cy.get('@sourceColumn').within(() => {
                    cy.get(`[data-testid="candidate-card-${sourceCandidate.candidateId}"]`)
                      .should('exist')
                      .and('have.attr', 'data-candidate-name', sourceCandidate.fullName);
                  });

                  // Esperar a que el elemento draggable esté presente y sea interactuable
                  cy.get('@sourceColumn')
                    .find(`[data-testid="candidate-card-${sourceCandidate.candidateId}"]`)
                    .should('be.visible')
                    .as('dragCard')
                    .wait(1000) // Esperar a que react-beautiful-dnd esté listo
                    .then($el => {
                      // Log element details for debugging
                      cy.log('Found draggable element:', $el.attr('class'));
                      // Obtener las coordenadas del elemento origen y destino
                      const rectSource = $el[0].getBoundingClientRect();
                      cy.get('@targetColumn').then($target => {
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
                  cy.get('@targetColumn').within(() => {
                    // Espera extendida y verificación alternativa por nombre
                    cy.get(`[data-testid="candidate-card-${sourceCandidate.candidateId}"]`, { timeout: 10000 })
                      .should('exist')
                      .and('be.visible')
                      .and('have.attr', 'data-candidate-name', sourceCandidate.fullName);
                    // Si no aparece por data-testid, buscar por nombre
                    cy.contains('.card-title', sourceCandidate.fullName, { timeout: 10000 })
                      .should('exist')
                      .and('be.visible');
                  });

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
                    .find(`[data-testid="candidate-card-${sourceCandidate.candidateId}"]`)
                    .should('be.visible')
                    .as('dragCardBack')
                    .wait(1000)
                    .then($el => {
                      // Obtener las coordenadas del elemento origen y destino
                      const rectTarget = $el[0].getBoundingClientRect();
                      cy.get('@sourceColumn').then($source => {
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
                  cy.get('@sourceColumn').within(() => {
                    cy.get(`[data-testid="candidate-card-${sourceCandidate.candidateId}"]`)
                      .should('exist')
                      .and('be.visible')
                      .and('have.attr', 'data-candidate-name', sourceCandidate.fullName);
                  });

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