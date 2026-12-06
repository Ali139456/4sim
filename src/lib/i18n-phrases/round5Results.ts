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
  },
};
