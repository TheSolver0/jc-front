import { DEFAULT_RULES } from "../engine/answer";
import type { CampaignDefinition, Hint, MissionDefinition } from "../engine/types";

/*
 * Campagne « Opération César ».
 *
 * Règles conservées du jeu d'origine : chiffre de César sur A–Z, le reste
 * du texte (espaces, ponctuation) est laissé intact. Les messages sont donc
 * écrits en majuscules sans accents, comme dans la version initiale.
 *
 * Mission 1 : test d'accès volontairement simple (un mot, clé 3).
 * Missions 1 à 9 : clé fournie. Missions 10 à 15 : clé à déduire d'une énigme.
 */

const success = { requirePlaintext: true as const, answerRules: DEFAULT_RULES };

const givenKeyHints = (shift: number): Hint[] => [
  {
    level: "orientation",
    text: "Chaque lettre du message a été avancée dans l'alphabet. Pour la retrouver, il faut reculer.",
  },
  {
    level: "investigation",
    text: `Reculez chaque lettre de ${shift} position${shift > 1 ? "s" : ""} dans l'alphabet. Arrivé à A, on repart de Z.`,
  },
  {
    level: "assistance",
    text: "Commencez par les mots courts (LE, LA, DE, A) : une fois décodés, ils confirment votre méthode et donnent le rythme.",
  },
];

const caesarRef = (shift: number) => ({ id: "caesar", params: { shift } });

const missions: MissionDefinition[] = [
  {
    id: "oc-01",
    number: 1,
    title: "Première transmission",
    briefing: [
      "Agent, nous allons tester votre capacité à déchiffrer une transmission. La clé est déjà connue.",
      "Le message tient en un seul mot. Chaque lettre a été décalée dans l'alphabet : retrouvez le mot d'origine.",
    ],
    algorithm: caesarRef(3),
    plaintext: "HELLO",
    key: "given",
    hints: [
      {
        level: "orientation",
        text: "Le message a été chiffré en avançant chaque lettre de trois positions. Pour le lire, il faut reculer.",
      },
      {
        level: "investigation",
        text: "Reculez chaque lettre de 3 positions : la première, K, devient H.",
      },
      {
        level: "assistance",
        text: "K → H, H → E, O → L. Le mot est une salutation connue dans le monde entier.",
      },
    ],
    success,
    debrief: [
      "Accès au terminal validé. Vous savez lire une transmission chiffrée.",
      "Pendant votre évaluation, la balise a émis un premier signal d'activation, déjà traité par nos analystes. La deuxième émission vous est confiée.",
    ],
  },
  {
    id: "oc-02",
    number: 2,
    title: "Courrier de nuit",
    briefing: [
      "Deuxième émission, quarante minutes après la première.",
      "Le décalage a changé. Le réseau varie ses clés à chaque message, mais notre source a pu transmettre la nouvelle.",
    ],
    algorithm: caesarRef(4),
    plaintext: "VOICI LE MESSAGE : LE COURRIER ARRIVE PAR LE TRAIN DE NUIT.",
    key: "given",
    hints: givenKeyHints(4),
    success,
    debrief: [
      "Un courrier. Quelqu'un transporte physiquement un objet ou un document.",
      "Les équipes de terrain surveillent désormais les gares de la ville.",
    ],
  },
  {
    id: "oc-03",
    number: 3,
    title: "Signe de reconnaissance",
    briefing: [
      "Le réseau décrit son contact. Ce détail peut permettre à nos équipes de l'identifier sur le quai.",
    ],
    algorithm: caesarRef(7),
    plaintext: "LE CONTACT PORTERA UN MANTEAU GRIS ET UN JOURNAL PLIE.",
    key: "given",
    hints: givenKeyHints(7),
    success,
    debrief: [
      "Manteau gris, journal plié. Le signalement est transmis à toutes les équipes.",
    ],
  },
  {
    id: "oc-04",
    number: 4,
    title: "Le lieu",
    briefing: [
      "Une transmission courte, émise depuis un autre point de la ville.",
      "Elle contient probablement un lieu et une heure.",
    ],
    algorithm: caesarRef(10),
    plaintext: "RENDEZ-VOUS AU QUAI NEUF, VINGT-TROIS HEURES PRECISES.",
    key: "given",
    hints: givenKeyHints(10),
    success,
    debrief: [
      "Quai neuf, vingt-trois heures. Une équipe est en route.",
      "Les tirets et la ponctuation n'ont pas été chiffrés : le procédé ne touche que les lettres.",
    ],
  },
  {
    id: "oc-05",
    number: 5,
    title: "Méfiance",
    briefing: [
      "Le rendez-vous du quai neuf n'a pas eu lieu. Le contact ne s'est jamais présenté.",
      "Une nouvelle transmission vient d'être interceptée. Le ton a changé.",
    ],
    algorithm: caesarRef(13),
    plaintext: "NE FAITES CONFIANCE A PERSONNE. L'AGENCE NOUS SURVEILLE.",
    key: "given",
    hints: givenKeyHints(13),
    success,
    debrief: [
      "Ils savent que nous écoutons. Le rendez-vous a été annulé à temps.",
      "Question : comment l'ont-ils appris ?",
    ],
  },
  {
    id: "oc-06",
    number: 6,
    title: "Le dossier",
    briefing: [
      "Nos analystes ont isolé un mot qui revient dans les communications du réseau : ARGUS.",
      "ARGUS est le nom d'un dossier classé de l'agence.",
    ],
    algorithm: caesarRef(1),
    plaintext: "LE DOSSIER ARGUS A ETE COPIE. L'ORIGINAL RESTE AU COFFRE.",
    key: "given",
    hints: givenKeyHints(1),
    success,
    debrief: [
      "Le dossier ARGUS a été copié. L'objet transporté par le courrier, c'est lui.",
      "Seules les personnes ayant accès au coffre de l'agence ont pu le faire.",
    ],
  },
  {
    id: "oc-07",
    number: 7,
    title: "Corbeau",
    briefing: [
      "Message plus long, émis tard dans la nuit. Il évoque la source du réseau.",
    ],
    algorithm: caesarRef(19),
    plaintext:
      "NOTRE SOURCE A L'INTERIEUR S'APPELLE CORBEAU. ELLE NE DOIT JAMAIS ETRE NOMMEE EN CLAIR.",
    key: "given",
    hints: givenKeyHints(19),
    success,
    debrief: [
      "CORBEAU. Une source à l'intérieur de l'agence.",
      "Cette information reste entre nous, agent. Ne la partagez avec personne d'autre.",
    ],
  },
  {
    id: "oc-08",
    number: 8,
    title: "Changement de protocole",
    briefing: [
      "Le réseau réagit. Cette transmission est adressée à tous ses agents.",
    ],
    algorithm: caesarRef(22),
    plaintext:
      "CHANGEMENT DE PROTOCOLE : LES PROCHAINES CLES NE SERONT PLUS TRANSMISES. CHAQUE AGENT DEVRA LES DEDUIRE.",
    key: "given",
    hints: givenKeyHints(22),
    success,
    debrief: [
      "Les clés ne circuleront plus. Notre source ne pourra plus nous les fournir.",
      "Il faudra les déduire comme le font leurs agents.",
    ],
  },
  {
    id: "oc-09",
    number: 9,
    title: "Dernière clé connue",
    briefing: [
      "C'est la dernière transmission dont nous possédons la clé.",
      "Prenez le temps de la lire : elle explique comment le réseau va cacher ses prochaines clés.",
    ],
    algorithm: caesarRef(25),
    plaintext:
      "DERNIER MESSAGE AVEC CLE CONNUE. A PARTIR DE MAINTENANT, CHERCHEZ LA CLE DANS LES DOCUMENTS QUE NOUS LAISSONS DERRIERE NOUS. L'AGENCE NE COMPRENDRA RIEN.",
    key: "given",
    hints: [
      {
        level: "orientation",
        text: "Un décalage de 25, c'est presque un tour complet de l'alphabet.",
      },
      {
        level: "investigation",
        text: "Reculer de 25 revient à avancer d'une seule lettre : B devient C, Z devient A.",
      },
      {
        level: "assistance",
        text: "Le premier mot chiffré, CDQMHDQ, devient DERNIER.",
      },
    ],
    success,
    debrief: [
      "Les clés seront dissimulées dans des documents, des notes, des photos.",
      "Désormais, avant chaque message, il faudra résoudre une énigme. Les pièces saisies par nos équipes seront versées au dossier.",
    ],
  },

  /* --------------------------- Clés cachées --------------------------- */
  {
    id: "oc-10",
    number: 10,
    title: "La note du courrier",
    briefing: [
      "Une équipe a fouillé la consigne de la gare. Elle y a trouvé une note manuscrite, glissée dans un guide touristique.",
      "Une nouvelle transmission a été émise une heure plus tard. Sans la clé, elle est illisible.",
    ],
    algorithm: caesarRef(12),
    plaintext: "LE COURRIER A CHANGE D'ITINERAIRE. IL PASSERA PAR LE VIEUX PHARE.",
    key: "hidden",
    enigma: {
      type: "logic",
      prompt:
        "La note décrit la clé du prochain message sans jamais l'écrire. C'est la méthode annoncée par le réseau.",
      evidence: [
        {
          kind: "note",
          title: "Note manuscrite",
          meta: "Consigne n° 214 · Gare centrale",
          lines: [
            "Pour la prochaine, souviens-toi :",
            "— elle est plus petite que l'alphabet ;",
            "— c'est un multiple de quatre ;",
            "— elle s'écrit avec deux chiffres, aucun n'est zéro ;",
            "— additionne-les, tu obtiens trois.",
          ],
        },
      ],
      question: "Quel décalage la note décrit-elle ?",
    },
    hints: [
      {
        level: "orientation",
        text: "Chaque ligne de la note élimine des possibilités. L'alphabet compte 26 lettres.",
      },
      {
        level: "investigation",
        text: "Listez les multiples de quatre inférieurs à 26 qui s'écrivent avec deux chiffres : 12, 16, 20, 24.",
      },
      {
        level: "assistance",
        text: "Parmi 12, 16, 20 et 24, un seul a des chiffres non nuls dont la somme vaut trois.",
      },
    ],
    success,
    debrief: [
      "Le vieux phare, sur la côte nord. Il est désaffecté depuis des années.",
      "Pourtant, cette nuit, sa lanterne clignote.",
    ],
  },
  {
    id: "oc-11",
    number: 11,
    title: "Le phare",
    briefing: [
      "La lanterne du vieux phare émet des éclats lumineux. Une équipe d'observation a chronométré les intervalles entre chaque éclat.",
      "La série s'interrompt avant la fin. Le réseau compte sur ses agents pour la compléter.",
    ],
    algorithm: caesarRef(21),
    plaintext:
      "LE PHARE EMETTRA LE SIGNAL. LA LETTRE DE FLORENCE CONTIENT LA SUITE.",
    key: "hidden",
    enigma: {
      type: "sequence",
      prompt:
        "La clé est l'intervalle manquant, en secondes. Les éclats suivent une règle : trouvez-la.",
      evidence: [
        {
          kind: "log",
          title: "Relevé d'observation",
          meta: "Poste nord · 02:10 → 02:14",
          head: ["Éclat", "Intervalle (s)"],
          rows: [
            ["1 → 2", "1"],
            ["2 → 3", "1"],
            ["3 → 4", "2"],
            ["4 → 5", "3"],
            ["5 → 6", "5"],
            ["6 → 7", "8"],
            ["7 → 8", "13"],
            ["8 → 9", "?"],
          ],
        },
      ],
      question: "Quel est l'intervalle manquant ?",
    },
    hints: [
      {
        level: "orientation",
        text: "Les intervalles ne sont pas aléatoires : chacun dépend de ceux qui le précèdent.",
      },
      {
        level: "investigation",
        text: "Comparez 2 avec 1 et 1, puis 3 avec 1 et 2. Que remarquez-vous ?",
      },
      {
        level: "assistance",
        text: "Chaque intervalle est la somme des deux précédents. Il suffit d'additionner les deux derniers.",
      },
    ],
    success,
    debrief: [
      "Une lettre, signée Florence. Nos équipes l'ont saisie ce matin dans une boîte postale louée sous un faux nom.",
      "Elle a été versée au dossier de la prochaine mission.",
    ],
  },
  {
    id: "oc-12",
    number: 12,
    title: "La lettre de Florence",
    briefing: [
      "En apparence, une lettre de famille sans intérêt.",
      "Le réseau a annoncé que la clé s'y trouve. Lisez-la autrement.",
    ],
    algorithm: caesarRef(9),
    plaintext: "LA REMISE AURA LIEU EN FACE DE LA GARE. SURVEILLEZ LES FENETRES.",
    key: "hidden",
    enigma: {
      type: "document",
      prompt:
        "Le texte de la lettre est banal. Ce qui compte est caché dans sa forme.",
      evidence: [
        {
          kind: "letter",
          title: "Lettre saisie",
          meta: "Boîte postale 77 · cachet illisible",
          lines: [
            "Cher cousin, le temps est enfin revenu au beau.",
            "Les enfants passent leurs journées au jardin.",
            "Élise a commencé ses cours de piano.",
            "Nous pensons venir te voir au printemps.",
            "En attendant, porte-toi bien.",
            "Un baiser de toute la famille,",
            "Florence",
          ],
        },
      ],
      question: "Quelle clé la lettre dissimule-t-elle ?",
    },
    hints: [
      {
        level: "orientation",
        text: "Ne lisez pas les phrases. Regardez la lettre de loin, comme un bloc.",
      },
      {
        level: "investigation",
        text: "Un procédé classique : un mot se forme verticalement, au début de chaque ligne.",
      },
      {
        level: "assistance",
        text: "Les initiales des lignes forment deux mots. Le second est un nombre écrit en toutes lettres.",
      },
    ],
    success,
    debrief: [
      "La remise du dossier aura lieu en face de la gare. Un immeuble y fait face.",
      "Nos équipes ont photographié sa façade cette nuit.",
    ],
  },
  {
    id: "oc-13",
    number: 13,
    title: "Les fenêtres",
    briefing: [
      "Photographie prise à 03:12 depuis le parvis de la gare.",
      "Le réseau a demandé à ses agents de « surveiller les fenêtres ». La clé du prochain message est dans l'image.",
    ],
    algorithm: caesarRef(8),
    plaintext:
      "MERCURE VOYAGE SOUS UN FAUX NOM. CONSULTEZ LE REGISTRE DE L'HOTEL DU NORD.",
    key: "hidden",
    enigma: {
      type: "visual",
      prompt:
        "En pleine nuit, l'immeuble devrait être éteint. Certaines fenêtres sont pourtant allumées.",
      evidence: [
        {
          kind: "image",
          title: "Cliché de surveillance",
          meta: "Objectif 85 mm · 03:12",
          visual: "facade",
          alt: "Façade d'immeuble de nuit, cinq étages de quatre fenêtres, certaines éclairées en ambre.",
        },
      ],
      question: "Combien de fenêtres sont allumées ?",
    },
    hints: [
      {
        level: "orientation",
        text: "La consigne du réseau était littérale : surveillez les fenêtres.",
      },
      {
        level: "investigation",
        text: "Seules les fenêtres éclairées en ambre comptent. Le lampadaire de la rue n'est pas une fenêtre.",
      },
      {
        level: "assistance",
        text: "Comptez étage par étage, de haut en bas, puis additionnez.",
      },
    ],
    success,
    debrief: [
      "MERCURE : c'est le nom de code du courrier.",
      "Les équipes ont obtenu le registre de l'Hôtel du Nord et le billet de train trouvé dans sa chambre.",
    ],
  },
  {
    id: "oc-14",
    number: 14,
    title: "Hôtel du Nord",
    briefing: [
      "Trois pièces ont été saisies. Aucune ne contient la clé à elle seule.",
      "Le réseau a laissé une consigne à MERCURE : c'est elle qui indique comment les combiner.",
    ],
    algorithm: caesarRef(15),
    plaintext:
      "CORBEAU REMETTRA LE DOSSIER DEMAIN. IL TRAVAILLE AU TROISIEME ETAGE DE L'AGENCE.",
    key: "hidden",
    enigma: {
      type: "crossref",
      prompt:
        "Recoupez les documents. Attention : certaines informations ne servent à rien.",
      evidence: [
        {
          kind: "note",
          title: "Consigne pour MERCURE",
          meta: "Trouvée sous la doublure d'une valise",
          lines: [
            "La clé : le jour de ton arrivée à l'hôtel,",
            "moins le numéro de la voie de ton train.",
          ],
        },
        {
          kind: "log",
          title: "Registre de l'Hôtel du Nord",
          meta: "Novembre",
          head: ["Ch.", "Nom", "Arrivée", "Départ"],
          rows: [
            ["4", "M. Delmas", "17", "19"],
            ["7", "M. Fabre (Mercure)", "18", "21"],
            ["9", "Mme Roussel", "18", "20"],
            ["12", "M. Kessler", "20", "22"],
          ],
        },
        {
          kind: "note",
          title: "Billet de train",
          meta: "Retrouvé chambre 7",
          lines: [
            "Train 6127 · Voiture 11 · Place 42",
            "Départ voie 3",
            "Arrivée gare centrale, voie 8",
          ],
        },
      ],
      question: "Quelle est la clé de MERCURE ?",
    },
    hints: [
      {
        level: "orientation",
        text: "La consigne est la seule pièce qui explique le calcul. Les deux autres fournissent les nombres.",
      },
      {
        level: "investigation",
        text: "Dans le registre, seule la ligne de MERCURE compte. Sur le billet, la voie de son train est celle du départ.",
      },
      {
        level: "assistance",
        text: "MERCURE est arrivé le 18. Son train est parti de la voie 3.",
      },
    ],
    success,
    debrief: [
      "CORBEAU travaille au troisième étage de l'agence. C'est l'étage de la direction des opérations.",
      "Il reste une transmission. La dernière.",
    ],
  },
  {
    id: "oc-15",
    number: 15,
    title: "Le dernier verrou",
    briefing: [
      "Dernière transmission du réseau avant la remise du dossier.",
      "Le réseau considère que seul un agent ayant suivi toute l'opération pourra l'ouvrir.",
    ],
    algorithm: caesarRef(6),
    plaintext:
      "CORBEAU EST LE SUPERVISEUR ADJOINT. ARRETEZ-LE AVANT L'AUBE. FIN DE TRANSMISSION.",
    key: "hidden",
    enigma: {
      type: "crossref",
      prompt:
        "La consigne renvoie à des clés que vous avez déjà trouvées. Consultez vos missions précédentes.",
      evidence: [
        {
          kind: "note",
          title: "Dernière consigne",
          meta: "Émise en clair, 04:51",
          lines: [
            "Prends la clé de l'hôtel.",
            "Retire-lui la clé de la lettre.",
            "Ce qui reste ouvre le dernier verrou.",
          ],
        },
      ],
      question: "Quelle est la clé du dernier verrou ?",
    },
    hints: [
      {
        level: "orientation",
        text: "L'hôtel et la lettre : ce sont deux de vos missions précédentes.",
      },
      {
        level: "investigation",
        text: "La lettre de Florence est la mission 12, l'Hôtel du Nord la mission 14. Leurs clés sont consignées au quartier général.",
      },
      {
        level: "assistance",
        text: "Clé de la mission 14 moins clé de la mission 12.",
      },
    ],
    success,
    debrief: [
      "Le superviseur adjoint. L'homme qui avait accès au coffre, et à nos écoutes.",
      "Une équipe l'a interpellé à 05:40, le dossier ARGUS dans sa serviette.",
      "Opération César terminée. Beau travail, agent.",
    ],
  },
];

export const operationCesar: CampaignDefinition = {
  id: "operation-cesar",
  title: "Opération César",
  subtitle: "Campagne I",
  synopsis:
    "Un réseau clandestin communique en chiffre de César. Interceptez ses transmissions, retrouvez ses clés, remontez jusqu'à sa source.",
  missions,
};
