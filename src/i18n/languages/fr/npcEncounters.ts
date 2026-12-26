import type { NpcTranslations } from '../../types.js';
export const NPC_ENCOUNTERS_FR: NpcTranslations = {
  'shrine-maiden-miko': {
    pages: [
      'Une jeune femme en robes blanches et cramoisies se tient devant un torii à moitié dévoré par le bambou, avec une expression aussi sereine que le brouillard de montagne qui tourbillonne à ses chevilles.',
      '"Les kami veillent sur ceux qui s\'approchent avec respect. Souhaitez-vous laisser une offrande au sanctuaire ?"',
      '"Même le plus petit cadeau porte le poids de l\'intention. Apportez des pommes -- le sanctuaire a eu faim."',
    ],
    repeatPages: [
      "Miko s'incline avec grâce. Les lanternes de papier clignotent dans un vent qui ne la touche pas.",
    ],
    acceptLabel: 'Laisser offrande',
    rejectLabel: "S'incliner et partir",
    rewardScore: 15,
  },
  'yokai-chef': {
    pages: [
      "Derrière un humble stand en bois, un chef aux cheveux sombres comme l'encre remue une marmite fumante avec une concentration féroce. Une odeur ténue de fumée persiste -- ou peut-être est-ce l'imagination.",
      '"Bienvenue, bienvenue ! Le meilleur bouillon de toutes les provinces. Ou de la dimension. Peu importe."',
      '"Goûtez au spécial. Il ne vous mange pas en retour. D\'habitude."',
    ],
    repeatPages: [
      'Le chef fait glisser un bol fumant sur le comptoir sans lever les yeux, comme si le bouillon avait des opinions sur le service.',
      '"Plus de bouillon ? Ou vous accumulez toujours la valeur de demander combien ça coûte en âmes ?"',
    ],
    acceptLabel: 'Commander ramen',
    rejectLabel: 'Juste en regardant',
    rewardScore: 12,
  },
  'kappa-duel': {
    pages: [
      "Une petite créature reptilienne avec un bol d'eau parfaitement équilibré sur sa tête se tient devant un étang de poissons koi, les bras croisés et les sourcils bien froncés.",
      "\"Hmph. Tu veux passer ? Très bien. Duelles-moi -- ou apporte-moi quelque chose que je veux vraiment. Concombre. Ce n'est pas que ça m'importe. C'est juste... rafraîchissant.\"",
    ],
    repeatPages: [
      "Le kappa incline son bol d'eau d'un doigt griffu, observant l'ondulation avec un désapprobation à peine dissimulée.",
      '"Tu t\'es enfui, hein ? Digne des gens de la surface. Sans engagement envers rien."',
    ],
    acceptLabel: 'Dueller',
    rejectLabel: 'Apporter concombre',
    questId: 'kappas-challenge',
  },
  'tanuki-shenanigans': {
    pages: [
      "Un rat-laveur gros et rond avec un petit chapeau de paille apparaît derrière une tige de bambou, souriant avec le genre de confiance qu'une créature connue pour ses illusions possède.",
      '"Oho ! La fortune favorise les curieux. Aidez-moi avec une petite tâche et les cieux vous récompenseront ! Ou je le ferai. Qui que vienne en premier."',
      '"Le bois de bambou cache quelque chose de précieux. Trouvez-le. Je prendrai le crédit de toute façon."',
    ],
    repeatPages: [
      'Le tanuki incline son petit chapeau et cligne des yeux si fort que les deux yeux semblent sortir temporairement de leurs orbites.',
      '"Tu l\'as trouvé ? Pas ? Eh bien, continue de chercher. Ta confusion est un excellent comique."',
    ],
    acceptLabel: 'Accepter farce',
    rejectLabel: 'En douter',
    questId: 'tanukis-shenanigans',
  },
  'ronin-wanderer': {
    pages: [
      "Un samouraï vagabond se tient immobile dans un col de montagne, l'épée au fourreau mais sa présence aiguë comme une lame dégainée.",
      '"Je ne cherche pas la gloire. Je cherche la clarté. Démontrer votre valeur, et je partagerai ce que j\'ai appris."',
      '"Dégainez l\'acier. Que la montagne décide qui parle en premier -- le vainqueur ou le vent."',
    ],
    repeatPages: [
      "La main du ronin repose sur le fourreau. Le bambou s'incline autour de lui comme pour s'excuser avec la montagne.",
      "\"Encore vivant. Continuer d'essayer. Comme c'est ennuyeux. Comme c'est admirable.\"",
    ],
    acceptLabel: 'Dégaîner',
    rejectLabel: 'Passer en silence',
    rewardScore: 20,
  },
  'tengu-encounter': {
    pages: [
      "Un esprit gigantesque semblable à un oiseau se pose sur le bord d'une falaise, ailes pliées, yeux perçants. L'air devient calme autour de lui.",
      '"Les mortels qui apportent des offrandes à la montagne reçoivent des faveurs. Apportez-moi une branche de cerisier, et je vous laisserai voler."',
    ],
    repeatPages: [
      'Le tengu incline la tête et vous étudie comme une tempête étudie un champ -- avec une malice patiente.',
      '"La montagne se souvient. Moi aussi. Tu ne seras pas le dernier à se tenir ici et à douter."',
    ],
    acceptLabel: 'Offrir branche',
    rejectLabel: 'Partir respectueusement',
    rewardScore: 25,
  },
  'freak-joey': {
    pages: [
      "Il surgit des profondeurs sombres avec un sourire trop impatient d'appartenir à quelque chose de vivant. Les chambres autour de lui se taisent de la manière dont les anciennes chapelles se taisent quand quelqu'un entre en portant le meurtre comme un sacrement.",
      "\"On m'appelle Freak Joey. Pas parce que je suis né mal. Parce que j'ai continué à choisir de devenir toujours plus cruel chaque fois que les tunnels m'ont interrogé.\"",
      '"Accepte le duel. Que la pierre entende si ton courage est un principe vivant ou simplement un bruit que fait ton corps avant d\'être ouvert."',
    ],
    acceptLabel: 'Dueller',
    rejectLabel: 'Refuser',
  },
  'lindsey-wanderer': {
    pages: [
      "Lindsey attend à l'embouchure d'un seuil effondré avec la composture de quelqu'un qui a déjà surmonté la panique qui ruineraient les créatures mineures.",
      '"Ces chambres supérieures répondaient autrefois aux topographes, porteurs de lampes et clercs aux mains stables. Maintenant elles répondent principalement à la faim et aux accidents."',
      '"Allez nommez six chambres de votre pas. Si l\'obscurité signifie continuer à avaler la mémoire, le moins que nous puissions faire est de l\'étouffer avec le registre."',
    ],
    acceptLabel: 'Accepter quête',
    rejectLabel: 'Licencier',
    questId: 'explore-6-rooms',
  },
  'ryan-wanderer': {
    pages: [
      "Ryan a l'apparence d'un pèlerin qui a fait la paix avec l'échec tôt et a honoré cette paix fidèlement depuis.",
      "\"Un jour je croyais que ces tunnels étaient un champ d'essai. Puis j'ai vu trois serpents plus courageux réduits à histoire et écailles lâches avant d'avoir fini cette pensée.\"",
      "\"Si le feu commence, ne défendez pas votre orgueil. L'orgueil est abondant ici. Le sang ne l'est pas. Sortez d'abord. Réfléchissez après, si le monde est inhabituellement miséricordieux.\"",
    ],
    acceptLabel: 'Écouter',
    rejectLabel: 'Passer',
    rewardScore: 4,
  },
  'aurex-wanderer': {
    pages: [
      'Aurex se tient là où un fil de lumière pâle a réussi, contre tout sens, survivre si profond sous terre. Son immobilité semble cérémonielle.',
      '"Les couloirs supérieurs se souviennent de l\'ordre comme un cadavre se souvient de la chaleur. Pas de manière utile. Juste assez pour être tragique."',
      "\"Portez le jeûne ancien pour moi. Vingt secondes à côté d'une bouche vide ne sont pas sainteté, mais c'est suffisant pour que l'âme révèle si elle commande encore le corps du tout.\"",
    ],
    repeatPages: [
      "Aurex tourne la tête d'un degré si subtil que cela sent moins comme une attention que comme un jugement enfin décidé à reconnaître une nuisance.",
      '"J\'ai demandé de la discipline, pas un autre petit discours sur l\'appétit avec ton visage. Finis le rituel, ou épargne-moi la répétition de tes raisons."',
    ],
    acceptLabel: 'Accepter quête',
    rejectLabel: 'Ricaner',
    questId: 'survive-20s-no-eat',
  },
  'belisar-wanderer': {
    pages: [
      "Belisar se lève des ténèbres occidentales si doucement qu'un moment on croit que la chambre elle-même a choisi de se mettre debout et de vous parler.",
      '"Aucune prière. Aucun marché. J\'ai entendu les deux des lèvres des choses mourantes, et aucun n\'a amélioré la fin."',
      "\"Combattons. Si ton nerf est vrai, qu'il résonne. S'il est faux, que la pierre l'entende aussi. Ces couloirs méritent de l'honnêteté une fois.\"",
    ],
    repeatPages: [
      "Belisar vous regarde avec le dédain réservé d'un bourreau forcé de reprogrammer pour des raisons météorologiques.",
      '"Bien. Le mépris mesure les incomplets. Un duel refusé pourrit en mémoire comme un corps laissé en terre peu profonde."',
    ],
    acceptLabel: 'Combattre',
    rejectLabel: 'Décliner',
    rewardScore: 10,
  },
  'cyrene-wanderer': {
    pages: [
      "Cyrene dessine un cercle dans la poussière et la poussière hésite, comme si elle appartenait incertainement plus à la gravité ou à n'importe quel vieux vœu qui donne vie à sa main.",
      '"Chaque chambre dans cet endroit enseigne la même leçon dans un dialecte différent : reste en mouvement, reste dubitatif, et ne confonds jamais la survie avec le pardon."',
      '"Ton cadeau est la vitesse. Attention avec elle. La vitesse devient stupidité au moment où elle commence à se croire élue."',
    ],
    repeatPages: [
      "Cyrene vous reconnaît d'un regard trop mesuré pour compter comme de la chaleur et trop doux pour être appelé indifférence.",
      '"Encore vivant. Cela signifie soit tu apprends, soit la tombe a mal écrit ton nom pour un autre jour. Je te recommande de ne pas devenir arrogant sur aucune des possibilités."',
    ],
    acceptLabel: 'Écouter',
    rejectLabel: 'Partir',
    rewardScore: 5,
  },
  'sterling-fisher': {
    pages: [
      "Une silhouette usée est accroupie près d'une canne pliable, observant l'eau avec la quietude patiente de quelqu'un à qui on a dit que l'océan écoute.",
      '"L\'eau profonde ne pardonne pas la vitesse. Mangez vite d\'abord. Tu veux du poisson ? Apprends à attendre."',
      '"J\'ai une tâche pour toi. Cinq poissons dans l\'océan submergé. Pas pour moi -- pour ceux à la maison qui ne goûtent pas de viande propre depuis trop longtemps."',
    ],
    repeatPages: [
      "Sterling ajuste sa ligne sans lever les yeux. L'eau bouge avec quelque chose qui ressemble presque à de la patience.",
      '"Tu continues à chasser ? Bien. L\'eau se souvient de qui revient. Respecte ça plus que la plupart des choses d\'en bas."',
    ],
    acceptLabel: 'Accepter la chasse',
    rejectLabel: "Ce n'est pas mon type d'eau",
    questId: 'fisherman',
  },
  'road-survey': {
    pages: [
      '"Excuse-moi ! Sur dix, à quel point es-tu satisfait d\'être un serpent ?"',
      '"Pas besoin de te justifier. C\'est surtout le chiffre qui nous intéresse."',
    ],
    acceptLabel: 'Écouter',
    rejectLabel: 'Continuer sa route',
  },
  'wrong-maze': {
    pages: ['"Oh ! Pardon. Je me suis trompé de partie."'],
    acceptLabel: 'Au revoir',
    rejectLabel: 'Continuer sa route',
  },
  lawnmower: {
    pages: [
      '"Tu as vu le Vieux Serpent Sage ?"',
      "\"Il me doit une tondeuse. Enfin, paraît-il. Ma femme pense que je l'ai prêtée à quelqu'un d'autre.\"",
    ],
    acceptLabel: 'Lui souhaiter bonne chance',
    rejectLabel: 'Continuer sa route',
  },
  'traveling-card-seller': {
    pages: [
      '"Je vends des cartes. Très pratiques à transporter. Surtout quand on n\'a pas de poches."',
      '"Tiens, prends-en une. Si ça te plaît, cherche un marchand en ville."',
    ],
    acceptLabel: 'Prendre la carte',
    rejectLabel: 'Continuer sa route',
  },
  'apple-researcher': {
    pages: [
      '"Excuse-moi. Tu AIMES vraiment les pommes ?"',
      '"Pardon, je fais une étude. Personne ne pose la question aux serpents."',
    ],
    acceptLabel: 'Écouter',
    rejectLabel: 'Continuer sa route',
  },
  'lost-tourist': {
    pages: [
      '"C\'est par ici, la Provence ?"',
      '"Mon mari disait qu\'on aurait dû tourner à gauche il y a dix-sept dimensions."',
    ],
    acceptLabel: 'Lui souhaiter bonne chance',
    rejectLabel: 'Continuer sa route',
  },
  'roadside-pilgrim': {
    pages: [
      '"Oh ! Un serpent qui parle. Ma mère m\'avait toujours dit que j\'en rencontrerais un."',
      '"Elle disait aussi que j\'épouserais un dentiste. Toujours rien."',
    ],
    acceptLabel: 'Saluer',
    rejectLabel: 'Continuer sa route',
  },
  'royal-servant': {
    pages: [
      '"Oh ! Un serpent !"',
      '"Pardon. Ça fait des années que je ne fais plus la révérence. Mes genoux s\'en souviennent."',
    ],
    acceptLabel: 'Parler',
    rejectLabel: 'Continuer sa route',
  },
  'ordinary-accountant': {
    pages: ['"Rien d\'étrange chez moi, mon vieux."', '"Je profite juste du labyrinthe."'],
    acceptLabel: "D'accord",
    rejectLabel: 'Continuer sa route',
  },
  'goblin-investor': {
    pages: [
      '"Tu connais le SnakeCoin ?"',
      '"Complètement décentralisé. Personne ne sait où va l\'argent."',
    ],
    acceptLabel: 'Non merci',
    rejectLabel: 'Continuer sa route',
  },
  'retired-soldier': {
    pages: [
      '"Autrefois, je traversais ces endroits avec une douzaine de soldats."',
      '"Maintenant, je profite de la balade. C\'est bien plus calme."',
    ],
    acceptLabel: 'Lui souhaiter le meilleur',
    rejectLabel: 'Continuer sa route',
  },
  'hungry-traveler': {
    pages: [
      '"Je marche depuis ce matin. Il y a un village dans le coin ?"',
      '"Pas grave. Je finirai par en trouver un."',
    ],
    acceptLabel: 'Lui souhaiter bonne chance',
    rejectLabel: 'Continuer sa route',
  },
  'free-sample': {
    pages: [
      '"Bonjour ! Je suis censé distribuer des échantillons. J\'en ai plus depuis trois salles."',
    ],
    acceptLabel: 'Lui souhaiter bonne chance',
    rejectLabel: 'Continuer sa route',
  },
  'procedural-injured-hunter': {
    pages: [
      '"Maudit ours. Je croyais qu\'il dormait."',
      '"Tu n\'aurais pas une potion de soin ? J\'en aurais bien besoin."',
    ],
    acceptLabel: 'Donner une potion de soin',
    rejectLabel: 'Continuer sa route',
  },
  'procedural-roadside-apothecary': {
    pages: [
      '"Salut ! Une potion de soin ? Quinze points. Elle a même une étiquette."',
      '"Bois-la quand tu es blessé. Pas avant. Les gens n\'arrêtent pas de faire ça."',
    ],
    acceptLabel: 'Acheter la potion (15 points)',
    rejectLabel: 'Continuer sa route',
  },
  'procedural-spell-introduction': {
    pages: [
      '"Tu as déjà voulu mettre le feu à quelque chose sans t\'en approcher ?"',
      '"Tiens, prends ce grimoire de trait de feu. Surveille ton mana. J\'ai appris à mes dépens."',
    ],
    acceptLabel: 'Prendre le grimoire',
    rejectLabel: 'Continuer sa route',
  },
  'procedural-card-traveler': {
    pages: [
      '"Je vends des cartes. Dix points pour une au hasard. Pas le droit de regarder."',
      '"Tu peux tomber sur un truc génial ou profondément perturbant. C\'est ça, les cartes."',
    ],
    acceptLabel: 'Acheter une carte (10 points)',
    rejectLabel: 'Continuer sa route',
  },
  'procedural-retired-guard': {
    pages: [
      '"Pas de collier. Tant mieux. Je n\'ai plus la patience pour les affaires royales."',
      '"Je me promène. Plus personne ne me dit où me poster."',
    ],
    acceptLabel: 'Lui souhaiter le meilleur',
    rejectLabel: 'Continuer sa route',
  },
  'procedural-passing-fisher': {
    pages: [
      '"Tu connais un bon coin pour pêcher ?"',
      '"Hier, j\'ai pris trois poissons. Deux se sont échappés et le troisième était une chaussure."',
    ],
    acceptLabel: 'Lui souhaiter bonne chance',
    rejectLabel: 'Continuer sa route',
  },
  'procedural-road-companion': {
    pages: [
      '"Ça te dérange si je marche avec toi un moment ? Les routes sont plus tranquilles à deux."',
      '"Jusqu\'au prochain village, en tout cas. J\'ai des choses à faire."',
    ],
    acceptLabel: 'Voyager ensemble',
    rejectLabel: 'Continuer sa route',
  },
  'procedural-roadside-brewer': {
    pages: [
      '"Je vendais des remèdes miracles. En fait, les gens voulaient juste guérir."',
      '"Dix ans d\'alchimie pour coller des étiquettes sur des bouteilles."',
    ],
    acceptLabel: 'Écouter',
    rejectLabel: 'Continuer sa route',
  },
  'procedural-retired-bandit': {
    pages: [
      '"Avant, je détroussais les voyageurs. J\'avais un couteau très persuasif."',
      '"Maintenant, j\'ai un genou douloureux tout aussi persuasif. Drôle de chose."',
    ],
    acceptLabel: 'Lui souhaiter le meilleur',
    rejectLabel: 'Continuer sa route',
  },
  'procedural-lost-pilgrim': {
    pages: [
      '"J\'ai promis aux cieux de marcher jusqu\'à trouver une réponse."',
      '"Pour l\'instant, la réponse semble être des ampoules."',
    ],
    acceptLabel: 'Lui souhaiter bonne chance',
    rejectLabel: 'Continuer sa route',
  },
  'procedural-traveling-companion': {
    pages: [
      '"Ça te dérange si je marche avec toi un peu ? La route est longue quand on est seul."',
      '"Pas de grande expédition. Jusqu\'au prochain village, ou quelques salles."',
    ],
    acceptLabel: 'Marcher ensemble',
    rejectLabel: 'Continuer sa route',
  },
  'procedural-amateur-wizard': {
    pages: [
      '"J\'étudie la magie. Mon professeur dit que j\'ai un don naturel pour produire de la fumée."',
      '"Apparemment, le feu est censé S\'ÉLOIGNER de toi."',
    ],
    acceptLabel: 'Lui souhaiter bonne chance',
    rejectLabel: 'Continuer sa route',
  },
  'procedural-roadside-gambler': {
    pages: [
      '"Une partie ? J\'ai passé une excellente matinée et statistiquement ma chance va forcément continuer."',
    ],
    acceptLabel: 'Jouer aux cartes',
    rejectLabel: 'Continuer sa route',
  },
  'procedural-former-bandit': {
    pages: [
      '"Je détroussais les voyageurs. J\'ai arrêté. Trop de marche, pas assez de vols."',
      '"En fait, marcher est agréable quand on ne porte pas une armoire volée."',
    ],
    acceptLabel: 'Parler',
    rejectLabel: 'Continuer sa route',
  },
  'procedural-royal-theorist': {
    pages: [
      '"Tu as déjà vu le Roi et le Vieux Serpent Sage dans la même salle ?"',
      '"Non ? Exactement. Moi non plus, mais ce n\'est pas la question."',
    ],
    acceptLabel: 'Acquiescer poliment',
    rejectLabel: 'Continuer sa route',
  },
  'procedural-pilgrim-doubt': {
    pages: [
      "\"J'entends des histoires d'anges qui ressuscitent les gens. Que font-ils de quelqu'un qui est très content d'être mort ?\"",
      '"Enfin, je cherche un sanctuaire. Bonne chance sur la route."',
    ],
    acceptLabel: 'Lui souhaiter le meilleur',
    rejectLabel: 'Continuer sa route',
  },
  'procedural-roads-scholar': {
    pages: [
      '"Je cartographie les routes. Chaque fois que je crois avoir fini, quelqu\'un ouvre un nouveau chemin."',
      '"Ton espèce doit avoir un sens de l\'orientation formidable. Ou une mémoire déplorable."',
    ],
    acceptLabel: 'Bavarder',
    rejectLabel: 'Continuer sa route',
  },
  'procedural-tome-reseller': {
    pages: [
      '"Grimoire de trait de feu, vingt-cinq points. D\'occasion, mais j\'ai vérifié les pages importantes."',
      '"Les traces de brûlure étaient déjà là quand je l\'ai acheté."',
    ],
    acceptLabel: 'Acheter le grimoire (25 points)',
    rejectLabel: 'Continuer sa route',
  },
  'procedural-secondhand-potioneer': {
    pages: [
      '"Potion de soin, douze points. Je ne les fabrique pas moi-même, si c\'est ta question."',
      '"Non, je ne reprends pas les bouteilles vides."',
    ],
    acceptLabel: 'Acheter la potion (12 points)',
    rejectLabel: 'Continuer sa route',
  },
  'procedural-traveling-musician': {
    pages: [
      "\"J'écris une chanson sur ces routes. Le refrain, c'est « à gauche, à gauche, non, l'autre gauche ».\"",
      '"Tu as l\'air de quelqu\'un qui a déjà inspiré un couplet ou deux."',
    ],
    acceptLabel: 'Écouter',
    rejectLabel: 'Continuer sa route',
  },
  'procedural-insurance-salesman': {
    pages: [
      '"Tu as pensé à une assurance serpent ? On couvre la perte soudaine de queue, sauf dans toutes les situations où on perd normalement sa queue."',
      '"Oh oui. C\'est très populaire en théorie."',
    ],
    acceptLabel: 'Décliner poliment',
    rejectLabel: 'Continuer sa route',
  },
  'procedural-weary-traveler': {
    pages: [
      '"Bonjour. Ou bonsoir. J\'ai perdu le fil."',
      '"Belle journée pour aller absolument nulle part en particulier."',
    ],
    acceptLabel: 'Saluer',
    rejectLabel: 'Continuer sa route',
  },
  'goblin-nackle-receipts': {
    pages: [
      'Un gobelin est accroupi sur un registre plus grand que son torse, mâchonnant un coin de page avec un profond ressentiment professionnel.',
      '"Serpent pas de poches. Pas de chaussures. Serpent veut marché honnête ? Ha ! Mauvaise forme pour les affaires."',
      '"Prends carte-reçu. Elle ne prouve rien, donc très pratique. Utilise-la mal, utilise-la méchamment."',
    ],
    repeatPages: [
      "Nackle agite une page humide comme le drapeau d'un petit royaume condamné.",
      '"Plus de papier gratuit, long ventre. Maintenant ça coûte du sang ou des dents."',
    ],
    acceptLabel: 'Prendre la carte',
    rejectLabel: 'Siffler',
  },
  'goblin-mott-warning': {
    pages: [
      'Un gobelin regarde derrière un bouclier de cuisine fendu, avec le sourire de qui voit un piège devenir instructif.',
      '"Serpent va vite, serpent meurt tout plat. Mott a vu. Mott a ri avec respect."',
      '"Prends miette brillante de points. Achète protection plus tard. Ou pas. Serpents morts font clients silencieux."',
    ],
    acceptLabel: 'Prendre la miette',
    rejectLabel: 'Ignorer',
  },
  'goblin-vellum-debt': {
    pages: [
      "Un greffier gobelin se tient près d'un sac d'os triés par taille, tapotant ses dents avec une plume.",
      '"Mauvaise chose arrivée. Tampon du registre parti. Peut-être a marché. Peut-être volé. Peut-être Vellum-Fang l\'a perdu et jamais avouera."',
      '"Serpent trouve tampon, le rapporte. Gobelins arrêtent de dire serpent est tube inutile. Peut-être."',
    ],
    repeatPages: [
      'Vellum-Fang te regarde comme une dette qui aurait appris à marcher.',
      '"Tampon d\'abord. Parler après. Ordre civilisé."',
    ],
    acceptLabel: 'Accepter la commission',
    rejectLabel: 'Refuser',
  },
  'maribel-cardwright': {
    pages: [
      'Maribel est assise derrière une mallette fendue remplie de cartes peintes, enveloppées de papier ciré et de vieilles superstitions.',
      '"Les cartes sont honnêtes comme les couteaux. Elles ne te ruinent que si tu prétends qu\'elles ne coupent pas."',
      '"Prends-en une. Constitue un petit jeu. Perds avec élégance, puis apprends avec ce qui te reste de dignité."',
    ],
    repeatPages: [
      'Maribel tapote deux fois la mallette et sourit comme une croupière qui entend le tonnerre approcher.',
      '"Une autre carte pour la route. Ne dépense pas toute ta prudence en une seule main."',
    ],
    acceptLabel: 'Prendre la carte',
    rejectLabel: 'Passer',
  },
  'osric-window': {
    pages: [
      "Osric pose cinq cartes sur un bouclier brisé et mesure l'écart entre elles comme un chirurgien qui décide où l'histoire doit faire mal.",
      '"Trop peu de points, c\'est la lâcheté. Trop de points, la vanité. Seul le bon nombre a des manières."',
      '"Assieds-toi. Une table. Une leçon. Si Freak Dennis écoute, qu\'il apprenne la peur par l\'arithmétique."',
    ],
    repeatPages: [
      'Osric a déjà distribué les cartes avant ton arrivée.',
      '"Encore. La fenêtre ne s\'ouvre que pour les serpents prêts à viser."',
    ],
    acceptLabel: 'Jouer',
    rejectLabel: 'Partir',
  },
  'lavender-farmer': {
    pages: [
      "Une silhouette burinée, en chemise de lin délavée au soleil, s'agenouille parmi les fleurs violettes et fredonne une berceuse aux abeilles.",
      '"La lavande se souvient de ce que le serpent oublie. Chaque passage renforce son parfum, ou peut-être apprends-tu à écouter."',
      '"Apporte-moi un cadeau de patience. Une pomme tranquille, qui ne court ni ne mord, et je te montrerai ce que les champs enseignent."',
    ],
    repeatPages: [
      "Le fermier se redresse lentement, époussette ses genoux et te regarde avec le calme de qui n'a rien à prouver.",
      '"Les champs ne se pressent pas. Toi non plus. Enfin, plus facile à dire quand on n\'est pas fait d\'écailles et de faim."',
    ],
    acceptLabel: 'Offrir de la patience',
    rejectLabel: 'Écouter en silence',
  },
  'wine-merchant': {
    pages: [
      "Une silhouette ronde aux lèvres violettes et au gilet de velours se tient près d'un chariot d'amphores, agitant un verre invisible avec gravité théâtrale.",
      '"Ah ! Un connaisseur ! Ou au moins quelqu\'un au cou assez long pour atteindre les bons millésimes. As-tu déjà goûté un raisin qui riposte ?"',
      '"Il me faut un échantillon des vignes profondes. En bas, où les racines boivent aux vieilles sources. Rapporte-moi une bouteille qui se souvient du soleil."',
    ],
    repeatPages: [
      "Le marchand boit théâtralement dans un verre vide et acquiesce, comme si l'air lui-même s'était amélioré.",
      '"Te revoilà. Bien. Les amphores sont patientes, ma curiosité non. As-tu trouvé les vignes profondes ?"',
    ],
    acceptLabel: 'Chercher les vignes profondes',
    rejectLabel: 'Je préfère le cidre',
  },
  'heron-spirit': {
    pages: [
      "Un grand héron gris reste immobile au bord d'un bassin de pierre, son reflet immobile malgré la lavande qui oscille.",
      '"Tu marches sur deux pattes et appelles ça le progrès. Je me tiens sur une et appelle ça la patience. Voyons qui est supérieur."',
      '"Frappe juste, petit serpent. Le bassin a avalé bien des gens qui ont pris l\'immobilité pour de la faiblesse."',
    ],
    repeatPages: [
      "Le héron ne cligne pas des yeux. Il n'en a pas besoin. Il attend depuis plus longtemps que tu ne vis.",
      "\"Tu combats comme une créature qui n'a jamais connu le silence. Comme c'est épuisant. Comme c'est humain.\"",
    ],
    acceptLabel: 'Accepter le défi',
    rejectLabel: 'Hésiter',
  },
  'cheese-monger': {
    pages: [
      "Une silhouette robuste, à la barbe capable d'abriter une petite famille, se tient derrière un comptoir couvert de meules à divers stades d'affinage.",
      '"Ah, un serpent ! Enfin quelqu\'un qui apprécie la lente transformation. Ton espèce comprend le vieillissement mieux que toute autre."',
      '"Celui-ci s\'affine depuis avant que ton arrière-grand-mère ait des opinions. Goûte. Ça a le goût du temps et de l\'obstination."',
    ],
    repeatPages: [
      "Le fromager coupe un morceau si vieux qu'il semble soupirer.",
      '"Tu as l\'air d\'apprécier la complexité. Cette meule a vu plus de saisons que toute ta lignée."',
    ],
    acceptLabel: 'Goûter le fromage affiné',
    rejectLabel: 'Passer respectueusement',
  },
  'provençal-poet': {
    pages: [
      'Une silhouette mince en chemise bleue délavée est assise sur un muret, jouant du luth et composant des vers au vent de lavande.',
      '"Serpent, serpent, lové et brillant, dis-moi ce que t\'offre ce soir la vallée ensoleillée."',
      '"J\'écris une épopée. Le Grand Serpent de Provence. Il lui faut un vers sur le courage, ou la faim, ou les deux."',
    ],
    repeatPages: [
      'Le barde joue un accord mélancolique et observe un papillon se poser sur le luth avant de repartir.',
      '"Ton histoire s\'écrit déjà. La lavande enregistre tout, même ce que tu oublies."',
    ],
    acceptLabel: 'Partager ton histoire',
    rejectLabel: 'Je ne suis pas une muse',
  },
  'third-wave-barista': {
    pages: [
      "Une silhouette dans un tablier plus lourd que son fierté s'appuie sur un chariot de marmites en cuivre, lisant ton approche comme on lit un sac de grains : avec inquiétude.",
      "\"Tu veux l'habituel ? C'est un crime dans cette ville. Ici, on fait un vrai cold brew. Dix-neuf heures. Sur glace. Sous la pluie. C'est la seule chose qui garde le bruine honnête.\"",
      '"Bois-le lentement. La ville file à toute vitesse pour que toi tu n\'aies pas à filer. La pluie a déjà décidé à quelle vitesse va aller aujourd\'hui."',
    ],
    repeatPages: [
      'Le barista toque la marmite de deux doigts et écoute, hochant la tête à une fréquence que tu ne peux pas entendre.',
      '"Tu es encore là. Le café continue de s\'améliorer par rancune. Toi aussi, tu devrais."',
    ],
    acceptLabel: 'Prendre le café',
    rejectLabel: 'Garde-toi au sec, garde-toi',
    rewardScore: 12,
  },
  'flying-fishmonger': {
    pages: [
      'Un vendeur aux épaules larges se tient derrière un comptoir mouillé, le vent dans le dos, et lance un poisson argenté en un arc parfait au-dessus de ta tête. Il atterrit, impossible, dans une caisse.',
      '"Attrape-en un, serpent. Pas de filet, pas de hameçon. Le poisson du détroit, le poisson de l\'air. Tu as quatre secondes et une paire d\'yeux. Fais-les compter."',
    ],
    repeatPages: [
      "Le poissonnier sourit avec la confiance mouillée de quelqu'un qui n'a jamais manqué une seule fois.",
      '"Lent aujourd\'hui. La pluie rend tout lent. Reviens quand le soleil se souviendra à quoi il sert."',
    ],
    acceptLabel: "Jouer à l'attrape",
    rejectLabel: 'Continuer ma route',
    rewardScore: 18,
  },
  'grunge-musician': {
    pages: [
      "Une silhouette voûtée dans une chemise de flanelle s'appuie contre un mur de briques avec un ampli cabossé, avec l'air d'avoir attendu que la pluie s'excuse pour quelque chose.",
      '"On avait un groupe. Trois accords. Le nom était une odeur, pas un mot -- aux enterrements, on continue de se tromper. J\'ai quitté le groupe avant que le groupe ne me quitte. La pluie et moi, on se comprenait mieux."',
      '"Joue fort, joue doucement, joue faux. La ville continuera de bruiner. C\'est le but."',
    ],
    repeatPages: [
      "Le musicien gratte trois accords, s'arrête, et fixe la flaque comme si elle lui devait un loyer.",
      '"La même chanson. Une nouvelle pluie. Tu serais surpris de ce qui change."',
    ],
    acceptLabel: 'Hocher la tête avec respect',
    rejectLabel: 'Ne pas regarder',
    rewardScore: 15,
  },
  'salmon-watcher': {
    pages: [
      "Une silhouette âgée se tient devant la rampe à poissons avec des jumelles et la patience d'un phare, regardant la ligne argentée monter.",
      '"Tu as déjà vu un million de personnes regarder un poisson ? Nous oui. Chaque printemps, tous, plantés dans la bruine, et le poisson s\'en fiche. C\'est la relation la plus honnête que je connaisse."',
      '"Regarde-en un qui monte. Ensuite tu comprendras la moitié de cette ville. L\'autre moitié, c\'est le café."',
    ],
    repeatPages: [
      "L'observateur tape doucement sur ses jumelles et les baisse, satisfait.",
      '"Ils continuent de monter. Ils le font toujours. C\'est pour ça qu\'on revient."',
    ],
    acceptLabel: 'Regarder ensemble',
    rejectLabel: 'Passer mon chemin',
    rewardScore: 12,
  },
  'orca-pod': {
    pages: [
      "Une forme noire comme un souffle retenu passe le long du mur de quai, immense et sans hâte, et la pluie semble s'organiser autour de sa traîne.",
      '"Ne salue pas. Ne crie pas. Ils ont déjà vu votre espèce et ont pris des notes. Reste immobile, et on te laissera être témoin."',
      "\"L'une d'elles émerge. Elle te regarde comme un phare regarde un navire. Tu es plus petit que tu ne le crois, et l'eau se souvient de tout.\"",
    ],
    repeatPages: [
      'La traîne est encore en train de rideler. Des mouettes tournent en cercle dans une dispute nerveuse.',
      "\"Ils ont pris le long chemin. Toujours. Le détroit est plus grand qu'il n'en a l'air, eux aussi.\"",
    ],
    acceptLabel: 'Rester immobile',
    rejectLabel: "Laisser de la place à l'eau",
    rewardScore: 25,
  },
  'rain-poet': {
    pages: [
      "Une silhouette sous un parapluie jaune est assise sur un banc mystérieusement sec, écrivant dans un petit carnet avec la gravité d'une table des marées.",
      "\"Les gens disent qu'il pleut toujours ici. Incorrect. Ça bruine. La pluie, c'est un événement ; la bruine, c'est une résidente. La ville ne sèche jamais, elle change juste de volume.\"",
      '"J\'écris une ligne par pouce de ciel gris. Tu es debout sur ma dernière strophe. Attention aux flaques -- elles sont portantes."',
    ],
    repeatPages: [
      'Le poète lève le carnet sans lever les yeux, montrant une page de petites phrases soignées.',
      '"Toi encore. La pluie a des opinions sur les habitués. Moi aussi."',
    ],
    acceptLabel: 'Laisser une ligne',
    rejectLabel: 'Contourner la strophe',
    rewardScore: 10,
  },
  'monorail-commuter': {
    pages: [
      "Un passager avec un café en carton et un billet d'une exposition universelle qui a fini il y a soixante ans regarde le monorail rétro-cool glisser depuis nulle part.",
      "\"J'y suis monté le jour de l'ouverture. J'y suis monté mardi dernier. Même voiture, même fenêtre, même pluie. Ici, l'avenir arrive à l'heure ; c'est le café qui est en avance.\"",
    ],
    repeatPages: [
      'Le passager boit une gorgée, regarde par la fenêtre, en boit une autre, comme si le skyline pouvait rater son arrêt.',
      '"Tu arriveras à ton arrêt. Tout dans cette ville arrive, à la fin. Même la pluie, à la fin."',
    ],
    acceptLabel: 'Monter avec',
    rejectLabel: 'Le regarder passer',
    rewardScore: 10,
  },
} as const;
