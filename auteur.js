// auteur.js — « Du même auteur » : une invitation discrète vers le roman, en bas du Guide.
// Pour changer de livre, il suffit de modifier les lignes ci-dessous.
// Tant que « lien » est vide, rien ne s'affiche.

const LIVRE = {
  titre: 'De poussière et de feu',
  auteur: 'Revilo Yenkarl',
  accroche: 'La Bible racontée comme un grand roman, publié épisode après épisode : un récit en cours d’écriture, avec un atlas et les lignées des personnages.',
  invitation: 'Si ces pages de prière vous ont accompagné, je vous invite à découvrir le roman que j’écris.',
  bouton: 'Découvrir le roman',
  lien: 'https://revilo-yenkarl-romans.reviloyenkarl.chatgpt.site/le-roman/',
};

const style = document.createElement('style');
style.textContent = `
.author-card { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 1.1rem; align-items: center; padding: 1.3rem 1.24rem; margin-block: 1rem; position: relative; }
.author-card::before { content: ''; position: absolute; inset: .42rem; border: 1px solid #c9a87a66; border-radius: 3px; pointer-events: none; }
.author-book { width: 4.4rem; aspect-ratio: 2 / 3; border-radius: 2px 5px 5px 2px; position: relative;
  background: linear-gradient(90deg, #00000038 0 6%, transparent 9%), linear-gradient(160deg, #7a3540, #3e1a22);
  box-shadow: 0 .5rem 1.1rem #3e1a2240, inset 0 0 0 1px #d6b07a55; display: grid; place-items: center; }
.author-book::after { content: ''; width: 46%; height: 2px; background: #e3c38f; box-shadow: 0 6px 0 #e3c38f99, 0 -6px 0 #e3c38f99; }
.author-eyebrow { color: var(--gold); font-weight: 650; font-size: .82rem; letter-spacing: .08em; text-transform: uppercase; }
.author-title { font-family: var(--serif); font-style: italic; font-weight: 600; font-size: clamp(1.6rem, 6vw, 2.1rem); line-height: 1.05; margin-top: .15rem; color: var(--wine); }
.author-by { color: var(--muted); font-size: .9rem; margin-top: .1rem; }
.author-text { margin-top: .55rem; }
.author-invite { margin-top: .4rem; color: var(--muted); font-style: italic; }
.author-card .button { margin-top: .8rem; }
html[data-theme=dark] .author-title { color: #f0c9a0; }
@media (max-width: 480px) { .author-card { grid-template-columns: minmax(0, 1fr); text-align: center; } .author-book { margin-inline: auto; } }
`;

function card() {
  const section = document.createElement('section');
  section.className = 'paper guide-card author-card';
  section.id = 'auteur';
  section.setAttribute('aria-labelledby', 'auteur-titre');
  section.innerHTML = `
    <div class="author-book" aria-hidden="true"></div>
    <div>
      <p class="author-eyebrow">Du même auteur</p>
      <h2 class="author-title" id="auteur-titre"></h2>
      <p class="author-by"></p>
      <p class="author-text"></p>
      <p class="author-invite"></p>
      <a class="button primary" target="_blank" rel="noopener"></a>
    </div>`;
  section.querySelector('.author-title').textContent = LIVRE.titre;
  section.querySelector('.author-by').textContent = LIVRE.auteur;
  section.querySelector('.author-text').textContent = LIVRE.accroche;
  section.querySelector('.author-invite').textContent = LIVRE.invitation;
  const link = section.querySelector('a');
  link.textContent = `${LIVRE.bouton} ↗`;
  link.href = LIVRE.lien;
  return section;
}

if (/^https:\/\//.test(LIVRE.lien)) {
  document.head.append(style);
  document.querySelector('#view-guide .guide-sources')?.before(card());
  const footer = document.querySelector('.footer-inner');
  if (footer) {
    const more = document.createElement('a');
    more.href = '#auteur';
    more.textContent = 'Du même auteur';
    more.addEventListener('click', event => {
      event.preventDefault();
      location.hash = 'guide';
      requestAnimationFrame(() => document.getElementById('auteur')?.scrollIntoView({ behavior: 'smooth' }));
    });
    footer.append(more);
  }
}
