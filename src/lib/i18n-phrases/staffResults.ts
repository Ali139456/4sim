// Translations for the staff screens: results list, review and assessment, exports (T14). Keys are the English text used with t().
import type { PhraseGroup } from "./types";

export const staffResults: PhraseGroup = {
  fi: {
    // Results list: confirm dialogs
    "Approve {n} result?": "Hyväksytäänkö {n} tulos?",
    "Approve {n} results?": "Hyväksytäänkö {n} tulosta?",
    "The AI's marks are accepted for answers you haven't marked, and learners see the results straight away.":
      "Tekoälyn arviot hyväksytään vastauksiin, joita et ole arvioinut, ja oppijat näkevät tulokset heti.",
    "Delete your {n} result?": "Poistetaanko {n} tuloksesi?",
    "Delete all {n} of your results?": "Poistetaanko kaikki {n} tulostasi?",
    "Transcripts and trainer feedback are deleted too. This cannot be undone. Download your data first if you want a copy.":
      "Myös keskustelut ja kouluttajan palaute poistetaan. Tätä ei voi perua. Lataa tietosi ensin, jos haluat kopion.",
    "Delete {n} play-test run?": "Poistetaanko {n} testisuoritus?",
    "Delete all {n} play-test runs?":
      "Poistetaanko kaikki {n} testisuoritusta?",
    "Learner results are kept.": "Oppijoiden tulokset säilyvät.",
    "Delete this result?": "Poistetaanko tämä tulos?",
    '"{title}" for {learner}. This cannot be undone.':
      "”{title}” oppijalta {learner}. Tätä ei voi perua.",
    // Review
    "The AI assessor is not calibrated yet (Quality → Calibration), so its marks are suggestions only. Mark the answers yourself.":
      "Tekoälyarvioijaa ei ole vielä kalibroitu (Laatu → Kalibrointi), joten sen arviot ovat vain ehdotuksia. Arvioi vastaukset itse.",
    "the character": "hahmo",
    // Why did X say this?
    "Why did {name} say this?": "Miksi {name} sanoi näin?",
    "safety pass": "turvallisuus: läpäisty",
    "safety trimmed": "turvallisuus: lyhennetty",
    "safety blocked": "turvallisuus: estetty",
    Model: "Malli",
    "Prompt version": "Kehoteversio",
    "Persona version": "Hahmoversio",
    "Stress when replying": "Stressi vastatessa",
    Latency: "Viive",
    streamed: "suoratoistettu",
    "Tokens · cost": "Tokenit · hinta",
    "{n} in": "{n} sisään",
    "{n} out": "{n} ulos",
    "not priced": "ei hinnoiteltu",
    "Personal data removed": "Poistetut henkilötiedot",
    "Hidden knowledge shared": "Piilotietoa jaettu",
    yes: "kyllä",
    no: "ei",
    "Rules in force": "Voimassa olevat säännöt",
    "Knowledge used": "Käytetty tieto",
    Checks: "Tarkistukset",
  },
  el: {
    // Results list: confirm dialogs
    "Approve {n} result?": "Έγκριση {n} αποτελέσματος;",
    "Approve {n} results?": "Έγκριση {n} αποτελεσμάτων;",
    "The AI's marks are accepted for answers you haven't marked, and learners see the results straight away.":
      "Οι αξιολογήσεις της ΤΝ γίνονται αποδεκτές για όσες απαντήσεις δεν έχετε αξιολογήσει, και οι εκπαιδευόμενοι βλέπουν αμέσως τα αποτελέσματα.",
    "Delete your {n} result?": "Διαγραφή του {n} αποτελέσματός σας;",
    "Delete all {n} of your results?":
      "Διαγραφή και των {n} αποτελεσμάτων σας;",
    "Transcripts and trainer feedback are deleted too. This cannot be undone. Download your data first if you want a copy.":
      "Διαγράφονται επίσης οι συνομιλίες και τα σχόλια του εκπαιδευτή. Αυτό δεν αναιρείται. Κατεβάστε πρώτα τα δεδομένα σας αν θέλετε αντίγραφο.",
    "Delete {n} play-test run?": "Διαγραφή {n} δοκιμαστικής εκτέλεσης;",
    "Delete all {n} play-test runs?":
      "Διαγραφή και των {n} δοκιμαστικών εκτελέσεων;",
    "Learner results are kept.":
      "Τα αποτελέσματα των εκπαιδευόμενων διατηρούνται.",
    "Delete this result?": "Διαγραφή αυτού του αποτελέσματος;",
    '"{title}" for {learner}. This cannot be undone.':
      "«{title}» για {learner}. Αυτό δεν αναιρείται.",
    // Review
    "The AI assessor is not calibrated yet (Quality → Calibration), so its marks are suggestions only. Mark the answers yourself.":
      "Ο αξιολογητής ΤΝ δεν έχει βαθμονομηθεί ακόμη (Ποιότητα → Βαθμονόμηση), οπότε οι αξιολογήσεις του είναι μόνο προτάσεις. Αξιολογήστε τις απαντήσεις μόνοι σας.",
    "the character": "ο χαρακτήρας",
    // Why did X say this?
    "Why did {name} say this?": "Γιατί το είπε αυτό ο/η {name};",
    "safety pass": "ασφάλεια: εγκρίθηκε",
    "safety trimmed": "ασφάλεια: περικόπηκε",
    "safety blocked": "ασφάλεια: αποκλείστηκε",
    Model: "Μοντέλο",
    "Prompt version": "Έκδοση οδηγιών",
    "Persona version": "Έκδοση χαρακτήρα",
    "Stress when replying": "Άγχος κατά την απάντηση",
    Latency: "Καθυστέρηση",
    streamed: "σε ροή",
    "Tokens · cost": "Tokens · κόστος",
    "{n} in": "{n} εισόδου",
    "{n} out": "{n} εξόδου",
    "not priced": "χωρίς τιμή",
    "Personal data removed": "Προσωπικά δεδομένα που αφαιρέθηκαν",
    "Hidden knowledge shared": "Κοινοποιήθηκε κρυφή γνώση",
    yes: "ναι",
    no: "όχι",
    "Rules in force": "Κανόνες σε ισχύ",
    "Knowledge used": "Γνώση που χρησιμοποιήθηκε",
    Checks: "Έλεγχοι",
  },
  it: {
    // Results list: confirm dialogs
    "Approve {n} result?": "Approvare {n} risultato?",
    "Approve {n} results?": "Approvare {n} risultati?",
    "The AI's marks are accepted for answers you haven't marked, and learners see the results straight away.":
      "Le valutazioni dell'IA vengono accettate per le risposte che non hai valutato e i partecipanti vedono subito i risultati.",
    "Delete your {n} result?": "Eliminare il tuo {n} risultato?",
    "Delete all {n} of your results?": "Eliminare tutti i tuoi {n} risultati?",
    "Transcripts and trainer feedback are deleted too. This cannot be undone. Download your data first if you want a copy.":
      "Vengono eliminati anche le trascrizioni e il feedback del formatore. L'operazione non può essere annullata. Scarica prima i tuoi dati se vuoi una copia.",
    "Delete {n} play-test run?": "Eliminare {n} sessione di prova?",
    "Delete all {n} play-test runs?":
      "Eliminare tutte le {n} sessioni di prova?",
    "Learner results are kept.":
      "I risultati dei partecipanti vengono mantenuti.",
    "Delete this result?": "Eliminare questo risultato?",
    '"{title}" for {learner}. This cannot be undone.':
      "«{title}» di {learner}. L'operazione non può essere annullata.",
    // Review
    "The AI assessor is not calibrated yet (Quality → Calibration), so its marks are suggestions only. Mark the answers yourself.":
      "Il valutatore IA non è ancora calibrato (Qualità → Calibrazione), quindi le sue valutazioni sono solo suggerimenti. Valuta tu le risposte.",
    "the character": "il personaggio",
    // Why did X say this?
    "Why did {name} say this?": "Perché {name} ha detto questo?",
    "safety pass": "sicurezza: superata",
    "safety trimmed": "sicurezza: ridotta",
    "safety blocked": "sicurezza: bloccata",
    Model: "Modello",
    "Prompt version": "Versione del prompt",
    "Persona version": "Versione del personaggio",
    "Stress when replying": "Stress al momento della risposta",
    Latency: "Latenza",
    streamed: "in streaming",
    "Tokens · cost": "Token · costo",
    "{n} in": "{n} in ingresso",
    "{n} out": "{n} in uscita",
    "not priced": "senza prezzo",
    "Personal data removed": "Dati personali rimossi",
    "Hidden knowledge shared": "Conoscenza nascosta condivisa",
    yes: "sì",
    no: "no",
    "Rules in force": "Regole in vigore",
    "Knowledge used": "Conoscenze usate",
    Checks: "Controlli",
  },
  sr: {
    // Results list: confirm dialogs
    "Approve {n} result?": "Odobriti rezultate ({n})?",
    "Approve {n} results?": "Odobriti rezultate ({n})?",
    "The AI's marks are accepted for answers you haven't marked, and learners see the results straight away.":
      "AI ocene se prihvataju za odgovore koje niste ocenili, a polaznici odmah vide rezultate.",
    "Delete your {n} result?": "Obrisati vaš rezultat ({n})?",
    "Delete all {n} of your results?": "Obrisati sve vaše rezultate ({n})?",
    "Transcripts and trainer feedback are deleted too. This cannot be undone. Download your data first if you want a copy.":
      "Brišu se i transkripti i povratne informacije instruktora. Ovo se ne može poništiti. Ako želite kopiju, prvo preuzmite svoje podatke.",
    "Delete {n} play-test run?": "Obrisati probni prolaz ({n})?",
    "Delete all {n} play-test runs?": "Obrisati sve probne prolaze ({n})?",
    "Learner results are kept.": "Rezultati polaznika se zadržavaju.",
    "Delete this result?": "Obrisati ovaj rezultat?",
    '"{title}" for {learner}. This cannot be undone.':
      "„{title}“ za {learner}. Ovo se ne može poništiti.",
    // Review
    "The AI assessor is not calibrated yet (Quality → Calibration), so its marks are suggestions only. Mark the answers yourself.":
      "AI ocenjivač još nije kalibrisan (Kvalitet → Kalibracija), pa su njegove ocene samo predlozi. Ocenite odgovore sami.",
    "the character": "lik",
    // Why did X say this?
    "Why did {name} say this?": "Zašto je {name} ovo rekao/la?",
    "safety pass": "bezbednost: prošlo",
    "safety trimmed": "bezbednost: skraćeno",
    "safety blocked": "bezbednost: blokirano",
    Model: "Model",
    "Prompt version": "Verzija upita",
    "Persona version": "Verzija lika",
    "Stress when replying": "Stres pri odgovoru",
    Latency: "Kašnjenje",
    streamed: "strimovano",
    "Tokens · cost": "Tokeni · trošak",
    "{n} in": "{n} ulaz",
    "{n} out": "{n} izlaz",
    "not priced": "bez cene",
    "Personal data removed": "Uklonjeni lični podaci",
    "Hidden knowledge shared": "Podeljeno skriveno znanje",
    yes: "da",
    no: "ne",
    "Rules in force": "Važeća pravila",
    "Knowledge used": "Korišćeno znanje",
    Checks: "Provere",
  },
  pt: {
    // Results list: confirm dialogs
    "Approve {n} result?": "Aprovar {n} resultado?",
    "Approve {n} results?": "Aprovar {n} resultados?",
    "The AI's marks are accepted for answers you haven't marked, and learners see the results straight away.":
      "As avaliações da IA são aceites para as respostas que não avaliou e os formandos veem os resultados de imediato.",
    "Delete your {n} result?": "Eliminar o seu {n} resultado?",
    "Delete all {n} of your results?": "Eliminar todos os seus {n} resultados?",
    "Transcripts and trainer feedback are deleted too. This cannot be undone. Download your data first if you want a copy.":
      "As transcrições e o feedback do formador também são eliminados. Esta ação não pode ser anulada. Transfira primeiro os seus dados se quiser uma cópia.",
    "Delete {n} play-test run?": "Eliminar {n} execução de teste?",
    "Delete all {n} play-test runs?":
      "Eliminar todas as {n} execuções de teste?",
    "Learner results are kept.": "Os resultados dos formandos são mantidos.",
    "Delete this result?": "Eliminar este resultado?",
    '"{title}" for {learner}. This cannot be undone.':
      "“{title}” de {learner}. Esta ação não pode ser anulada.",
    // Review
    "The AI assessor is not calibrated yet (Quality → Calibration), so its marks are suggestions only. Mark the answers yourself.":
      "O avaliador de IA ainda não está calibrado (Qualidade → Calibração), pelo que as suas avaliações são apenas sugestões. Avalie as respostas pessoalmente.",
    "the character": "a personagem",
    // Why did X say this?
    "Why did {name} say this?": "Porque é que {name} disse isto?",
    "safety pass": "segurança: aprovada",
    "safety trimmed": "segurança: cortada",
    "safety blocked": "segurança: bloqueada",
    Model: "Modelo",
    "Prompt version": "Versão do prompt",
    "Persona version": "Versão da personagem",
    "Stress when replying": "Stress ao responder",
    Latency: "Latência",
    streamed: "em streaming",
    "Tokens · cost": "Tokens · custo",
    "{n} in": "{n} de entrada",
    "{n} out": "{n} de saída",
    "not priced": "sem preço",
    "Personal data removed": "Dados pessoais removidos",
    "Hidden knowledge shared": "Conhecimento oculto partilhado",
    yes: "sim",
    no: "não",
    "Rules in force": "Regras em vigor",
    "Knowledge used": "Conhecimento usado",
    Checks: "Verificações",
  },
};
