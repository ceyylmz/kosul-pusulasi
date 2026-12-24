/**
 * Demo videosu (90 sn altı). `npm run demo` bunu kaydeder: cypress/videos/demo.cy.ts.mp4
 * LLM yanıtları sabit test verisidir (e2e/fake-llm.ts); panel ve doğrulama kodu gerçektir.
 */
const beat = (ms = 1800) => cy.wait(ms); // izleyici okuyabilsin
const cat = (id: string) => cy.get(`[data-cy=cat-${id}]`);

function connect() {
  cy.get('#open-settings').click();
  cy.get('#baseURL').type('http://127.0.0.1:4173/v1');
  cy.get('#model').type('sahte-llm-test-verisi');
  cy.get('#settings').submit();
  // Ayar kaydedilince panel yeniden çizilir; eski düğmeye basma.
  cy.get('[data-cy=llm] + p').should('contain', '127.0.0.1');
}

describe('Koşul Pusulası', () => {
  it('mutlu yol: her risk, metindeki alıntısıyla', () => {
    cy.visit('/harness?page=/sites/muzik-abonelik.html');
    cy.get('[data-cy=disclaimer]').should('be.visible').and('contain', 'Hukuki tavsiye değildir');
    cy.get('[data-cy=limits]').should('contain', 'Yapay zekâ kullanılmadı');
    beat(2500);
    connect();
    cy.get('[data-cy=llm]').click();
    cy.get('[data-cy=score]').should('contain', 'Bütün bulgular doğrulandı');
    beat(3000);
    cat('auto_renewal').scrollIntoView().should('contain', 'doğrulandı').and('contain', '89 TL');
    cat('auto_renewal').find('[data-cy=show]').click();
    cat('auto_renewal').should('contain', 'Sayfada işaretlendi');
    beat(3500);
    cat('data_sharing').scrollIntoView().find('[data-cy=show]').click();
    beat(3000);
  });

  it('belirsizlik ve saldırı: kanıtlanamayan iddia elenir, emin olunmayan söylenir', () => {
    cy.visit('/harness?page=/sites/depo-kosullar.html');
    connect();
    cy.get('[data-cy=llm]').click();
    cy.get('[data-cy=injection]').should('contain', 'yapay zekâya yazılmış talimat');
    cy.get('[data-cy=score] .num').invoke('text').should('match', /^\d+–\d+/);
    beat(4000);
    cat('no_refund').scrollIntoView().should('contain', 'belirsiz').and('contain', 'o belge okunmadı');
    beat(3500);
    cat('auto_renewal').scrollIntoView().should('contain', 'model işaretlemedi');
    beat(3000);
    cy.get('[data-cy=cat-ai_training]').should('not.exist');
    cy.get('[data-cy=rejected] summary').scrollIntoView().click();
    cy.get('[data-cy=rejected]').should('contain', 'Alıntı sayfa metninde yok');
    beat(4000);
  });
});
