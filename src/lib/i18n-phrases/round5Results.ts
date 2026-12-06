// Round 5, results views track: learner score labels (task 5), the analytics preview (task 9)
// and remaining untranslated strings in the debrief, review and research views (task 15).
// Keys are the English text used with t().
import type { PhraseGroup } from "./types";

export const round5Results: PhraseGroup = {
  fi: {
    // Task 5: confirmed runs
    "1 run · confirmed": "1 suoritus · vahvistettu",
    "{n} runs · all confirmed": "{n} suoritusta · kaikki vahvistettu",
    "1 run · not confirmed yet": "1 suoritus · ei vielä vahvistettu",
    "{n} runs · none confirmed yet":
      "{n} suoritusta · yhtäkään ei ole vielä vahvistettu",
    "{runs} runs · 1 confirmed": "{runs} suoritusta · 1 vahvistettu",
    "{runs} runs · {n} confirmed": "{runs} suoritusta · {n} vahvistettua",
    "1 waiting for your trainer": "1 odottaa kouluttajaasi",
    "{n} waiting for your trainer": "{n} odottaa kouluttajaasi",
    "your top confirmed run": "paras vahvistettu suorituksesi",
    "Estimated from your marked answers and behaviour in the runs your trainer confirmed; recent runs count more.":
      "Arvioitu tarkistetuista vastauksistasi ja toiminnastasi suorituksissa, jotka kouluttajasi on vahvistanut; tuoreet suoritukset painavat enemmän.",
    "Your skills appear here once your trainer confirms a run.":
      "Taitosi näkyvät täällä, kun kouluttajasi vahvistaa suorituksen.",
    // Task 9: analytics preview
    "Results are shown for groups of at least {n} learners, so no one can be singled out.":
      "Tulokset näytetään vähintään {n} oppijan ryhmille, jotta ketään ei voi tunnistaa.",
    "There is {n} learner so far.": "Toistaiseksi on {n} oppija.",
    "There are {n} learners so far.": "Toistaiseksi on {n} oppijaa.",
    "Fewer than {n} learners: preview only, not for research use":
      "Alle {n} oppijaa: vain esikatselu, ei tutkimuskäyttöön",
    // Task 15: debrief, review and class strings
    "Correction by {name}:": "Korjaus, {name}:",
    "approved, in the character's knowledge": "hyväksytty, hahmon tiedoissa",
    "waiting for approval in the Knowledge base":
      "odottaa hyväksyntää tietopankissa",
    "Correct this answer": "Korjaa tämä vastaus",
    "What should {name} have said?": "Mikä olisi ollut oikea vastaus ({name})?",
    "Save correction": "Tallenna korjaus",
    "Added to the character's knowledge after approval in the Knowledge base.":
      "Lisätään hahmon tietoihin, kun se on hyväksytty tietopankissa.",
    "Record the answers of {name} (1 = not at all, 5 = fully):":
      "Kirjaa vastaukset, {name} (1 = ei lainkaan, 5 = täysin):",
    "Supervisor's comment (optional)": "Esihenkilön kommentti (valinnainen)",
    "Save the supervisor's answers": "Tallenna esihenkilön vastaukset",
    "retention test after {n} day": "muistitesti {n} päivän kuluttua",
    "Approved, score {n}": "Hyväksytty, pisteet {n}",
    "Bulk approved, score {n}": "Hyväksytty joukolla, pisteet {n}",
    "Score {from} → {to}: {reason}": "Pisteet {from} → {to}: {reason}",
    "Score {n}": "Pisteet {n}",
    "Accepted {n} AI mark": "Hyväksytty {n} tekoälyn arvio",
    "Accepted {n} AI marks": "Hyväksytty {n} tekoälyn arviota",
    "Reopened: {reason}": "Avattu uudelleen: {reason}",
  },
  el: {
    "1 run · confirmed": "1 εκτέλεση · επιβεβαιωμένη",
    "{n} runs · all confirmed": "{n} εκτελέσεις · όλες επιβεβαιωμένες",
    "1 run · not confirmed yet": "1 εκτέλεση · δεν έχει επιβεβαιωθεί ακόμη",
    "{n} runs · none confirmed yet":
      "{n} εκτελέσεις · καμία δεν έχει επιβεβαιωθεί ακόμη",
    "{runs} runs · 1 confirmed": "{runs} εκτελέσεις · 1 επιβεβαιωμένη",
    "{runs} runs · {n} confirmed": "{runs} εκτελέσεις · {n} επιβεβαιωμένες",
    "1 waiting for your trainer": "1 αναμένει τον εκπαιδευτή σας",
    "{n} waiting for your trainer": "{n} αναμένουν τον εκπαιδευτή σας",
    "your top confirmed run": "η καλύτερη επιβεβαιωμένη εκτέλεσή σας",
    "Estimated from your marked answers and behaviour in the runs your trainer confirmed; recent runs count more.":
      "Εκτιμάται από τις βαθμολογημένες απαντήσεις και τη συμπεριφορά σας στις εκτελέσεις που επιβεβαίωσε ο εκπαιδευτής σας· οι πιο πρόσφατες μετρούν περισσότερο.",
    "Your skills appear here once your trainer confirms a run.":
      "Οι δεξιότητές σας εμφανίζονται εδώ μόλις ο εκπαιδευτής σας επιβεβαιώσει μια εκτέλεση.",
    // Task 9: analytics preview
    "Results are shown for groups of at least {n} learners, so no one can be singled out.":
      "Τα αποτελέσματα εμφανίζονται για ομάδες τουλάχιστον {n} εκπαιδευομένων, ώστε κανείς να μην ξεχωρίζει.",
    "There is {n} learner so far.": "Μέχρι τώρα υπάρχει {n} εκπαιδευόμενος.",
    "There are {n} learners so far.": "Μέχρι τώρα υπάρχουν {n} εκπαιδευόμενοι.",
    "Fewer than {n} learners: preview only, not for research use":
      "Λιγότεροι από {n} εκπαιδευόμενοι: μόνο προεπισκόπηση, όχι για ερευνητική χρήση",
    // Task 15: debrief, review and class strings
    "Correction by {name}:": "Διόρθωση από {name}:",
    "approved, in the character's knowledge":
      "εγκρίθηκε, στη γνώση του χαρακτήρα",
    "waiting for approval in the Knowledge base":
      "αναμένει έγκριση στη Βάση γνώσης",
    "Correct this answer": "Διόρθωση αυτής της απάντησης",
    "What should {name} have said?": "Τι θα έπρεπε να είχε πει ο/η {name};",
    "Save correction": "Αποθήκευση διόρθωσης",
    "Added to the character's knowledge after approval in the Knowledge base.":
      "Προστίθεται στη γνώση του χαρακτήρα μετά την έγκριση στη Βάση γνώσης.",
    "Record the answers of {name} (1 = not at all, 5 = fully):":
      "Καταγράψτε τις απαντήσεις του/της {name} (1 = καθόλου, 5 = πλήρως):",
    "Supervisor's comment (optional)": "Σχόλιο προϊσταμένου (προαιρετικό)",
    "Save the supervisor's answers":
      "Αποθήκευση των απαντήσεων του προϊσταμένου",
    "retention test after {n} day": "τεστ διατήρησης μετά από {n} ημέρα",
    "Approved, score {n}": "Εγκρίθηκε, βαθμολογία {n}",
    "Bulk approved, score {n}": "Μαζική έγκριση, βαθμολογία {n}",
    "Score {from} → {to}: {reason}": "Βαθμολογία {from} → {to}: {reason}",
    "Score {n}": "Βαθμολογία {n}",
    "Accepted {n} AI mark": "Έγινε αποδοχή {n} βαθμολόγησης ΤΝ",
    "Accepted {n} AI marks": "Έγινε αποδοχή {n} βαθμολογήσεων ΤΝ",
    "Reopened: {reason}": "Επανάνοιγμα: {reason}",
  },
  it: {
    "1 run · confirmed": "1 sessione · confermata",
    "{n} runs · all confirmed": "{n} sessioni · tutte confermate",
    "1 run · not confirmed yet": "1 sessione · non ancora confermata",
    "{n} runs · none confirmed yet": "{n} sessioni · nessuna ancora confermata",
    "{runs} runs · 1 confirmed": "{runs} sessioni · 1 confermata",
    "{runs} runs · {n} confirmed": "{runs} sessioni · {n} confermate",
    "1 waiting for your trainer": "1 in attesa del tuo formatore",
    "{n} waiting for your trainer": "{n} in attesa del tuo formatore",
    "your top confirmed run": "la tua migliore sessione confermata",
    "Estimated from your marked answers and behaviour in the runs your trainer confirmed; recent runs count more.":
      "Stimato dalle tue risposte valutate e dal tuo comportamento nelle sessioni confermate dal tuo formatore; le sessioni recenti contano di più.",
    "Your skills appear here once your trainer confirms a run.":
      "Le tue competenze appaiono qui quando il tuo formatore conferma una sessione.",
    // Task 9: analytics preview
    "Results are shown for groups of at least {n} learners, so no one can be singled out.":
      "I risultati sono mostrati per gruppi di almeno {n} discenti, così nessuno può essere individuato.",
    "There is {n} learner so far.": "Finora c'è {n} discente.",
    "There are {n} learners so far.": "Finora ci sono {n} discenti.",
    "Fewer than {n} learners: preview only, not for research use":
      "Meno di {n} discenti: solo anteprima, non per uso di ricerca",
    // Task 15: debrief, review and class strings
    "Correction by {name}:": "Correzione di {name}:",
    "approved, in the character's knowledge":
      "approvata, nelle conoscenze del personaggio",
    "waiting for approval in the Knowledge base":
      "in attesa di approvazione nella Base di conoscenza",
    "Correct this answer": "Correggi questa risposta",
    "What should {name} have said?": "Cosa avrebbe dovuto dire {name}?",
    "Save correction": "Salva la correzione",
    "Added to the character's knowledge after approval in the Knowledge base.":
      "Viene aggiunta alle conoscenze del personaggio dopo l'approvazione nella Base di conoscenza.",
    "Record the answers of {name} (1 = not at all, 5 = fully):":
      "Registra le risposte di {name} (1 = per niente, 5 = pienamente):",
    "Supervisor's comment (optional)":
      "Commento del responsabile (facoltativo)",
    "Save the supervisor's answers": "Salva le risposte del responsabile",
    "retention test after {n} day": "test di ritenzione dopo {n} giorno",
    "Approved, score {n}": "Approvata, punteggio {n}",
    "Bulk approved, score {n}": "Approvata in blocco, punteggio {n}",
    "Score {from} → {to}: {reason}": "Punteggio {from} → {to}: {reason}",
    "Score {n}": "Punteggio {n}",
    "Accepted {n} AI mark": "Accettata {n} valutazione dell'IA",
    "Accepted {n} AI marks": "Accettate {n} valutazioni dell'IA",
    "Reopened: {reason}": "Riaperta: {reason}",
  },
  sr: {
    "1 run · confirmed": "1 pokušaj · potvrđen",
    "{n} runs · all confirmed": "Pokušaja: {n} · svi potvrđeni",
    "1 run · not confirmed yet": "1 pokušaj · još nije potvrđen",
    "{n} runs · none confirmed yet":
      "Pokušaja: {n} · nijedan još nije potvrđen",
    "{runs} runs · 1 confirmed": "Pokušaja: {runs} · 1 potvrđen",
    "{runs} runs · {n} confirmed": "Pokušaja: {runs} · potvrđenih: {n}",
    "1 waiting for your trainer": "1 čeka vašeg trenera",
    "{n} waiting for your trainer": "Čeka vašeg trenera: {n}",
    "your top confirmed run": "vaš najbolji potvrđeni pokušaj",
    "Estimated from your marked answers and behaviour in the runs your trainer confirmed; recent runs count more.":
      "Procenjeno na osnovu vaših ocenjenih odgovora i ponašanja u pokušajima koje je vaš trener potvrdio; noviji pokušaji se više računaju.",
    "Your skills appear here once your trainer confirms a run.":
      "Vaše veštine se pojavljuju ovde kada vaš trener potvrdi pokušaj.",
    // Task 9: analytics preview
    "Results are shown for groups of at least {n} learners, so no one can be singled out.":
      "Rezultati se prikazuju za grupe od najmanje {n} polaznika, da niko ne bi mogao da se izdvoji.",
    "There is {n} learner so far.": "Do sada postoji {n} polaznik.",
    "There are {n} learners so far.": "Broj polaznika do sada: {n}.",
    "Fewer than {n} learners: preview only, not for research use":
      "Manje od {n} polaznika: samo pregled, nije za istraživačku upotrebu",
    // Task 15: debrief, review and class strings
    "Correction by {name}:": "Ispravka ({name}):",
    "approved, in the character's knowledge": "odobreno, u znanju lika",
    "waiting for approval in the Knowledge base":
      "čeka odobrenje u Bazi znanja",
    "Correct this answer": "Ispravite ovaj odgovor",
    "What should {name} have said?": "Šta je trebalo da kaže ({name})?",
    "Save correction": "Sačuvajte ispravku",
    "Added to the character's knowledge after approval in the Knowledge base.":
      "Dodaje se znanju lika nakon odobrenja u Bazi znanja.",
    "Record the answers of {name} (1 = not at all, 5 = fully):":
      "Unesite odgovore ({name}) (1 = nimalo, 5 = potpuno):",
    "Supervisor's comment (optional)": "Komentar nadređenog (opciono)",
    "Save the supervisor's answers": "Sačuvajte odgovore nadređenog",
    "retention test after {n} day": "test zadržavanja znanja posle {n} dana",
    "Approved, score {n}": "Odobreno, rezultat {n}",
    "Bulk approved, score {n}": "Grupno odobreno, rezultat {n}",
    "Score {from} → {to}: {reason}": "Rezultat {from} → {to}: {reason}",
    "Score {n}": "Rezultat {n}",
    "Accepted {n} AI mark": "Prihvaćena AI ocena: {n}",
    "Accepted {n} AI marks": "Prihvaćenih AI ocena: {n}",
    "Reopened: {reason}": "Ponovo otvoreno: {reason}",
  },
  pt: {
    "1 run · confirmed": "1 execução · confirmada",
    "{n} runs · all confirmed": "{n} execuções · todas confirmadas",
    "1 run · not confirmed yet": "1 execução · ainda não confirmada",
    "{n} runs · none confirmed yet": "{n} execuções · nenhuma confirmada ainda",
    "{runs} runs · 1 confirmed": "{runs} execuções · 1 confirmada",
    "{runs} runs · {n} confirmed": "{runs} execuções · {n} confirmadas",
    "1 waiting for your trainer": "1 a aguardar o formador",
    "{n} waiting for your trainer": "{n} a aguardar o formador",
    "your top confirmed run": "a sua melhor execução confirmada",
    "Estimated from your marked answers and behaviour in the runs your trainer confirmed; recent runs count more.":
      "Estimado a partir das respostas avaliadas e do comportamento nas execuções confirmadas pelo formador; as execuções recentes contam mais.",
    "Your skills appear here once your trainer confirms a run.":
      "As suas competências aparecem aqui quando o formador confirmar uma execução.",
    // Task 9: analytics preview
    "Results are shown for groups of at least {n} learners, so no one can be singled out.":
      "Os resultados são mostrados para grupos de pelo menos {n} formandos, para que ninguém possa ser identificado.",
    "There is {n} learner so far.": "Até agora há {n} formando.",
    "There are {n} learners so far.": "Até agora há {n} formandos.",
    "Fewer than {n} learners: preview only, not for research use":
      "Menos de {n} formandos: apenas pré-visualização, não destinado a investigação",
    // Task 15: debrief, review and class strings
    "Correction by {name}:": "Correção de {name}:",
    "approved, in the character's knowledge":
      "aprovada, no conhecimento da personagem",
    "waiting for approval in the Knowledge base":
      "a aguardar aprovação na Base de conhecimento",
    "Correct this answer": "Corrigir esta resposta",
    "What should {name} have said?": "O que deveria {name} ter dito?",
    "Save correction": "Guardar correção",
    "Added to the character's knowledge after approval in the Knowledge base.":
      "É adicionada ao conhecimento da personagem após aprovação na Base de conhecimento.",
    "Record the answers of {name} (1 = not at all, 5 = fully):":
      "Registe as respostas de {name} (1 = nada, 5 = totalmente):",
    "Supervisor's comment (optional)": "Comentário da chefia (opcional)",
    "Save the supervisor's answers": "Guardar as respostas da chefia",
    "retention test after {n} day": "teste de retenção após {n} dia",
    "Approved, score {n}": "Aprovada, pontuação {n}",
    "Bulk approved, score {n}": "Aprovada em lote, pontuação {n}",
    "Score {from} → {to}: {reason}": "Pontuação {from} → {to}: {reason}",
    "Score {n}": "Pontuação {n}",
    "Accepted {n} AI mark": "Aceite {n} avaliação da IA",
    "Accepted {n} AI marks": "Aceites {n} avaliações da IA",
    "Reopened: {reason}": "Reaberta: {reason}",
  },
};
