export const sources = {
  vatican: 'https://www.vatican.va/special/rosary/documents/misteri_fr.html',
  lettre: 'https://www.vatican.va/content/john-paul-ii/fr/apost_letters/2002/documents/hf_jp-ii_apl_20021016_rosarium-virginis-mariae.html',
  cec: 'https://www.vatican.va/content/dam/wss/archive/compendium_ccc/documents/archive_2005_compendium-ccc_fr.html',
  guide: 'https://dioceseparis.fr/prier-le-chapelet-a-paris',
  aelf: 'https://www.aelf.org/bible',
};

const passage = (label, chapter, caption) => ({
  label, url: `${sources.aelf}/${chapter}`, caption,
});
const mystere = (nom, meditation, references, tradition) => ({
  nom, meditation, bible: references.map(args => passage(...args)), tradition,
});

export const series = [
  {
    key: 'joyeux', label: 'Mystères joyeux', court: 'Joyeux', jours: 'Lundi et samedi',
    theme: 'L’enfance de Jésus', signe: '✦',
    mysteres: [
      mystere('L’Annonciation',
        'Gabriel annonce à Marie qu’elle donnera naissance à Jésus. Prenons le temps d’écouter la réponse de Marie et de méditer sa confiance.', [
          ['Luc 1, 26–38', 'Lc/1', 'Gabriel annonce à Marie la naissance de Jésus.'],
          ['Matthieu 1, 18–25', 'Mt/1', 'Joseph reçoit en songe l’annonce de la naissance de Jésus.'],
        ]),
      mystere('La Visitation',
        'Marie se met en route vers Élisabeth. Dans leur rencontre, la joie de l’une devient la joie de l’autre.', [
          ['Luc 1, 39–45', 'Lc/1', 'Marie rejoint Élisabeth, qui l’accueille dans la joie.'],
          ['Luc 1, 46–56', 'Lc/1', 'Marie chante le Magnificat et demeure auprès d’Élisabeth.'],
        ]),
      mystere('La Nativité',
        'À Bethléem, Jésus naît dans la simplicité. Des bergers viennent à lui, et Marie garde ces événements dans son cœur.', [
          ['Luc 2, 1–20', 'Lc/2', 'La naissance de Jésus et la visite des bergers.'],
          ['Matthieu 2, 1–12', 'Mt/2', 'Les mages se prosternent devant l’enfant.'],
        ]),
      mystere('La Présentation de Jésus au Temple',
        'Marie et Joseph présentent Jésus au Temple. Syméon et Anne reconnaissent dans cet enfant celui qu’ils attendaient.', [
          ['Luc 2, 22–35', 'Lc/2', 'Jésus est présenté au Temple et reçu par Syméon.'],
          ['Luc 2, 36–40', 'Lc/2', 'Anne parle de l’enfant à ceux qui attendent la délivrance.'],
        ]),
      mystere('Jésus retrouvé au Temple',
        'Après trois jours de recherche, Marie et Joseph retrouvent Jésus parmi les docteurs de la Loi. Écoutons ses premières paroles dans l’Évangile de Luc.', [
          ['Luc 2, 41–50', 'Lc/2', 'Jésus, à douze ans, est retrouvé dans le Temple.'],
          ['Luc 2, 51–52', 'Lc/2', 'Jésus revient à Nazareth et Marie garde ces événements dans son cœur.'],
        ]),
    ],
  },
  {
    key: 'lumineux', label: 'Mystères lumineux', court: 'Lumineux', jours: 'Jeudi',
    theme: 'La vie publique de Jésus', signe: '☼',
    mysteres: [
      mystere('Le Baptême de Jésus au Jourdain',
        'Jésus descend dans le Jourdain. Quand il sort de l’eau, l’Esprit descend sur lui et la voix du Père le désigne comme son Fils bien-aimé.', [
          ['Matthieu 3, 13–17', 'Mt/3', 'Jean baptise Jésus et la voix du Père se fait entendre.'],
          ['Jean 1, 29–34', 'Jn/1', 'Jean Baptiste témoigne de la descente de l’Esprit sur Jésus.'],
        ]),
      mystere('Les Noces de Cana',
        'À Cana, Marie remarque que le vin manque. Elle se tourne vers Jésus et invite les serviteurs à écouter sa parole.', [
          ['Jean 2, 1–11', 'Jn/2', 'Jésus change l’eau en vin. C’est le premier de ses signes.'],
          ['Jean 20, 30–31', 'Jn/20', 'Jean explique pourquoi les signes de Jésus ont été mis par écrit.'],
        ]),
      mystere('L’Annonce du Royaume et l’appel à la conversion',
        'Jésus proclame que le Royaume de Dieu est proche. Laissons son appel à la conversion rejoindre notre vie quotidienne.', [
          ['Marc 1, 14–15', 'Mc/1', 'Jésus annonce le Royaume et invite à croire à l’Évangile.'],
          ['Marc 2, 1–12', 'Mc/2', 'Jésus pardonne ses péchés à un paralysé et le guérit.'],
        ]),
      mystere('La Transfiguration',
        'Sur la montagne, Pierre, Jacques et Jean voient le visage de Jésus resplendir. La voix du Père les invite à l’écouter.', [
          ['Matthieu 17, 1–9', 'Mt/17', 'Jésus est transfiguré devant trois disciples.'],
          ['Luc 9, 28–36', 'Lc/9', 'Jésus prie sur la montagne et parle avec Moïse et Élie.'],
        ]),
      mystere('L’Institution de l’Eucharistie',
        'Au dernier repas, Jésus partage le pain et la coupe et donne à ses disciples de faire mémoire de lui.', [
          ['Luc 22, 14–20', 'Lc/22', 'Jésus remet à ses disciples le pain et la coupe.'],
          ['1 Corinthiens 11, 23–26', '1Co/11', 'Paul transmet le récit du dernier repas du Seigneur.'],
        ]),
    ],
  },
  {
    key: 'douloureux', label: 'Mystères douloureux', court: 'Douloureux', jours: 'Mardi et vendredi',
    theme: 'La Passion du Christ', signe: '✚',
    mysteres: [
      mystere('L’Agonie de Jésus à Gethsémani',
        'À Gethsémani, Jésus confie son angoisse au Père. Restons un instant auprès de lui dans sa prière.', [
          ['Matthieu 26, 36–46', 'Mt/26', 'Jésus prie et demande aux disciples de veiller avec lui.'],
          ['Luc 22, 39–46', 'Lc/22', 'Jésus prie au mont des Oliviers au moment de l’épreuve.'],
        ]),
      mystere('La Flagellation',
        'Jésus est livré à la violence avant d’être condamné. Pensons à celles et ceux à qui l’on fait subir l’humiliation et les mauvais traitements.', [
          ['Jean 19, 1', 'Jn/19', 'Pilate fait flageller Jésus.'],
          ['Matthieu 27, 24–26', 'Mt/27', 'Pilate relâche Barabbas et fait flageller Jésus.'],
        ]),
      mystere('Le Couronnement d’épines',
        'Les soldats donnent à Jésus une couronne d’épines et se moquent de lui. Contemplons sa dignité au milieu des insultes.', [
          ['Matthieu 27, 27–31', 'Mt/27', 'Les soldats revêtent Jésus d’un manteau et lui posent la couronne.'],
          ['Jean 19, 2–5', 'Jn/19', 'Pilate présente Jésus couronné d’épines à la foule.'],
        ]),
      mystere('Le Portement de croix',
        'Jésus marche vers le Golgotha. Simon de Cyrène porte la croix derrière lui. Pensons à ceux dont nous pouvons partager le fardeau.', [
          ['Luc 23, 26–32', 'Lc/23', 'Simon de Cyrène porte la croix et Jésus s’adresse aux femmes.'],
          ['Jean 19, 16–17', 'Jn/19', 'Jésus, portant sa croix, se dirige vers le Golgotha.'],
        ]),
      mystere('La Crucifixion et la mort de Jésus',
        'Au pied de la croix se tiennent Marie et le disciple bien-aimé. Jésus les confie l’un à l’autre avant de mourir.', [
          ['Jean 19, 25–30', 'Jn/19', 'Jésus confie Marie au disciple bien-aimé, puis rend l’esprit.'],
          ['Luc 23, 33–46', 'Lc/23', 'Jésus promet le paradis au malfaiteur et se remet au Père.'],
        ]),
    ],
  },
  {
    key: 'glorieux', label: 'Mystères glorieux', court: 'Glorieux', jours: 'Mercredi et dimanche',
    theme: 'La Résurrection et la gloire', signe: '✺',
    mysteres: [
      mystere('La Résurrection de Jésus',
        'Au matin de Pâques, Marie Madeleine vient au tombeau dans l’obscurité. Écoutons la joie qui naît quand le Ressuscité l’appelle par son nom.', [
          ['Jean 20, 1–18', 'Jn/20', 'Le tombeau est vide et Marie Madeleine rencontre le Ressuscité.'],
          ['Matthieu 28, 1–10', 'Mt/28', 'Les femmes reçoivent l’annonce de la Résurrection.'],
        ]),
      mystere('L’Ascension',
        'L’heure de la séparation est aussi celle de l’envoi. Les disciples reçoivent la promesse de l’Esprit et la mission d’être témoins.', [
          ['Actes 1, 6–11', 'Ac/1', 'Jésus donne leur mission aux disciples, puis s’élève.'],
          ['Luc 24, 50–53', 'Lc/24', 'Jésus bénit les disciples, qui rentrent à Jérusalem dans la joie.'],
        ]),
      mystere('La Pentecôte',
        'Les disciples sont réunis en prière avec Marie dans l’attente de l’Esprit. À la Pentecôte, cet Esprit leur donne de parler et d’être compris.', [
          ['Actes 2, 1–13', 'Ac/2', 'L’Esprit Saint vient et chacun entend les disciples dans sa langue.'],
          ['Actes 1, 12–14', 'Ac/1', 'Avant la Pentecôte, Marie et les disciples persévèrent dans la prière.'],
        ]),
      mystere('L’Assomption de Marie',
        'L’Église confesse que Marie a été élevée corps et âme dans la gloire du ciel. Méditons cette participation à la Résurrection de son Fils.', [
          ['1 Corinthiens 15, 20–27', '1Co/15', 'Paul proclame la Résurrection du Christ et l’espérance de ceux qui lui appartiennent.'],
          ['Apocalypse 12, 1–6.10', 'Ap/12', 'La vision de la Femme et de son enfant offre une image à méditer.'],
          ['Luc 1, 39–56', 'Lc/1', 'À la Visitation, Marie chante ce que Dieu a fait pour elle.'],
        ], 'Mystère reçu de la tradition et enseigné par l’Église. Le Nouveau Testament ne relate pas l’Assomption. Ces passages éclairent le mystère et font partie des lectures de la messe du 15 août.'),
      mystere('Le Couronnement de Marie au ciel',
        'L’Église honore Marie comme Reine, associée à la gloire de son Fils. Dans le Magnificat, Marie rend grâce à Dieu qui élève les humbles.', [
          ['Apocalypse 12, 1', 'Ap/12', 'La vision présente une Femme couronnée de douze étoiles.'],
          ['Luc 1, 46–55', 'Lc/1', 'Dans le Magnificat, Marie chante le Seigneur qui élève les humbles.'],
          ['Luc 1, 30–33', 'Lc/1', 'Gabriel annonce la royauté de Jésus, le fils de Marie.'],
        ], 'Mystère reçu de la tradition. Le Nouveau Testament ne relate pas une scène de couronnement de Marie. L’Église médite la figure de la Femme de l’Apocalypse dans une lecture mariale.'),
    ],
  },
];

export const semaine = [
  ['Dimanche', 3], ['Lundi', 0], ['Mardi', 2], ['Mercredi', 3],
  ['Jeudi', 1], ['Vendredi', 2], ['Samedi', 0],
];

export const signe = 'Au nom du Père, et du Fils, et du Saint-Esprit. Amen.';
export const prieres = {
  credo: {
    title: 'Je crois en Dieu',
    alias: 'Symbole des Apôtres',
    text: [
      'Je crois en Dieu, le Père tout-puissant, Créateur du ciel et de la terre.',
      'Et en Jésus-Christ, son Fils unique, notre Seigneur, qui a été conçu du Saint-Esprit, est né de la Vierge Marie, a souffert sous Ponce Pilate, a été crucifié, est mort et a été enseveli, est descendu aux enfers, le troisième jour est ressuscité des morts, est monté aux cieux, est assis à la droite de Dieu le Père tout-puissant, d’où il viendra juger les vivants et les morts.',
      'Je crois en l’Esprit Saint, à la sainte Église catholique, à la communion des saints, à la rémission des péchés, à la résurrection de la chair, à la vie éternelle. Amen.',
    ],
  },
  pere: {
    title: 'Notre Père',
    text: [
      'Notre Père, qui es aux cieux, que ton nom soit sanctifié, que ton règne vienne, que ta volonté soit faite sur la terre comme au ciel.',
      'Donne-nous aujourd’hui notre pain de ce jour. Pardonne-nous nos offenses, comme nous pardonnons aussi à ceux qui nous ont offensés. Et ne nous laisse pas entrer en tentation, mais délivre-nous du Mal. Amen.',
    ],
  },
  marie: {
    title: 'Je vous salue, Marie',
    text: [
      'Je vous salue, Marie, pleine de grâce, le Seigneur est avec vous. Vous êtes bénie entre toutes les femmes et Jésus, le fruit de vos entrailles, est béni.',
      'Sainte Marie, Mère de Dieu, priez pour nous, pauvres pécheurs, maintenant et à l’heure de notre mort. Amen.',
    ],
  },
  gloire: {
    title: 'Gloire au Père',
    text: [
      'Gloire au Père, et au Fils, et au Saint-Esprit.',
      'Comme il était au commencement, maintenant et toujours, et dans les siècles des siècles. Amen.',
    ],
  },
  fatima: {
    title: 'Ô mon Jésus',
    alias: 'Invocation facultative',
    text: ['Ô mon Jésus, pardonnez-nous nos péchés, préservez-nous du feu de l’enfer et conduisez au ciel toutes les âmes, surtout celles qui ont le plus besoin de votre miséricorde.'],
  },
  salve: {
    title: 'Salut, ô Reine',
    alias: 'Salve Regina · Prière facultative',
    text: [
      'Salut, ô Reine, Mère de miséricorde, notre vie, notre douceur et notre espérance, salut !',
      'Enfants d’Ève, exilés, nous crions vers toi. Vers toi nous soupirons, gémissant et pleurant dans cette vallée de larmes.',
      'Ô toi, notre avocate, tourne vers nous tes regards miséricordieux. Et après cet exil, montre-nous Jésus, le fruit béni de tes entrailles, ô clémente, ô miséricordieuse, ô douce Vierge Marie !',
    ],
  },
};
