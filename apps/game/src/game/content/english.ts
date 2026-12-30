import type { CampaignDefinition, Enigma, EvidenceItem } from "../engine/types";
type Narrative = {
  title: string;
  briefing: string[];
  debrief: string[];
  hints?: string[];
  enigma?: Partial<Enigma>;
};
const english: Record<string, Narrative> = {
  "oc-01": {
    title: "First transmission",
    briefing: [
      "Agent, we are testing your ability to decrypt a transmission. The key is already known.",
      "The message is a single word. Each letter has been shifted in the alphabet. Recover the original word.",
    ],
    hints: [
      "The message was encrypted by moving each letter forward three places. Move backwards to read it.",
      "Move every letter back 3 positions: K becomes H.",
      "K → H, H → E, O → L. The word is a greeting known worldwide.",
    ],
    debrief: [
      "Terminal access confirmed. You can read an encrypted transmission.",
      "The beacon sent an activation signal during your assessment. Our analysts handled it. The second signal is yours.",
    ],
  },
  "oc-02": {
    title: "Night courier",
    briefing: [
      "Second signal, forty minutes after the first.",
      "The shift has changed. The network varies its keys, but our source supplied the new one.",
    ],
    debrief: [
      "A courier. Someone is physically carrying an object or document.",
      "Field teams are monitoring the city's stations.",
    ],
  },
  "oc-03": {
    title: "Recognition signal",
    briefing: [
      "The network describes its contact. This detail may let our teams identify them on the platform.",
    ],
    debrief: [
      "Grey coat, folded newspaper. The description goes to every team.",
    ],
  },
  "oc-04": {
    title: "The meeting point",
    briefing: [
      "A short transmission from another part of the city.",
      "It probably contains a place and time.",
    ],
    debrief: [
      "Platform nine, eleven p.m. A team is on its way.",
      "Hyphens and punctuation were left untouched: the cipher only affects letters.",
    ],
  },
  "oc-05": {
    title: "Suspicion",
    briefing: [
      "The meeting at platform nine never happened. The contact did not appear.",
      "We intercepted another transmission. The tone has changed.",
    ],
    debrief: [
      "They know we are listening. The meeting was cancelled in time.",
      "How did they find out?",
    ],
  },
  "oc-06": {
    title: "The dossier",
    briefing: [
      "Our analysts isolated a recurring word: ARGUS.",
      "ARGUS is an agency classified file.",
    ],
    debrief: [
      "The ARGUS file was copied. It is the object carried by the courier.",
      "Only people with access to the agency safe could have done it.",
    ],
  },
  "oc-07": {
    title: "Raven",
    briefing: [
      "A longer message, transmitted late at night. It mentions the network's source.",
    ],
    debrief: [
      "CORBEAU (Raven). A source inside the agency.",
      "Keep this between us, agent. Tell nobody else.",
    ],
  },
  "oc-08": {
    title: "Protocol change",
    briefing: [
      "The network is reacting. This transmission is addressed to all its agents.",
    ],
    debrief: [
      "Keys will no longer circulate. Our source cannot provide them.",
      "We must deduce them as their agents do.",
    ],
  },
  "oc-09": {
    title: "Last known key",
    briefing: [
      "This is the last transmission for which we have a key.",
      "Read it carefully. It explains how the network will hide subsequent keys.",
    ],
    hints: [
      "A shift of 25 is almost a full turn through the alphabet.",
      "Moving back 25 is the same as moving forward one: B becomes C, Z becomes A.",
      "The first encrypted word, CDQMHDQ, becomes DERNIER.",
    ],
    debrief: [
      "Keys will be hidden in documents, notes and photos.",
      "Before each message, we must solve an enigma. Evidence collected by our teams will be added to the file.",
    ],
  },
  "oc-10": {
    title: "The courier's note",
    briefing: [
      "A team searched the station lockers and found a handwritten note tucked into a tourist guide.",
      "Another transmission went out an hour later. Without the key it is unreadable.",
    ],
    enigma: {
      prompt:
        "The note describes the next key without writing it down. This is the network's new method.",
      question: "What shift does the note describe?",
      evidence: [
        {
          kind: "note",
          title: "Handwritten note",
          meta: "Locker 214 · Central Station",
          lines: [
            "For the next one, remember:",
            "— it is smaller than the alphabet;",
            "— it is a multiple of four;",
            "— it has two digits, neither is zero;",
            "— their sum is three.",
          ],
        },
      ],
    },
    hints: [
      "Each line rules out possibilities. The alphabet has 26 letters.",
      "List the two-digit multiples of four below 26: 12, 16, 20, 24.",
      "Of these, only one has nonzero digits adding up to three.",
    ],
    debrief: [
      "The old lighthouse on the north coast. It has been abandoned for years.",
      "Yet tonight its lantern is flashing.",
    ],
  },
  "oc-11": {
    title: "The lighthouse",
    briefing: [
      "The old lighthouse flashes repeatedly. An observation team timed the intervals between flashes.",
      "The series stops before the end. The network expects its agents to complete it.",
    ],
    enigma: {
      prompt:
        "The key is the missing interval in seconds. Find the rule that governs the flashes.",
      question: "What is the missing interval?",
      evidence: [
        {
          kind: "log",
          title: "Observation log",
          meta: "North post · 02:10 → 02:14",
          head: ["Flash", "Interval (s)"],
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
    },
    hints: [
      "The intervals are not random. Each depends on earlier values.",
      "Compare 2 with 1 and 1, then 3 with 1 and 2. What do you notice?",
      "Each interval is the sum of the preceding two.",
    ],
    debrief: [
      "A letter signed Florence. We seized it from a mailbox rented under a false name this morning.",
      "It is in the next mission file.",
    ],
  },
  "oc-12": {
    title: "Florence's letter",
    briefing: [
      "A seemingly ordinary family letter.",
      "The network said the key is hidden in it. Read the original French letter differently.",
    ],
    enigma: {
      prompt:
        "The content of the letter is ordinary. Its form conceals the key. The original French evidence is retained because its first letters matter.",
      question: "What key does the letter hide?",
    },
    hints: [
      "Look at the letter as a block instead of reading the sentences.",
      "A classic method: a phrase forms vertically at the beginning of each line.",
      "The initial letters form two words in French. The second spells out a number.",
    ],
    debrief: [
      "The file will be handed over across from the station. A building faces it.",
      "Our teams photographed the facade tonight.",
    ],
  },
  "oc-13": {
    title: "The windows",
    briefing: [
      "Photograph taken at 03:12 from the station square.",
      "The network asked agents to watch the windows. The next key is in the image.",
    ],
    enigma: {
      prompt: "The building should be dark at night, yet some windows are lit.",
      question: "How many windows are lit?",
      evidence: [
        {
          kind: "image",
          title: "Surveillance photograph",
          meta: "85 mm lens · 03:12",
          visual: "facade",
          alt: "Building facade at night, five floors of four windows, some lit in amber.",
        },
      ],
    },
    hints: [
      "The instruction was literal: watch the windows.",
      "Only amber-lit windows count. The streetlamp is not a window.",
      "Count floor by floor, top to bottom, then add them.",
    ],
    debrief: [
      "MERCURE is the courier's codename.",
      "Teams obtained the Hôtel du Nord register and a train ticket found in the room.",
    ],
  },
  "oc-14": {
    title: "Hôtel du Nord",
    briefing: [
      "We seized three pieces of evidence. No single piece contains the key.",
      "The network left instructions for MERCURE explaining how to combine them.",
    ],
    enigma: {
      prompt:
        "Cross-reference the documents. Some of the information is irrelevant.",
      question: "What is MERCURE's key?",
      evidence: [
        {
          kind: "note",
          title: "Instructions for MERCURE",
          meta: "Found under luggage lining",
          lines: [
            "The key: the day you arrived at the hotel,",
            "minus the platform number of your departing train.",
          ],
        },
        {
          kind: "log",
          title: "Hôtel du Nord register",
          meta: "November",
          head: ["Room", "Name", "Arrival", "Departure"],
          rows: [
            ["4", "M. Delmas", "17", "19"],
            ["7", "M. Fabre (Mercure)", "18", "21"],
            ["9", "Mme Roussel", "18", "20"],
            ["12", "M. Kessler", "20", "22"],
          ],
        },
        {
          kind: "note",
          title: "Train ticket",
          meta: "Found in room 7",
          lines: [
            "Train 6127 · Car 11 · Seat 42",
            "Departure platform 3",
            "Central Station arrival, platform 8",
          ],
        },
      ],
    },
    hints: [
      "Only the instruction explains the calculation. The other two documents supply the numbers.",
      "Only MERCURE's line matters. On the ticket, use the departure platform.",
      "MERCURE arrived on the 18th. The train departed from platform 3.",
    ],
    debrief: [
      "CORBEAU works on the agency's third floor: the operations directorate.",
      "One transmission remains. The last one.",
    ],
  },
  "oc-15": {
    title: "The final lock",
    briefing: [
      "Final network transmission before the file handover.",
      "They believe only an agent who followed the entire operation can open it.",
    ],
    enigma: {
      prompt:
        "The instruction refers to keys you have already found. Consult your previous missions.",
      question: "What is the final key?",
      evidence: [
        {
          kind: "note",
          title: "Last instruction",
          meta: "In clear text, 04:51",
          lines: [
            "Take the hotel key.",
            "Subtract the key from the letter.",
            "The remainder opens the final lock.",
          ],
        },
      ],
    },
    hints: [
      "The hotel and letter refer to two previous missions.",
      "Florence's letter is mission 12; Hôtel du Nord is mission 14. Their keys are recorded at headquarters.",
      "Key from mission 14 minus key from mission 12.",
    ],
    debrief: [
      "The deputy supervisor. The man with access to our safe and intercepts.",
      "A team arrested him at 05:40 with ARGUS in his briefcase.",
      "Operation Caesar complete. Well done, agent.",
    ],
  },
  "ns-01": {
    title: "Silent relay",
    briefing: [
      "Alba Njo, the watch operator, reports a missing relay on the coast.",
      "A short message was intercepted on the emergency channel.",
    ],
    debrief: [
      "The port post has stopped responding. A boat is approaching the seawall.",
    ],
  },
  "ns-02": {
    title: "The seawall",
    briefing: [
      "A light appears on the interception map. The message reveals how to reach the relay.",
    ],
    debrief: [
      "A light guides the team to a service staircase beneath the seawall.",
    ],
  },
  "ns-03": {
    title: "The watchman's code",
    briefing: [
      "Silas Kern found the watchman's log. The shift is hidden in the register.",
    ],
    enigma: {
      prompt: "Subtract the first post number from the last.",
      question: "What is the difference?",
      evidence: [
        {
          kind: "log",
          title: "Post log",
          head: ["Time", "Post"],
          rows: [
            ["22:10", "4"],
            ["23:05", "8"],
            ["00:15", "11"],
          ],
        },
      ],
    },
    hints: [
      "Only the first and last lines matter.",
      "The first post is number 4, the last is number 11.",
      "Calculate 11 minus 4.",
    ],
    debrief: [
      "An old station codename has been reused. The operator is not who we were looking for.",
    ],
  },
  "ns-04": {
    title: "Dawn",
    briefing: [
      "Our team entered the relay. Decrypt their last message before dawn.",
    ],
    debrief: [
      "The relay is secure. Alba keeps the recording for the next investigation.",
      "Night Signal complete.",
    ],
  },
};
function evidenceEnglish(evidence: EvidenceItem): EvidenceItem {
  if (evidence.title === "Lettre saisie")
    return {
      ...evidence,
      title: "Seized letter (original French)",
      meta: "Mailbox 77 · illegible postmark",
    };
  return evidence;
}
export function englishCampaign(
  campaign: CampaignDefinition,
): CampaignDefinition {
  const first = campaign.id === "operation-cesar";
  return {
    ...campaign,
    title: first ? "Operation Caesar" : "Night Signal",
    subtitle: first ? "Campaign I" : "Campaign II",
    synopsis: first
      ? "A clandestine network communicates using the Caesar cipher. Intercept its transmissions, recover its keys and trace the source."
      : "Alba Njo's intercepts reveal a second clandestine station. Locate its relay before dawn.",
    missions: campaign.missions.map((m) => {
      const n = english[m.id];
      if (!n) return m;
      const hints =
        n.hints ??
        (first
          ? [
              "Each letter was moved forward in the alphabet. Move backwards to recover it.",
              "Move backwards by the displayed shift. Wrap from A to Z.",
              "Start with short French words (LE, LA, DE, A). They help confirm your method.",
            ]
          : [
              "Move backwards in the alphabet by the displayed amount.",
              "Look at short French words and check each letter.",
              "Wrap to Z when moving back past A.",
            ]);
      return {
        ...m,
        title: n.title,
        briefing: n.briefing,
        debrief: n.debrief,
        hints: m.hints.map((h, i) => ({ ...h, text: hints[i] ?? h.text })),
        enigma: m.enigma
          ? {
              ...m.enigma,
              ...n.enigma,
              evidence:
                n.enigma?.evidence ?? m.enigma.evidence.map(evidenceEnglish),
            }
          : undefined,
      };
    }),
  };
}
