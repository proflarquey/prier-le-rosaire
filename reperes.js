export const references = {
  nominis: 'https://nominis.cef.fr/',
  calendrier: 'https://universalis.com/calendar-2033.htm',
  hebcal: 'https://www.hebcal.com/holidays/2033',
};

export const reperes = [
  {
    date: '2033-03-30', astre: 'soleil', eclipse: 'Éclipse totale de Soleil', heure: '20 h 01',
    ciel: 'La bande de totalité traverse l’extrême est de la Russie et l’Alaska. L’éclipse est invisible depuis Montpellier.',
    catholique: 'Mercredi de la quatrième semaine de Carême.',
    juif: '29 adar II 5793. Le mois de nissan commence au coucher du soleil, avant Pessa’h à la mi-avril.',
    sources: [
      ['National Solar Observatory · Éclipse solaire du 30 mars', 'https://nso.edu/for-public/eclipse-map-march-30-2033-total/'],
      ['EclipseWise · Horaire et visibilité', 'https://eclipsewise.com/oh/ec2033.html'],
      ['Calendrier catholique · Carême', references.calendrier],
      ['Hebcal · Calendrier de mars 2033', 'https://www.hebcal.com/holidays/hebcal-5793.pdf#page=7'],
    ],
  },
  {
    date: '2033-04-14', astre: 'lune', eclipse: 'Éclipse totale de Lune', heure: '21 h 12',
    ciel: 'Visible à Montpellier. La totalité commence vers 20 h 48, peu après le lever de la Lune. La Lune reste très basse vers l’est au début de la totalité.',
    catholique: 'Jeudi saint. L’Église fait mémoire de la Cène du Seigneur et entre dans le Triduum pascal. Pâques tombe le dimanche 17 avril.',
    juif: 'Premier jour de Pessa’h, 15 nissan 5793. La fête, qui commémore la sortie d’Égypte, commence le 13 avril au coucher du soleil.',
    sources: [
      ['Time and Date · Visibilité de l’éclipse', 'https://www.timeanddate.com/eclipse/lunar/2033-april-14'],
      ['Calendrier catholique · Jeudi saint et Pâques', references.calendrier],
      ['Hebcal · Pessa’h 2033', references.hebcal],
    ],
  },
  {
    date: '2033-10-08', astre: 'lune', eclipse: 'Éclipse totale de Lune', heure: '12 h 55',
    ciel: 'Visible notamment depuis l’Asie orientale, le Pacifique et l’ouest de l’Amérique du Nord. L’éclipse est invisible depuis Montpellier, où la Lune est sous l’horizon.',
    catholique: 'Samedi de la 27ᵉ semaine du temps ordinaire, au lendemain de la mémoire de Notre-Dame du Rosaire, célébrée le 7 octobre.',
    juif: 'Premier jour de Souccot, 15 tishri 5794. La fête des Cabanes commence le 7 octobre au coucher du soleil.',
    sources: [
      ['EclipseWise · Éclipse du 8 octobre', 'https://eclipsewise.com/oh/ec2033.html'],
      ['Calendrier catholique · Notre-Dame du Rosaire', references.calendrier],
      ['Hebcal · Souccot 2033', references.hebcal],
    ],
  },
];

const portrait = (id, path, name, subtitle, bio, prayer) => ({
  id: String(id), name, subtitle, bio, prayer,
  url: `${references.nominis}contenus/${path}.html`,
});

export const portraits = {
  '12-02': portrait(208, 'saints/208/Sainte-Bibiane', 'Sainte Viviane', 'Aussi appelée Bibiane · Martyre à Rome au IVᵉ siècle',
    'Sainte Viviane, appelée Bibiane dans la tradition romaine, est honorée comme martyre à Rome. Selon la tradition, elle est restée fidèle à sa foi pendant les persécutions du IVᵉ siècle. Une basilique de Rome, sur l’Esquilin, porte son nom.',
    'Seigneur, par l’intercession de sainte Viviane, donne-nous le courage de demeurer fidèles dans l’épreuve. Soutiens celles et ceux qui subissent des pressions ou des violences à cause de leur foi. Amen.'),
  '12-03': portrait(214, 'saint/214/Saint-Fran%C3%A7ois-Xavier', 'Saint François-Xavier', 'Jésuite et missionnaire (1506–1552)',
    'Compagnon d’Ignace de Loyola et l’un des premiers jésuites, François-Xavier part comme missionnaire en Asie. Il œuvre en Inde et au Japon. Il meurt sur l’île de Sancian, au large de la Chine, où il espérait poursuivre sa mission.',
    'Seigneur Jésus, par l’intercession de saint François-Xavier, apprends-nous à annoncer ton Évangile avec respect et audace. Soutiens les missionnaires et ouvre nos cœurs à ceux que nous rencontrons. Amen.'),
  '03-30': portrait(888, 'saint/888/Bienheureux-Am%C3%A9d%C3%A9e-IX', 'Bienheureux Amédée IX', 'Duc de Savoie (1435–1472)',
    'Amédée IX est né à Thonon-les-Bains. Il épouse Yolande de France, qui l’assiste dans le gouvernement de la Savoie. Il laisse le souvenir d’un prince attentif aux pauvres. Il est béatifié en 1677.',
    'Seigneur, par l’intercession du bienheureux Amédée IX, apprends-nous à mettre notre responsabilité au service des plus fragiles et à partager avec ceux qui manquent du nécessaire. Amen.'),
  '04-14': portrait(975, 'saint/975/Saint-Maxime', 'Saint Maxime', 'Martyr à Rome au IIIᵉ siècle',
    'L’Église fait mémoire de Maxime avec Tiburce et Valérien. Le Martyrologe romain situe leur souvenir au cimetière de Prétextat, sur la voie Appienne à Rome.',
    'Seigneur Jésus, par l’intercession de saint Maxime et de ses compagnons, affermis notre foi. Accorde la paix et le courage à ceux qui sont persécutés à cause de ton nom. Amen.'),
  '10-08': portrait(1978, 'saint/1978/Sainte-Pelagie-la-Penitente', 'Sainte Pélagie', 'Martyre à Antioche au début du IVᵉ siècle',
    'Nominis présente ce jour-là la jeune Pélagie d’Antioche, honorée comme martyre. Jean Chrysostome lui a consacré une homélie. La tradition situe sa mort au début des persécutions de Dioclétien.',
    'Seigneur, par l’intercession de sainte Pélagie, protège les personnes menacées et soutiens celles à qui la violence fait perdre confiance. Donne-nous de prendre soin d’elles et d’agir avec courage. Amen.'),
};

export const leapSaint = {
  name: 'Saint Oswald de Worcester',
  subtitle: 'Évêque en Angleterre († 992)',
  bio: 'Moine formé à Fleury, Oswald devient évêque de Worcester puis archevêque d’York. Il contribue au renouveau des monastères anglais. Son éloge au Martyrologe romain est reporté au 29 février les années bissextiles.',
  prayer: 'Seigneur, par l’intercession de saint Oswald, fais grandir en nous la fidélité à la prière et l’attention fraternelle dans nos communautés. Amen.',
  url: 'https://nominis.cef.fr/contenus/saint/720/Saint-Oswald.html',
};
