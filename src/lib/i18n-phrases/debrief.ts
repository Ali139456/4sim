// Translations for the debrief screens (T14). Keys are the English text used with t().
import type { PhraseGroup } from "./types";

export const debrief: PhraseGroup = {
  fi: {
    // Access and not found
    "Not available for research": "Ei käytettävissä tutkimukseen",
    "This result belongs to someone else.":
      "Tämä tulos kuuluu jollekulle toiselle.",
    "This learner has not allowed research use of their results.":
      "Tämä oppija ei ole sallinut tulostensa käyttöä tutkimukseen.",
    "You can only open your own results.": "Voit avata vain omia tuloksiasi.",
    "Back to my results": "Takaisin omiin tuloksiin",
    "This result was not found.": "Tulosta ei löytynyt.",
    "Back to results": "Takaisin tuloksiin",
    // Score card
    "Overall result": "Kokonaistulos",
    "Calculated {n}, changed by trainer": "Laskettu {n}, kouluttaja muutti",
    "{n} written answer not scored yet":
      "{n} kirjallinen vastaus on vielä pisteyttämättä",
    "{n} written answers not scored yet":
      "{n} kirjallista vastausta on vielä pisteyttämättä",
    "A safety-critical rule was broken during this run. The score is capped at 45 regardless of the other KPIs.":
      "Tämän suorituksen aikana rikottiin turvallisuuskriittistä sääntöä. Pisteet rajataan enintään 45:een muista mittareista riippumatta.",
    "“{option}” ({block}, {effect})": "”{option}” ({block}, {effect})",
    "a decision": "päätös",
    "{kpi} fell by {n}, mostly because you chose {a} and {b}.":
      "{kpi} laski {n}, lähinnä koska valitsit {a} ja {b}.",
    "{kpi} fell by {n}, mostly because you chose {a}.":
      "{kpi} laski {n}, lähinnä koska valitsit {a}.",
    "of 100": "/ 100",
    "Not yet competent": "Ei vielä osaava",
    Developing: "Kehittyvä",
    Competent: "Osaava",
    Strong: "Vahva",
    // Review panel
    "Approved by trainer": "Kouluttaja hyväksynyt",
    "Waiting for your review": "Odottaa arviointiasi",
    "Waiting for trainer review": "Odottaa kouluttajan arviointia",
    "Waiting for your trainer": "Odottaa kouluttajaasi",
    "AI voiced the characters and may have helped draft this scenario. Decisions are scored by fixed rules; written answers are checked by AI. A trainer confirms every result before it counts.":
      "Tekoäly puhui hahmojen äänellä ja on voinut auttaa tämän skenaarion luonnostelussa. Päätökset pisteytetään kiinteillä säännöillä, kirjalliset vastaukset tarkistaa tekoäly. Kouluttaja vahvistaa jokaisen tuloksen ennen kuin se lasketaan.",
    "AI voiced the characters. Decisions are scored by fixed rules; written answers are checked by AI. A trainer confirms every result before it counts.":
      "Tekoäly puhui hahmojen äänellä. Päätökset pisteytetään kiinteillä säännöillä, kirjalliset vastaukset tarkistaa tekoäly. Kouluttaja vahvistaa jokaisen tuloksen ennen kuin se lasketaan.",
    "AI is checking the written answers…":
      "Tekoäly tarkistaa kirjallisia vastauksia…",
    "AI check of written answers is off. Try again":
      "Kirjallisten vastausten tekoälytarkistus on pois päältä. Yritä uudelleen",
    "AI check of written answers failed. Try again":
      "Kirjallisten vastausten tekoälytarkistus epäonnistui. Yritä uudelleen",
    "Approved by {name} on {date}": "Hyväksynyt {name} {date}",
    "Approved by {name}": "Hyväksynyt {name}",
    "Score changed {from} → {to}": "Pisteet muutettu {from} → {to}",
    "Feedback from your trainer": "Palaute kouluttajaltasi",
    "AI is still checking the written answers.":
      "Tekoäly tarkistaa vielä kirjallisia vastauksia.",
    "Mark {n} written answer first, or accept the AI's marks.":
      "Arvioi ensin {n} kirjallinen vastaus tai hyväksy tekoälyn arviot.",
    "Mark {n} written answers first, or accept the AI's marks.":
      "Arvioi ensin {n} kirjallista vastausta tai hyväksy tekoälyn arviot.",
    "Mark {n} written answer first.": "Arvioi ensin {n} kirjallinen vastaus.",
    "Mark {n} written answers first.":
      "Arvioi ensin {n} kirjallista vastausta.",
    "Accept all AI marks ({n})": "Hyväksy kaikki tekoälyn arviot ({n})",
    "Approve and release to learner": "Hyväksy ja julkaise oppijalle",
    "Reopen review": "Avaa arviointi uudelleen",
    "Reopen this review?": "Avataanko arviointi uudelleen?",
    Cancel: "Peruuta",
    Reopen: "Avaa uudelleen",
    "The learner stops seeing this result as approved until you approve it again. The reason is kept in the access log.":
      "Oppija ei näe tulosta hyväksyttynä ennen kuin hyväksyt sen uudelleen. Syy tallennetaan käyttölokiin.",
    "Reason (at least {n} characters)": "Syy (vähintään {n} merkkiä)",
    "Play again": "Pelaa uudelleen",
    'Delete the result "{title}" for {learner}? This cannot be undone.':
      "Poistetaanko tulos ”{title}” oppijalta {learner}? Tätä ei voi perua.",
    "Delete result": "Poista tulos",
    Outcome: "Lopputulos",
    Decisions: "Päätökset",
    "Questions asked": "Kysymyksiä",
    Success: "Onnistui",
    Partial: "Osittain",
    Fail: "Epäonnistui",
    "History ({n})": "Historia ({n})",
    // Decisions and answers
    "Your decisions": "Päätöksesi",
    "Stronger option:": "Vahvempi vaihtoehto:",
    "No decisions were made.": "Päätöksiä ei tehty.",
    "Open answers to mark": "Arvioitavat avoimet vastaukset",
    "Open answers": "Avoimet vastaukset",
    "Your answers": "Vastauksesi",
    "A strong answer:": "Vahva vastaus:",
    "Not scored yet · trainer to grade":
      "Ei vielä pisteytetty · kouluttaja arvioi",
    "Checked by AI: {rating}. Your trainer will confirm it.":
      "Tekoälyn tarkistama: {rating}. Kouluttajasi vahvistaa sen.",
    AI: "tekoäly",
    keywords: "avainsanat",
    Reflection: "Pohdinta",
    "Your reflection": "Pohdintasi",
    "Full transcript": "Koko keskustelu",
    Scene: "Kohtaus",
    Learner: "Oppija",
    You: "Sinä",
    answer: "vastaus",
    "Opened “{title}”": "Avasi ”{title}”",
    "Trainer:": "Kouluttaja:",
    "Reopen the review to change comments":
      "Avaa arviointi uudelleen muuttaaksesi kommentteja",
    "Add a comment for the learner…": "Lisää kommentti oppijalle…",
    "Your mark:": "Arviosi:",
    "suggested by {source}: {rating}": "ehdotus ({source}): {rating}",
    "AI mark accepted": "Tekoälyn arvio hyväksytty",
    "You disagree with the AI ({rating}). Why?":
      "Olet eri mieltä tekoälyn kanssa ({rating}). Miksi?",
    "(at least {n} characters, kept in the access log)":
      "(vähintään {n} merkkiä, tallennetaan käyttölokiin)",
    "Save mark": "Tallenna arvio",
    "Reason for differing from the AI: “{reason}”":
      "Syy poiketa tekoälyn arviosta: ”{reason}”",
    "Reopen the review to change marks":
      "Avaa arviointi uudelleen muuttaaksesi arvioita",
    "Comment on this answer…": "Kommentoi tätä vastausta…",
    "Comment on this answer": "Kommentoi tätä vastausta",
    Met: "Täyttyi",
    "Partly met": "Osittain",
    "Not met": "Ei täyttynyt",
    "AI assessor": "Tekoälyarvioija",
    "confidence {level}": "varmuus {level}",
    low: "matala",
    medium: "keskitaso",
    high: "korkea",
    "A suggestion only. Your mark below replaces it.":
      "Vain ehdotus. Alla oleva arviosi korvaa sen.",
    // Assessment panel
    "Score saved": "Pisteet tallennettu",
    "Grade saved": "Arvosana tallennettu",
    "Your assessment": "Arviointisi",
    "Released to the learner. Reopen the review to make changes.":
      "Julkaistu oppijalle. Avaa arviointi uudelleen tehdäksesi muutoksia.",
    "Final score": "Lopulliset pisteet",
    calculated: "laskettu",
    "Final score slider": "Lopullisten pisteiden liukusäädin",
    "A safety-critical rule was broken; raising the score above 45 overrides the safety cap.":
      "Turvallisuuskriittistä sääntöä rikottiin. Pisteiden nostaminen yli 45:n ohittaa turvallisuusrajan.",
    "Reason for changing the score (required)":
      "Syy pisteiden muuttamiseen (pakollinen)",
    "Reason for changing the score": "Syy pisteiden muuttamiseen",
    "A reason of at least {n} characters is needed; it goes into the access log.":
      "Tarvitaan vähintään {n} merkin syy. Se tallennetaan käyttölokiin.",
    "Save score": "Tallenna pisteet",
    Grade: "Arvosana",
    "Feedback for the learner": "Palaute oppijalle",
    "What went well, what to practise next…":
      "Mikä meni hyvin, mitä harjoitella seuraavaksi…",
    "Saves as you type. The learner sees it once you approve.":
      "Tallentuu kirjoittaessa. Oppija näkee sen, kun hyväksyt.",
    // Competencies
    Competencies: "Osaamiset",
    "From the marks on the open answers linked to each competency.":
      "Perustuu kuhunkin osaamiseen liitettyjen avointen vastausten arvioihin.",
    "based on {n} answer": "perustuu {n} vastaukseen",
    "based on {n} answers": "perustuu {n} vastaukseen",
    "Early indication": "Alustava arvio",
    "trainer to confirm": "kouluttaja vahvistaa",
    "Only one answer shows this so far; your trainer confirms the level.":
      "Toistaiseksi vain yksi vastaus osoittaa tämän. Kouluttajasi vahvistaa tason.",
    // Knowledge check and next steps
    "Your knowledge check": "Tietotestisi",
    Before: "Ennen",
    After: "Jälkeen",
    Change: "Muutos",
    Improved: "Parani",
    Slipped: "Heikkeni",
    Correct: "Oikein",
    "Still to learn": "Opeteltavaa vielä",
    "Correct answer:": "Oikea vastaus:",
    "Next steps": "Seuraavat askeleet",
    "Where your written answers had the most room to grow.":
      "Missä kirjallisissa vastauksissasi oli eniten kehitettävää.",
    "Written answer": "Kirjallinen vastaus",
    "Not yet mentioned:": "Ei vielä mainittu:",
    "Read:": "Lue:",
    // Results list
    "Approve {n} result? The AI's marks are accepted for answers you haven't marked, and learners see the results straight away.":
      "Hyväksytäänkö {n} tulos? Tekoälyn arviot hyväksytään vastauksiin, joita et ole arvioinut, ja oppijat näkevät tulokset heti.",
    "Approve {n} results? The AI's marks are accepted for answers you haven't marked, and learners see the results straight away.":
      "Hyväksytäänkö {n} tulosta? Tekoälyn arviot hyväksytään vastauksiin, joita et ole arvioinut, ja oppijat näkevät tulokset heti.",
    "Delete your {n} result, including transcripts and trainer feedback? This cannot be undone. Download your data first if you want a copy.":
      "Poistetaanko {n} tuloksesi keskusteluineen ja kouluttajan palautteineen? Tätä ei voi perua. Lataa tietosi ensin, jos haluat kopion.",
    "Delete all {n} of your results, including transcripts and trainer feedback? This cannot be undone. Download your data first if you want a copy.":
      "Poistetaanko kaikki {n} tulostasi keskusteluineen ja kouluttajan palautteineen? Tätä ei voi perua. Lataa tietosi ensin, jos haluat kopion.",
    "Your results": "Tuloksesi",
    Scoring: "Pisteytys",
    "Learners are pseudonymised. Exports use research IDs. Export for analysis.":
      "Oppijat on pseudonymisoitu. Viennit käyttävät tutkimustunnuksia. Vie tiedot analyysiä varten.",
    "Your trainer confirms every score and can add feedback.":
      "Kouluttajasi vahvistaa jokaisen tuloksen ja voi lisätä palautetta.",
    "Scores wait for your review: check AI-marked answers, add feedback, then approve.":
      "Tulokset odottavat arviointiasi: tarkista tekoälyn arvioimat vastaukset, lisää palaute ja hyväksy.",
    "Download my data": "Lataa tietoni",
    "Delete my data": "Poista tietoni",
    "Runs whose written answers all have a mark: yours, or the AI's to accept.":
      "Suoritukset, joiden kaikilla kirjallisilla vastauksilla on arvio: sinun tai hyväksyttävä tekoälyn arvio.",
    "Approve with AI marks ({n})": "Hyväksy tekoälyn arvioilla ({n})",
    "Delete {n} play-test run? Learner results are kept.":
      "Poistetaanko {n} testisuoritus? Oppijoiden tulokset säilyvät.",
    "Delete all {n} play-test runs? Learner results are kept.":
      "Poistetaanko kaikki {n} testisuoritusta? Oppijoiden tulokset säilyvät.",
    "Clear test runs": "Tyhjennä testisuoritukset",
    "Download Excel": "Lataa Excel",
    "Completed runs": "Valmiit suoritukset",
    "Average score": "Keskiarvo",
    "Safety gate triggered": "Turvallisuusraja lauennut",
    "Needs my review {n}": "Odottaa arviotani {n}",
    "Awaiting review": "Odottaa arviointia",
    "Test runs {n}": "Testisuoritukset {n}",
    All: "Kaikki",
    Approved: "Hyväksytty",
    "No results yet": "Ei vielä tuloksia",
    "Completed simulations appear here.": "Valmiit simulaatiot näkyvät tässä.",
    Simulation: "Simulaatio",
    Participant: "Osallistuja",
    Date: "Päivämäärä",
    Score: "Pisteet",
    Review: "Arviointi",
    Actions: "Toiminnot",
    "Deleted simulation": "Poistettu simulaatio",
    adjusted: "muutettu",
    "Awaiting trainer": "Odottaa kouluttajaa",
    "To review": "Arvioitavana",
    test: "testi",
    Assess: "Arvioi",
    Open: "Avaa",
    "Accepts the AI's marks for answers you haven't marked":
      "Hyväksyy tekoälyn arviot vastauksiin, joita et ole arvioinut",
    Approve: "Hyväksy",
    "Mark {n} answer first": "Arvioi ensin {n} vastaus",
    "Mark {n} answers first": "Arvioi ensin {n} vastausta",
    "AI checking…": "Tekoäly tarkistaa…",
    simulation: "simulaatio",
    // Decision shares and exports
    Decision: "Päätös",
    Runs: "Suoritukset",
    "Options chosen": "Valitut vaihtoehdot",
    "Unsafe choice": "Vaarallinen valinta",
    "safety-critical": "turvallisuuskriittinen",
    "{n} run": "{n} suoritus",
    "{n} runs": "{n} suoritusta",
    "Decisions appear once learners play.":
      "Päätökset näkyvät, kun oppijat pelaavat.",
    "No safety-critical choices in this class so far.":
      "Tässä ryhmässä ei ole toistaiseksi tehty turvallisuuskriittisiä valintoja.",
    "More formats": "Lisää muotoja",
    "Event log (CSV)": "Tapahtumaloki (CSV)",
    "Every message and decision with timing":
      "Jokainen viesti ja päätös ajoituksineen",
    "Answers and marks (CSV)": "Vastaukset ja arviot (CSV)",
    "Written answers with AI and trainer marks and reasons":
      "Kirjalliset vastaukset tekoälyn ja kouluttajan arvioineen ja perusteluineen",
    "Decision shares (CSV)": "Päätösjakaumat (CSV)",
    "Per decision: % of runs choosing each option":
      "Päätöksittäin: kunkin vaihtoehdon valinneiden suoritusten %",
    "JSON with codebook": "JSON ja koodikirja",
    "All runs, events and questionnaires, with variable definitions":
      "Kaikki suoritukset, tapahtumat ja kyselyt muuttujamäärittelyineen",
    "xAPI statements": "xAPI-lausekkeet",
    "For a learning record store (xAPI 1.0.3)":
      "Oppimistietovarastoon (xAPI 1.0.3)",
  },
  el: {
    "Not available for research": "Μη διαθέσιμο για έρευνα",
    "This result belongs to someone else.":
      "Αυτό το αποτέλεσμα ανήκει σε άλλον χρήστη.",
    "This learner has not allowed research use of their results.":
      "Αυτός ο εκπαιδευόμενος δεν έχει επιτρέψει τη χρήση των αποτελεσμάτων του για έρευνα.",
    "You can only open your own results.":
      "Μπορείτε να ανοίξετε μόνο τα δικά σας αποτελέσματα.",
    "Back to my results": "Πίσω στα αποτελέσματά μου",
    "This result was not found.": "Το αποτέλεσμα δεν βρέθηκε.",
    "Back to results": "Πίσω στα αποτελέσματα",
    "Overall result": "Συνολικό αποτέλεσμα",
    "Calculated {n}, changed by trainer":
      "Υπολογίστηκε {n}, άλλαξε από τον εκπαιδευτή",
    "{n} written answer not scored yet":
      "{n} γραπτή απάντηση δεν έχει βαθμολογηθεί ακόμη",
    "{n} written answers not scored yet":
      "{n} γραπτές απαντήσεις δεν έχουν βαθμολογηθεί ακόμη",
    "A safety-critical rule was broken during this run. The score is capped at 45 regardless of the other KPIs.":
      "Σε αυτή την εκτέλεση παραβιάστηκε κανόνας κρίσιμος για την ασφάλεια. Η βαθμολογία περιορίζεται στο 45, ανεξάρτητα από τους άλλους δείκτες.",
    "“{option}” ({block}, {effect})": "«{option}» ({block}, {effect})",
    "a decision": "μια απόφαση",
    "{kpi} fell by {n}, mostly because you chose {a} and {b}.":
      "{kpi}: μείωση κατά {n}, κυρίως επειδή επιλέξατε {a} και {b}.",
    "{kpi} fell by {n}, mostly because you chose {a}.":
      "{kpi}: μείωση κατά {n}, κυρίως επειδή επιλέξατε {a}.",
    "of 100": "από 100",
    "Not yet competent": "Όχι ακόμη επαρκής",
    Developing: "Σε εξέλιξη",
    Competent: "Επαρκής",
    Strong: "Πολύ καλός",
    "Approved by trainer": "Εγκρίθηκε από τον εκπαιδευτή",
    "Waiting for your review": "Αναμένει τον έλεγχό σας",
    "Waiting for trainer review": "Αναμένει έλεγχο από εκπαιδευτή",
    "Waiting for your trainer": "Αναμένει τον εκπαιδευτή σας",
    "AI voiced the characters and may have helped draft this scenario. Decisions are scored by fixed rules; written answers are checked by AI. A trainer confirms every result before it counts.":
      "Η ΤΝ έδωσε φωνή στους χαρακτήρες και ίσως βοήθησε στη σύνταξη αυτού του σεναρίου. Οι αποφάσεις βαθμολογούνται με σταθερούς κανόνες· οι γραπτές απαντήσεις ελέγχονται από ΤΝ. Ένας εκπαιδευτής επιβεβαιώνει κάθε αποτέλεσμα πριν μετρήσει.",
    "AI voiced the characters. Decisions are scored by fixed rules; written answers are checked by AI. A trainer confirms every result before it counts.":
      "Η ΤΝ έδωσε φωνή στους χαρακτήρες. Οι αποφάσεις βαθμολογούνται με σταθερούς κανόνες· οι γραπτές απαντήσεις ελέγχονται από ΤΝ. Ένας εκπαιδευτής επιβεβαιώνει κάθε αποτέλεσμα πριν μετρήσει.",
    "AI is checking the written answers…":
      "Η ΤΝ ελέγχει τις γραπτές απαντήσεις…",
    "AI check of written answers is off. Try again":
      "Ο έλεγχος γραπτών απαντήσεων από ΤΝ είναι ανενεργός. Δοκιμάστε ξανά",
    "AI check of written answers failed. Try again":
      "Ο έλεγχος γραπτών απαντήσεων από ΤΝ απέτυχε. Δοκιμάστε ξανά",
    "Approved by {name} on {date}": "Εγκρίθηκε από {name} στις {date}",
    "Approved by {name}": "Εγκρίθηκε από {name}",
    "Score changed {from} → {to}": "Η βαθμολογία άλλαξε {from} → {to}",
    "Feedback from your trainer": "Σχόλια από τον εκπαιδευτή σας",
    "AI is still checking the written answers.":
      "Η ΤΝ ελέγχει ακόμη τις γραπτές απαντήσεις.",
    "Mark {n} written answer first, or accept the AI's marks.":
      "Αξιολογήστε πρώτα {n} γραπτή απάντηση ή αποδεχτείτε τις αξιολογήσεις της ΤΝ.",
    "Mark {n} written answers first, or accept the AI's marks.":
      "Αξιολογήστε πρώτα {n} γραπτές απαντήσεις ή αποδεχτείτε τις αξιολογήσεις της ΤΝ.",
    "Mark {n} written answer first.": "Αξιολογήστε πρώτα {n} γραπτή απάντηση.",
    "Mark {n} written answers first.":
      "Αξιολογήστε πρώτα {n} γραπτές απαντήσεις.",
    "Accept all AI marks ({n})": "Αποδοχή όλων των αξιολογήσεων ΤΝ ({n})",
    "Approve and release to learner":
      "Έγκριση και κοινοποίηση στον εκπαιδευόμενο",
    "Reopen review": "Επανάνοιγμα αξιολόγησης",
    "Reopen this review?": "Επανάνοιγμα αυτής της αξιολόγησης;",
    Cancel: "Ακύρωση",
    Reopen: "Επανάνοιγμα",
    "The learner stops seeing this result as approved until you approve it again. The reason is kept in the access log.":
      "Ο εκπαιδευόμενος δεν θα βλέπει το αποτέλεσμα ως εγκεκριμένο μέχρι να το εγκρίνετε ξανά. Ο λόγος καταγράφεται στο αρχείο πρόσβασης.",
    "Reason (at least {n} characters)": "Λόγος (τουλάχιστον {n} χαρακτήρες)",
    "Play again": "Παίξτε ξανά",
    'Delete the result "{title}" for {learner}? This cannot be undone.':
      "Διαγραφή του αποτελέσματος «{title}» για {learner}; Αυτό δεν αναιρείται.",
    "Delete result": "Διαγραφή αποτελέσματος",
    Outcome: "Έκβαση",
    Decisions: "Αποφάσεις",
    "Questions asked": "Ερωτήσεις",
    Success: "Επιτυχία",
    Partial: "Μερική",
    Fail: "Αποτυχία",
    "History ({n})": "Ιστορικό ({n})",
    "Your decisions": "Οι αποφάσεις σας",
    "Stronger option:": "Καλύτερη επιλογή:",
    "No decisions were made.": "Δεν λήφθηκαν αποφάσεις.",
    "Open answers to mark": "Ανοιχτές απαντήσεις προς αξιολόγηση",
    "Open answers": "Ανοιχτές απαντήσεις",
    "Your answers": "Οι απαντήσεις σας",
    "A strong answer:": "Μια καλή απάντηση:",
    "Not scored yet · trainer to grade":
      "Δεν έχει βαθμολογηθεί · θα αξιολογήσει ο εκπαιδευτής",
    "Checked by AI: {rating}. Your trainer will confirm it.":
      "Ελέγχθηκε από ΤΝ: {rating}. Ο εκπαιδευτής σας θα το επιβεβαιώσει.",
    AI: "ΤΝ",
    keywords: "λέξεις-κλειδιά",
    Reflection: "Αναστοχασμός",
    "Your reflection": "Ο αναστοχασμός σας",
    "Full transcript": "Πλήρες απομαγνητοφωνημένο κείμενο",
    Scene: "Σκηνή",
    Learner: "Εκπαιδευόμενος",
    You: "Εσείς",
    answer: "απάντηση",
    "Opened “{title}”": "Άνοιξε «{title}»",
    "Trainer:": "Εκπαιδευτής:",
    "Reopen the review to change comments":
      "Ανοίξτε ξανά την αξιολόγηση για να αλλάξετε σχόλια",
    "Add a comment for the learner…": "Προσθέστε σχόλιο για τον εκπαιδευόμενο…",
    "Your mark:": "Η αξιολόγησή σας:",
    "suggested by {source}: {rating}": "πρόταση ({source}): {rating}",
    "AI mark accepted": "Η αξιολόγηση της ΤΝ έγινε αποδεκτή",
    "You disagree with the AI ({rating}). Why?":
      "Διαφωνείτε με την ΤΝ ({rating}). Γιατί;",
    "(at least {n} characters, kept in the access log)":
      "(τουλάχιστον {n} χαρακτήρες, καταγράφεται στο αρχείο πρόσβασης)",
    "Save mark": "Αποθήκευση αξιολόγησης",
    "Reason for differing from the AI: “{reason}”":
      "Λόγος διαφωνίας με την ΤΝ: «{reason}»",
    "Reopen the review to change marks":
      "Ανοίξτε ξανά την αξιολόγηση για να αλλάξετε αξιολογήσεις",
    "Comment on this answer…": "Σχολιάστε αυτή την απάντηση…",
    "Comment on this answer": "Σχολιάστε αυτή την απάντηση",
    Met: "Επιτεύχθηκε",
    "Partly met": "Εν μέρει",
    "Not met": "Δεν επιτεύχθηκε",
    "AI assessor": "Αξιολογητής ΤΝ",
    "confidence {level}": "βεβαιότητα {level}",
    low: "χαμηλή",
    medium: "μέτρια",
    high: "υψηλή",
    "A suggestion only. Your mark below replaces it.":
      "Μόνο πρόταση. Η αξιολόγησή σας παρακάτω την αντικαθιστά.",
    "Score saved": "Η βαθμολογία αποθηκεύτηκε",
    "Grade saved": "Ο βαθμός αποθηκεύτηκε",
    "Your assessment": "Η αξιολόγησή σας",
    "Released to the learner. Reopen the review to make changes.":
      "Κοινοποιήθηκε στον εκπαιδευόμενο. Ανοίξτε ξανά την αξιολόγηση για αλλαγές.",
    "Final score": "Τελική βαθμολογία",
    calculated: "υπολογισμένη",
    "Final score slider": "Ρυθμιστικό τελικής βαθμολογίας",
    "A safety-critical rule was broken; raising the score above 45 overrides the safety cap.":
      "Παραβιάστηκε κανόνας κρίσιμος για την ασφάλεια· αν αυξήσετε τη βαθμολογία πάνω από 45, παρακάμπτεται το όριο ασφάλειας.",
    "Reason for changing the score (required)":
      "Λόγος αλλαγής βαθμολογίας (υποχρεωτικό)",
    "Reason for changing the score": "Λόγος αλλαγής βαθμολογίας",
    "A reason of at least {n} characters is needed; it goes into the access log.":
      "Απαιτείται λόγος τουλάχιστον {n} χαρακτήρων· καταγράφεται στο αρχείο πρόσβασης.",
    "Save score": "Αποθήκευση βαθμολογίας",
    Grade: "Βαθμός",
    "Feedback for the learner": "Σχόλια για τον εκπαιδευόμενο",
    "What went well, what to practise next…":
      "Τι πήγε καλά, τι να εξασκήσει στη συνέχεια…",
    "Saves as you type. The learner sees it once you approve.":
      "Αποθηκεύεται καθώς πληκτρολογείτε. Ο εκπαιδευόμενος το βλέπει μόλις εγκρίνετε.",
    Competencies: "Δεξιότητες",
    "From the marks on the open answers linked to each competency.":
      "Με βάση τις αξιολογήσεις των ανοιχτών απαντήσεων που συνδέονται με κάθε δεξιότητα.",
    "based on {n} answer": "με βάση {n} απάντηση",
    "based on {n} answers": "με βάση {n} απαντήσεις",
    "Early indication": "Πρώτη ένδειξη",
    "trainer to confirm": "θα επιβεβαιώσει ο εκπαιδευτής",
    "Only one answer shows this so far; your trainer confirms the level.":
      "Μόνο μία απάντηση το δείχνει προς το παρόν· ο εκπαιδευτής σας επιβεβαιώνει το επίπεδο.",
    "Your knowledge check": "Ο έλεγχος γνώσεών σας",
    Before: "Πριν",
    After: "Μετά",
    Change: "Μεταβολή",
    Improved: "Βελτιώθηκε",
    Slipped: "Υποχώρησε",
    Correct: "Σωστό",
    "Still to learn": "Χρειάζεται μελέτη",
    "Correct answer:": "Σωστή απάντηση:",
    "Next steps": "Επόμενα βήματα",
    "Where your written answers had the most room to grow.":
      "Πού οι γραπτές σας απαντήσεις είχαν τα περισσότερα περιθώρια βελτίωσης.",
    "Written answer": "Γραπτή απάντηση",
    "Not yet mentioned:": "Δεν αναφέρθηκαν ακόμη:",
    "Read:": "Διαβάστε:",
    "Approve {n} result? The AI's marks are accepted for answers you haven't marked, and learners see the results straight away.":
      "Έγκριση {n} αποτελέσματος; Οι αξιολογήσεις της ΤΝ γίνονται αποδεκτές για όσες απαντήσεις δεν έχετε αξιολογήσει, και οι εκπαιδευόμενοι βλέπουν αμέσως τα αποτελέσματα.",
    "Approve {n} results? The AI's marks are accepted for answers you haven't marked, and learners see the results straight away.":
      "Έγκριση {n} αποτελεσμάτων; Οι αξιολογήσεις της ΤΝ γίνονται αποδεκτές για όσες απαντήσεις δεν έχετε αξιολογήσει, και οι εκπαιδευόμενοι βλέπουν αμέσως τα αποτελέσματα.",
    "Delete your {n} result, including transcripts and trainer feedback? This cannot be undone. Download your data first if you want a copy.":
      "Διαγραφή του {n} αποτελέσματός σας, μαζί με συνομιλίες και σχόλια εκπαιδευτή; Αυτό δεν αναιρείται. Κατεβάστε πρώτα τα δεδομένα σας αν θέλετε αντίγραφο.",
    "Delete all {n} of your results, including transcripts and trainer feedback? This cannot be undone. Download your data first if you want a copy.":
      "Διαγραφή και των {n} αποτελεσμάτων σας, μαζί με συνομιλίες και σχόλια εκπαιδευτή; Αυτό δεν αναιρείται. Κατεβάστε πρώτα τα δεδομένα σας αν θέλετε αντίγραφο.",
    "Your results": "Τα αποτελέσματά σας",
    Scoring: "Βαθμολόγηση",
    "Learners are pseudonymised. Exports use research IDs. Export for analysis.":
      "Οι εκπαιδευόμενοι εμφανίζονται με ψευδώνυμα. Οι εξαγωγές χρησιμοποιούν ερευνητικά αναγνωριστικά. Εξαγωγή για ανάλυση.",
    "Your trainer confirms every score and can add feedback.":
      "Ο εκπαιδευτής σας επιβεβαιώνει κάθε βαθμολογία και μπορεί να προσθέσει σχόλια.",
    "Scores wait for your review: check AI-marked answers, add feedback, then approve.":
      "Οι βαθμολογίες περιμένουν τον έλεγχό σας: ελέγξτε τις απαντήσεις που αξιολόγησε η ΤΝ, προσθέστε σχόλια και εγκρίνετε.",
    "Download my data": "Λήψη των δεδομένων μου",
    "Delete my data": "Διαγραφή των δεδομένων μου",
    "Runs whose written answers all have a mark: yours, or the AI's to accept.":
      "Εκτελέσεις όπου όλες οι γραπτές απαντήσεις έχουν αξιολόγηση: δική σας ή της ΤΝ προς αποδοχή.",
    "Approve with AI marks ({n})": "Έγκριση με αξιολογήσεις ΤΝ ({n})",
    "Delete {n} play-test run? Learner results are kept.":
      "Διαγραφή {n} δοκιμαστικής εκτέλεσης; Τα αποτελέσματα των εκπαιδευόμενων διατηρούνται.",
    "Delete all {n} play-test runs? Learner results are kept.":
      "Διαγραφή και των {n} δοκιμαστικών εκτελέσεων; Τα αποτελέσματα των εκπαιδευόμενων διατηρούνται.",
    "Clear test runs": "Εκκαθάριση δοκιμαστικών εκτελέσεων",
    "Download Excel": "Λήψη Excel",
    "Completed runs": "Ολοκληρωμένες εκτελέσεις",
    "Average score": "Μέση βαθμολογία",
    "Safety gate triggered": "Ενεργοποίηση ορίου ασφάλειας",
    "Needs my review {n}": "Προς έλεγχο από εμένα {n}",
    "Awaiting review": "Αναμένει έλεγχο",
    "Test runs {n}": "Δοκιμαστικές εκτελέσεις {n}",
    All: "Όλα",
    Approved: "Εγκεκριμένα",
    "No results yet": "Δεν υπάρχουν ακόμη αποτελέσματα",
    "Completed simulations appear here.":
      "Οι ολοκληρωμένες προσομοιώσεις εμφανίζονται εδώ.",
    Simulation: "Προσομοίωση",
    Participant: "Συμμετέχων",
    Date: "Ημερομηνία",
    Score: "Βαθμολογία",
    Review: "Έλεγχος",
    Actions: "Ενέργειες",
    "Deleted simulation": "Διαγραμμένη προσομοίωση",
    adjusted: "τροποποιημένη",
    "Awaiting trainer": "Αναμένει εκπαιδευτή",
    "To review": "Προς έλεγχο",
    test: "δοκιμή",
    Assess: "Αξιολόγηση",
    Open: "Άνοιγμα",
    "Accepts the AI's marks for answers you haven't marked":
      "Αποδέχεται τις αξιολογήσεις της ΤΝ για όσες απαντήσεις δεν έχετε αξιολογήσει",
    Approve: "Έγκριση",
    "Mark {n} answer first": "Αξιολογήστε πρώτα {n} απάντηση",
    "Mark {n} answers first": "Αξιολογήστε πρώτα {n} απαντήσεις",
    "AI checking…": "Έλεγχος ΤΝ…",
    simulation: "προσομοίωση",
    Decision: "Απόφαση",
    Runs: "Εκτελέσεις",
    "Options chosen": "Επιλογές",
    "Unsafe choice": "Μη ασφαλής επιλογή",
    "safety-critical": "κρίσιμο για την ασφάλεια",
    "{n} run": "{n} εκτέλεση",
    "{n} runs": "{n} εκτελέσεις",
    "Decisions appear once learners play.":
      "Οι αποφάσεις εμφανίζονται μόλις παίξουν οι εκπαιδευόμενοι.",
    "No safety-critical choices in this class so far.":
      "Δεν υπάρχουν ακόμη επιλογές κρίσιμες για την ασφάλεια σε αυτή την τάξη.",
    "More formats": "Περισσότερες μορφές",
    "Event log (CSV)": "Αρχείο συμβάντων (CSV)",
    "Every message and decision with timing":
      "Κάθε μήνυμα και απόφαση με χρονισμό",
    "Answers and marks (CSV)": "Απαντήσεις και αξιολογήσεις (CSV)",
    "Written answers with AI and trainer marks and reasons":
      "Γραπτές απαντήσεις με αξιολογήσεις και αιτιολογήσεις ΤΝ και εκπαιδευτή",
    "Decision shares (CSV)": "Κατανομή αποφάσεων (CSV)",
    "Per decision: % of runs choosing each option":
      "Ανά απόφαση: % εκτελέσεων που επέλεξαν κάθε επιλογή",
    "JSON with codebook": "JSON με κωδικολόγιο",
    "All runs, events and questionnaires, with variable definitions":
      "Όλες οι εκτελέσεις, τα συμβάντα και τα ερωτηματολόγια, με ορισμούς μεταβλητών",
    "xAPI statements": "Δηλώσεις xAPI",
    "For a learning record store (xAPI 1.0.3)":
      "Για αποθήκη μαθησιακών εγγραφών (xAPI 1.0.3)",
  },
  it: {
    "Not available for research": "Non disponibile per la ricerca",
    "This result belongs to someone else.":
      "Questo risultato appartiene a un'altra persona.",
    "This learner has not allowed research use of their results.":
      "Questo partecipante non ha autorizzato l'uso dei suoi risultati per la ricerca.",
    "You can only open your own results.": "Puoi aprire solo i tuoi risultati.",
    "Back to my results": "Torna ai miei risultati",
    "This result was not found.": "Risultato non trovato.",
    "Back to results": "Torna ai risultati",
    "Overall result": "Risultato complessivo",
    "Calculated {n}, changed by trainer":
      "Calcolato {n}, modificato dal formatore",
    "{n} written answer not scored yet":
      "{n} risposta scritta non ancora valutata",
    "{n} written answers not scored yet":
      "{n} risposte scritte non ancora valutate",
    "A safety-critical rule was broken during this run. The score is capped at 45 regardless of the other KPIs.":
      "Durante questa sessione è stata violata una regola critica per la sicurezza. Il punteggio è limitato a 45, indipendentemente dagli altri KPI.",
    "“{option}” ({block}, {effect})": "«{option}» ({block}, {effect})",
    "a decision": "una decisione",
    "{kpi} fell by {n}, mostly because you chose {a} and {b}.":
      "{kpi} è calata di {n}, soprattutto perché hai scelto {a} e {b}.",
    "{kpi} fell by {n}, mostly because you chose {a}.":
      "{kpi} è calata di {n}, soprattutto perché hai scelto {a}.",
    "of 100": "su 100",
    "Not yet competent": "Non ancora competente",
    Developing: "In sviluppo",
    Competent: "Competente",
    Strong: "Eccellente",
    "Approved by trainer": "Approvato dal formatore",
    "Waiting for your review": "In attesa della tua revisione",
    "Waiting for trainer review": "In attesa della revisione del formatore",
    "Waiting for your trainer": "In attesa del tuo formatore",
    "AI voiced the characters and may have helped draft this scenario. Decisions are scored by fixed rules; written answers are checked by AI. A trainer confirms every result before it counts.":
      "L'IA ha dato voce ai personaggi e potrebbe aver aiutato a scrivere questo scenario. Le decisioni sono valutate con regole fisse; le risposte scritte sono controllate dall'IA. Un formatore conferma ogni risultato prima che sia valido.",
    "AI voiced the characters. Decisions are scored by fixed rules; written answers are checked by AI. A trainer confirms every result before it counts.":
      "L'IA ha dato voce ai personaggi. Le decisioni sono valutate con regole fisse; le risposte scritte sono controllate dall'IA. Un formatore conferma ogni risultato prima che sia valido.",
    "AI is checking the written answers…":
      "L'IA sta controllando le risposte scritte…",
    "AI check of written answers is off. Try again":
      "Il controllo IA delle risposte scritte è disattivato. Riprova",
    "AI check of written answers failed. Try again":
      "Il controllo IA delle risposte scritte non è riuscito. Riprova",
    "Approved by {name} on {date}": "Approvato da {name} il {date}",
    "Approved by {name}": "Approvato da {name}",
    "Score changed {from} → {to}": "Punteggio modificato {from} → {to}",
    "Feedback from your trainer": "Feedback del tuo formatore",
    "AI is still checking the written answers.":
      "L'IA sta ancora controllando le risposte scritte.",
    "Mark {n} written answer first, or accept the AI's marks.":
      "Valuta prima {n} risposta scritta, oppure accetta le valutazioni dell'IA.",
    "Mark {n} written answers first, or accept the AI's marks.":
      "Valuta prima {n} risposte scritte, oppure accetta le valutazioni dell'IA.",
    "Mark {n} written answer first.": "Valuta prima {n} risposta scritta.",
    "Mark {n} written answers first.": "Valuta prima {n} risposte scritte.",
    "Accept all AI marks ({n})": "Accetta tutte le valutazioni IA ({n})",
    "Approve and release to learner": "Approva e pubblica al partecipante",
    "Reopen review": "Riapri la revisione",
    "Reopen this review?": "Riaprire questa revisione?",
    Cancel: "Annulla",
    Reopen: "Riapri",
    "The learner stops seeing this result as approved until you approve it again. The reason is kept in the access log.":
      "Il partecipante non vedrà più questo risultato come approvato finché non lo approverai di nuovo. Il motivo viene salvato nel registro degli accessi.",
    "Reason (at least {n} characters)": "Motivo (almeno {n} caratteri)",
    "Play again": "Gioca di nuovo",
    'Delete the result "{title}" for {learner}? This cannot be undone.':
      "Eliminare il risultato «{title}» di {learner}? L'operazione non può essere annullata.",
    "Delete result": "Elimina risultato",
    Outcome: "Esito",
    Decisions: "Decisioni",
    "Questions asked": "Domande poste",
    Success: "Successo",
    Partial: "Parziale",
    Fail: "Fallito",
    "History ({n})": "Cronologia ({n})",
    "Your decisions": "Le tue decisioni",
    "Stronger option:": "Opzione migliore:",
    "No decisions were made.": "Nessuna decisione presa.",
    "Open answers to mark": "Risposte aperte da valutare",
    "Open answers": "Risposte aperte",
    "Your answers": "Le tue risposte",
    "A strong answer:": "Una buona risposta:",
    "Not scored yet · trainer to grade":
      "Non ancora valutata · la valuterà il formatore",
    "Checked by AI: {rating}. Your trainer will confirm it.":
      "Controllata dall'IA: {rating}. Il tuo formatore la confermerà.",
    AI: "IA",
    keywords: "parole chiave",
    Reflection: "Riflessione",
    "Your reflection": "La tua riflessione",
    "Full transcript": "Trascrizione completa",
    Scene: "Scena",
    Learner: "Partecipante",
    You: "Tu",
    answer: "risposta",
    "Opened “{title}”": "Ha aperto «{title}»",
    "Trainer:": "Formatore:",
    "Reopen the review to change comments":
      "Riapri la revisione per modificare i commenti",
    "Add a comment for the learner…":
      "Aggiungi un commento per il partecipante…",
    "Your mark:": "La tua valutazione:",
    "suggested by {source}: {rating}": "suggerito da {source}: {rating}",
    "AI mark accepted": "Valutazione IA accettata",
    "You disagree with the AI ({rating}). Why?":
      "Non sei d'accordo con l'IA ({rating}). Perché?",
    "(at least {n} characters, kept in the access log)":
      "(almeno {n} caratteri, salvato nel registro degli accessi)",
    "Save mark": "Salva valutazione",
    "Reason for differing from the AI: “{reason}”":
      "Motivo del disaccordo con l'IA: «{reason}»",
    "Reopen the review to change marks":
      "Riapri la revisione per modificare le valutazioni",
    "Comment on this answer…": "Commenta questa risposta…",
    "Comment on this answer": "Commenta questa risposta",
    Met: "Raggiunto",
    "Partly met": "Parzialmente",
    "Not met": "Non raggiunto",
    "AI assessor": "Valutatore IA",
    "confidence {level}": "affidabilità {level}",
    low: "bassa",
    medium: "media",
    high: "alta",
    "A suggestion only. Your mark below replaces it.":
      "Solo un suggerimento. La tua valutazione qui sotto lo sostituisce.",
    "Score saved": "Punteggio salvato",
    "Grade saved": "Giudizio salvato",
    "Your assessment": "La tua valutazione",
    "Released to the learner. Reopen the review to make changes.":
      "Pubblicato al partecipante. Riapri la revisione per apportare modifiche.",
    "Final score": "Punteggio finale",
    calculated: "calcolato",
    "Final score slider": "Cursore del punteggio finale",
    "A safety-critical rule was broken; raising the score above 45 overrides the safety cap.":
      "È stata violata una regola critica per la sicurezza; alzando il punteggio sopra 45 si supera il limite di sicurezza.",
    "Reason for changing the score (required)":
      "Motivo della modifica del punteggio (obbligatorio)",
    "Reason for changing the score": "Motivo della modifica del punteggio",
    "A reason of at least {n} characters is needed; it goes into the access log.":
      "Serve un motivo di almeno {n} caratteri; viene salvato nel registro degli accessi.",
    "Save score": "Salva punteggio",
    Grade: "Giudizio",
    "Feedback for the learner": "Feedback per il partecipante",
    "What went well, what to practise next…":
      "Cosa è andato bene, cosa esercitare dopo…",
    "Saves as you type. The learner sees it once you approve.":
      "Si salva mentre scrivi. Il partecipante lo vede dopo la tua approvazione.",
    Competencies: "Competenze",
    "From the marks on the open answers linked to each competency.":
      "In base alle valutazioni delle risposte aperte collegate a ciascuna competenza.",
    "based on {n} answer": "basato su {n} risposta",
    "based on {n} answers": "basato su {n} risposte",
    "Early indication": "Prima indicazione",
    "trainer to confirm": "da confermare dal formatore",
    "Only one answer shows this so far; your trainer confirms the level.":
      "Per ora lo mostra una sola risposta; il tuo formatore conferma il livello.",
    "Your knowledge check": "La tua verifica delle conoscenze",
    Before: "Prima",
    After: "Dopo",
    Change: "Variazione",
    Improved: "Migliorato",
    Slipped: "Peggiorato",
    Correct: "Corretto",
    "Still to learn": "Da imparare",
    "Correct answer:": "Risposta corretta:",
    "Next steps": "Prossimi passi",
    "Where your written answers had the most room to grow.":
      "Dove le tue risposte scritte avevano più margine di miglioramento.",
    "Written answer": "Risposta scritta",
    "Not yet mentioned:": "Non ancora menzionato:",
    "Read:": "Leggi:",
    "Approve {n} result? The AI's marks are accepted for answers you haven't marked, and learners see the results straight away.":
      "Approvare {n} risultato? Le valutazioni dell'IA vengono accettate per le risposte che non hai valutato e i partecipanti vedono subito i risultati.",
    "Approve {n} results? The AI's marks are accepted for answers you haven't marked, and learners see the results straight away.":
      "Approvare {n} risultati? Le valutazioni dell'IA vengono accettate per le risposte che non hai valutato e i partecipanti vedono subito i risultati.",
    "Delete your {n} result, including transcripts and trainer feedback? This cannot be undone. Download your data first if you want a copy.":
      "Eliminare il tuo {n} risultato, incluse trascrizioni e feedback del formatore? L'operazione non può essere annullata. Scarica prima i tuoi dati se vuoi una copia.",
    "Delete all {n} of your results, including transcripts and trainer feedback? This cannot be undone. Download your data first if you want a copy.":
      "Eliminare tutti i tuoi {n} risultati, incluse trascrizioni e feedback del formatore? L'operazione non può essere annullata. Scarica prima i tuoi dati se vuoi una copia.",
    "Your results": "I tuoi risultati",
    Scoring: "Valutazione",
    "Learners are pseudonymised. Exports use research IDs. Export for analysis.":
      "I partecipanti sono pseudonimizzati. Le esportazioni usano ID di ricerca. Esporta per l'analisi.",
    "Your trainer confirms every score and can add feedback.":
      "Il tuo formatore conferma ogni punteggio e può aggiungere un feedback.",
    "Scores wait for your review: check AI-marked answers, add feedback, then approve.":
      "I punteggi attendono la tua revisione: controlla le risposte valutate dall'IA, aggiungi un feedback, poi approva.",
    "Download my data": "Scarica i miei dati",
    "Delete my data": "Elimina i miei dati",
    "Runs whose written answers all have a mark: yours, or the AI's to accept.":
      "Sessioni in cui tutte le risposte scritte hanno una valutazione: la tua o quella dell'IA da accettare.",
    "Approve with AI marks ({n})": "Approva con le valutazioni IA ({n})",
    "Delete {n} play-test run? Learner results are kept.":
      "Eliminare {n} sessione di prova? I risultati dei partecipanti vengono mantenuti.",
    "Delete all {n} play-test runs? Learner results are kept.":
      "Eliminare tutte le {n} sessioni di prova? I risultati dei partecipanti vengono mantenuti.",
    "Clear test runs": "Elimina sessioni di prova",
    "Download Excel": "Scarica Excel",
    "Completed runs": "Sessioni completate",
    "Average score": "Punteggio medio",
    "Safety gate triggered": "Limite di sicurezza attivato",
    "Needs my review {n}": "Da rivedere {n}",
    "Awaiting review": "In attesa di revisione",
    "Test runs {n}": "Sessioni di prova {n}",
    All: "Tutti",
    Approved: "Approvato",
    "No results yet": "Ancora nessun risultato",
    "Completed simulations appear here.":
      "Le simulazioni completate compaiono qui.",
    Simulation: "Simulazione",
    Participant: "Partecipante",
    Date: "Data",
    Score: "Punteggio",
    Review: "Revisione",
    Actions: "Azioni",
    "Deleted simulation": "Simulazione eliminata",
    adjusted: "modificato",
    "Awaiting trainer": "In attesa del formatore",
    "To review": "Da rivedere",
    test: "prova",
    Assess: "Valuta",
    Open: "Apri",
    "Accepts the AI's marks for answers you haven't marked":
      "Accetta le valutazioni dell'IA per le risposte che non hai valutato",
    Approve: "Approva",
    "Mark {n} answer first": "Valuta prima {n} risposta",
    "Mark {n} answers first": "Valuta prima {n} risposte",
    "AI checking…": "Controllo IA…",
    simulation: "simulazione",
    Decision: "Decisione",
    Runs: "Sessioni",
    "Options chosen": "Opzioni scelte",
    "Unsafe choice": "Scelta non sicura",
    "safety-critical": "critica per la sicurezza",
    "{n} run": "{n} sessione",
    "{n} runs": "{n} sessioni",
    "Decisions appear once learners play.":
      "Le decisioni compaiono quando i partecipanti giocano.",
    "No safety-critical choices in this class so far.":
      "Finora nessuna scelta critica per la sicurezza in questa classe.",
    "More formats": "Altri formati",
    "Event log (CSV)": "Registro eventi (CSV)",
    "Every message and decision with timing":
      "Ogni messaggio e decisione con i tempi",
    "Answers and marks (CSV)": "Risposte e valutazioni (CSV)",
    "Written answers with AI and trainer marks and reasons":
      "Risposte scritte con valutazioni e motivazioni di IA e formatore",
    "Decision shares (CSV)": "Distribuzione delle decisioni (CSV)",
    "Per decision: % of runs choosing each option":
      "Per decisione: % di sessioni che hanno scelto ogni opzione",
    "JSON with codebook": "JSON con codebook",
    "All runs, events and questionnaires, with variable definitions":
      "Tutte le sessioni, gli eventi e i questionari, con le definizioni delle variabili",
    "xAPI statements": "Statement xAPI",
    "For a learning record store (xAPI 1.0.3)":
      "Per un learning record store (xAPI 1.0.3)",
  },
  sr: {
    "Not available for research": "Nije dostupno za istraživanje",
    "This result belongs to someone else.":
      "Ovaj rezultat pripada nekom drugom.",
    "This learner has not allowed research use of their results.":
      "Ovaj polaznik nije dozvolio upotrebu svojih rezultata za istraživanje.",
    "You can only open your own results.":
      "Možete otvoriti samo svoje rezultate.",
    "Back to my results": "Nazad na moje rezultate",
    "This result was not found.": "Rezultat nije pronađen.",
    "Back to results": "Nazad na rezultate",
    "Overall result": "Ukupni rezultat",
    "Calculated {n}, changed by trainer": "Izračunato {n}, izmenio instruktor",
    "{n} written answer not scored yet": "Neocenjenih pisanih odgovora: {n}",
    "{n} written answers not scored yet": "Neocenjenih pisanih odgovora: {n}",
    "A safety-critical rule was broken during this run. The score is capped at 45 regardless of the other KPIs.":
      "Tokom ovog prolaza prekršeno je pravilo ključno za bezbednost. Rezultat je ograničen na 45, bez obzira na ostale KPI.",
    "“{option}” ({block}, {effect})": "„{option}“ ({block}, {effect})",
    "a decision": "odluka",
    "{kpi} fell by {n}, mostly because you chose {a} and {b}.":
      "{kpi}: pad za {n}, uglavnom zato što ste izabrali {a} i {b}.",
    "{kpi} fell by {n}, mostly because you chose {a}.":
      "{kpi}: pad za {n}, uglavnom zato što ste izabrali {a}.",
    "of 100": "od 100",
    "Not yet competent": "Još nije kompetentan",
    Developing: "U razvoju",
    Competent: "Kompetentan",
    Strong: "Odličan",
    "Approved by trainer": "Odobrio instruktor",
    "Waiting for your review": "Čeka vašu proveru",
    "Waiting for trainer review": "Čeka proveru instruktora",
    "Waiting for your trainer": "Čeka vašeg instruktora",
    "AI voiced the characters and may have helped draft this scenario. Decisions are scored by fixed rules; written answers are checked by AI. A trainer confirms every result before it counts.":
      "AI je dao glas likovima i možda je pomogao u pisanju ovog scenarija. Odluke se boduju po fiksnim pravilima; pisane odgovore proverava AI. Instruktor potvrđuje svaki rezultat pre nego što se računa.",
    "AI voiced the characters. Decisions are scored by fixed rules; written answers are checked by AI. A trainer confirms every result before it counts.":
      "AI je dao glas likovima. Odluke se boduju po fiksnim pravilima; pisane odgovore proverava AI. Instruktor potvrđuje svaki rezultat pre nego što se računa.",
    "AI is checking the written answers…": "AI proverava pisane odgovore…",
    "AI check of written answers is off. Try again":
      "AI provera pisanih odgovora je isključena. Pokušajte ponovo",
    "AI check of written answers failed. Try again":
      "AI provera pisanih odgovora nije uspela. Pokušajte ponovo",
    "Approved by {name} on {date}": "Odobrio/la {name}, {date}",
    "Approved by {name}": "Odobrio/la {name}",
    "Score changed {from} → {to}": "Rezultat izmenjen {from} → {to}",
    "Feedback from your trainer": "Povratna informacija vašeg instruktora",
    "AI is still checking the written answers.":
      "AI još proverava pisane odgovore.",
    "Mark {n} written answer first, or accept the AI's marks.":
      "Prvo ocenite pisane odgovore ({n}) ili prihvatite AI ocene.",
    "Mark {n} written answers first, or accept the AI's marks.":
      "Prvo ocenite pisane odgovore ({n}) ili prihvatite AI ocene.",
    "Mark {n} written answer first.": "Prvo ocenite pisane odgovore ({n}).",
    "Mark {n} written answers first.": "Prvo ocenite pisane odgovore ({n}).",
    "Accept all AI marks ({n})": "Prihvati sve AI ocene ({n})",
    "Approve and release to learner": "Odobri i objavi polazniku",
    "Reopen review": "Ponovo otvori proveru",
    "Reopen this review?": "Ponovo otvoriti ovu proveru?",
    Cancel: "Otkaži",
    Reopen: "Ponovo otvori",
    "The learner stops seeing this result as approved until you approve it again. The reason is kept in the access log.":
      "Polaznik više neće videti ovaj rezultat kao odobren dok ga ponovo ne odobrite. Razlog se čuva u evidenciji pristupa.",
    "Reason (at least {n} characters)": "Razlog (najmanje {n} znakova)",
    "Play again": "Igraj ponovo",
    'Delete the result "{title}" for {learner}? This cannot be undone.':
      "Obrisati rezultat „{title}“ za {learner}? Ovo se ne može poništiti.",
    "Delete result": "Obriši rezultat",
    Outcome: "Ishod",
    Decisions: "Odluke",
    "Questions asked": "Postavljena pitanja",
    Success: "Uspeh",
    Partial: "Delimično",
    Fail: "Neuspeh",
    "History ({n})": "Istorija ({n})",
    "Your decisions": "Vaše odluke",
    "Stronger option:": "Bolja opcija:",
    "No decisions were made.": "Nije doneta nijedna odluka.",
    "Open answers to mark": "Otvoreni odgovori za ocenjivanje",
    "Open answers": "Otvoreni odgovori",
    "Your answers": "Vaši odgovori",
    "A strong answer:": "Dobar odgovor:",
    "Not scored yet · trainer to grade":
      "Još nije ocenjeno · oceniće instruktor",
    "Checked by AI: {rating}. Your trainer will confirm it.":
      "Proverio AI: {rating}. Vaš instruktor će to potvrditi.",
    AI: "AI",
    keywords: "ključne reči",
    Reflection: "Refleksija",
    "Your reflection": "Vaša refleksija",
    "Full transcript": "Ceo transkript",
    Scene: "Scena",
    Learner: "Polaznik",
    You: "Vi",
    answer: "odgovor",
    "Opened “{title}”": "Otvoren „{title}“",
    "Trainer:": "Instruktor:",
    "Reopen the review to change comments":
      "Ponovo otvorite proveru da biste izmenili komentare",
    "Add a comment for the learner…": "Dodajte komentar za polaznika…",
    "Your mark:": "Vaša ocena:",
    "suggested by {source}: {rating}": "predlog ({source}): {rating}",
    "AI mark accepted": "AI ocena prihvaćena",
    "You disagree with the AI ({rating}). Why?":
      "Ne slažete se sa AI ({rating}). Zašto?",
    "(at least {n} characters, kept in the access log)":
      "(najmanje {n} znakova, čuva se u evidenciji pristupa)",
    "Save mark": "Sačuvaj ocenu",
    "Reason for differing from the AI: “{reason}”":
      "Razlog neslaganja sa AI: „{reason}“",
    "Reopen the review to change marks":
      "Ponovo otvorite proveru da biste izmenili ocene",
    "Comment on this answer…": "Komentarišite ovaj odgovor…",
    "Comment on this answer": "Komentarišite ovaj odgovor",
    Met: "Ispunjeno",
    "Partly met": "Delimično",
    "Not met": "Nije ispunjeno",
    "AI assessor": "AI ocenjivač",
    "confidence {level}": "pouzdanost: {level}",
    low: "niska",
    medium: "srednja",
    high: "visoka",
    "A suggestion only. Your mark below replaces it.":
      "Samo predlog. Vaša ocena ispod ga zamenjuje.",
    "Score saved": "Rezultat sačuvan",
    "Grade saved": "Ocena sačuvana",
    "Your assessment": "Vaša procena",
    "Released to the learner. Reopen the review to make changes.":
      "Objavljeno polazniku. Ponovo otvorite proveru da biste uneli izmene.",
    "Final score": "Konačni rezultat",
    calculated: "izračunato",
    "Final score slider": "Klizač konačnog rezultata",
    "A safety-critical rule was broken; raising the score above 45 overrides the safety cap.":
      "Prekršeno je pravilo ključno za bezbednost; podizanjem rezultata iznad 45 zaobilazi se bezbednosno ograničenje.",
    "Reason for changing the score (required)":
      "Razlog izmene rezultata (obavezno)",
    "Reason for changing the score": "Razlog izmene rezultata",
    "A reason of at least {n} characters is needed; it goes into the access log.":
      "Potreban je razlog od najmanje {n} znakova; upisuje se u evidenciju pristupa.",
    "Save score": "Sačuvaj rezultat",
    Grade: "Ocena",
    "Feedback for the learner": "Povratna informacija za polaznika",
    "What went well, what to practise next…":
      "Šta je dobro prošlo, šta dalje vežbati…",
    "Saves as you type. The learner sees it once you approve.":
      "Čuva se dok kucate. Polaznik to vidi kada odobrite.",
    Competencies: "Kompetencije",
    "From the marks on the open answers linked to each competency.":
      "Na osnovu ocena otvorenih odgovora povezanih sa svakom kompetencijom.",
    "based on {n} answer": "broj odgovora: {n}",
    "based on {n} answers": "broj odgovora: {n}",
    "Early indication": "Rani pokazatelj",
    "trainer to confirm": "potvrđuje instruktor",
    "Only one answer shows this so far; your trainer confirms the level.":
      "Za sada to pokazuje samo jedan odgovor; vaš instruktor potvrđuje nivo.",
    "Your knowledge check": "Vaša provera znanja",
    Before: "Pre",
    After: "Posle",
    Change: "Promena",
    Improved: "Poboljšano",
    Slipped: "Pogoršano",
    Correct: "Tačno",
    "Still to learn": "Još za učenje",
    "Correct answer:": "Tačan odgovor:",
    "Next steps": "Sledeći koraci",
    "Where your written answers had the most room to grow.":
      "Gde su vaši pisani odgovori imali najviše prostora za napredak.",
    "Written answer": "Pisani odgovor",
    "Not yet mentioned:": "Još nije pomenuto:",
    "Read:": "Pročitajte:",
    "Approve {n} result? The AI's marks are accepted for answers you haven't marked, and learners see the results straight away.":
      "Odobriti rezultate ({n})? AI ocene se prihvataju za odgovore koje niste ocenili, a polaznici odmah vide rezultate.",
    "Approve {n} results? The AI's marks are accepted for answers you haven't marked, and learners see the results straight away.":
      "Odobriti rezultate ({n})? AI ocene se prihvataju za odgovore koje niste ocenili, a polaznici odmah vide rezultate.",
    "Delete your {n} result, including transcripts and trainer feedback? This cannot be undone. Download your data first if you want a copy.":
      "Obrisati vaš rezultat ({n}), uključujući transkript i povratnu informaciju instruktora? Ovo se ne može poništiti. Ako želite kopiju, prvo preuzmite svoje podatke.",
    "Delete all {n} of your results, including transcripts and trainer feedback? This cannot be undone. Download your data first if you want a copy.":
      "Obrisati sve vaše rezultate ({n}), uključujući transkripte i povratne informacije instruktora? Ovo se ne može poništiti. Ako želite kopiju, prvo preuzmite svoje podatke.",
    "Your results": "Vaši rezultati",
    Scoring: "Bodovanje",
    "Learners are pseudonymised. Exports use research IDs. Export for analysis.":
      "Polaznici su pseudonimizovani. Izvozi koriste istraživačke ID oznake. Izvezite za analizu.",
    "Your trainer confirms every score and can add feedback.":
      "Vaš instruktor potvrđuje svaki rezultat i može dodati povratnu informaciju.",
    "Scores wait for your review: check AI-marked answers, add feedback, then approve.":
      "Rezultati čekaju vašu proveru: pregledajte odgovore koje je ocenio AI, dodajte povratnu informaciju, pa odobrite.",
    "Download my data": "Preuzmi moje podatke",
    "Delete my data": "Obriši moje podatke",
    "Runs whose written answers all have a mark: yours, or the AI's to accept.":
      "Prolazi u kojima svi pisani odgovori imaju ocenu: vašu ili AI ocenu za prihvatanje.",
    "Approve with AI marks ({n})": "Odobri sa AI ocenama ({n})",
    "Delete {n} play-test run? Learner results are kept.":
      "Obrisati probni prolaz ({n})? Rezultati polaznika se zadržavaju.",
    "Delete all {n} play-test runs? Learner results are kept.":
      "Obrisati sve probne prolaze ({n})? Rezultati polaznika se zadržavaju.",
    "Clear test runs": "Obriši probne prolaze",
    "Download Excel": "Preuzmi Excel",
    "Completed runs": "Završeni prolazi",
    "Average score": "Prosečan rezultat",
    "Safety gate triggered": "Aktivirano bezbednosno ograničenje",
    "Needs my review {n}": "Čeka moju proveru {n}",
    "Awaiting review": "Čeka proveru",
    "Test runs {n}": "Probni prolazi {n}",
    All: "Sve",
    Approved: "Odobreno",
    "No results yet": "Još nema rezultata",
    "Completed simulations appear here.":
      "Završene simulacije se prikazuju ovde.",
    Simulation: "Simulacija",
    Participant: "Učesnik",
    Date: "Datum",
    Score: "Rezultat",
    Review: "Provera",
    Actions: "Radnje",
    "Deleted simulation": "Obrisana simulacija",
    adjusted: "izmenjeno",
    "Awaiting trainer": "Čeka instruktora",
    "To review": "Za proveru",
    test: "proba",
    Assess: "Oceni",
    Open: "Otvori",
    "Accepts the AI's marks for answers you haven't marked":
      "Prihvata AI ocene za odgovore koje niste ocenili",
    Approve: "Odobri",
    "Mark {n} answer first": "Prvo ocenite odgovore ({n})",
    "Mark {n} answers first": "Prvo ocenite odgovore ({n})",
    "AI checking…": "AI proverava…",
    simulation: "simulacija",
    Decision: "Odluka",
    Runs: "Prolazi",
    "Options chosen": "Izabrane opcije",
    "Unsafe choice": "Nebezbedan izbor",
    "safety-critical": "ključno za bezbednost",
    "{n} run": "Prolaza: {n}",
    "{n} runs": "Prolaza: {n}",
    "Decisions appear once learners play.":
      "Odluke se prikazuju kada polaznici igraju.",
    "No safety-critical choices in this class so far.":
      "U ovoj grupi za sada nema izbora ključnih za bezbednost.",
    "More formats": "Više formata",
    "Event log (CSV)": "Dnevnik događaja (CSV)",
    "Every message and decision with timing":
      "Svaka poruka i odluka sa vremenom",
    "Answers and marks (CSV)": "Odgovori i ocene (CSV)",
    "Written answers with AI and trainer marks and reasons":
      "Pisani odgovori sa ocenama i obrazloženjima AI i instruktora",
    "Decision shares (CSV)": "Raspodela odluka (CSV)",
    "Per decision: % of runs choosing each option":
      "Po odluci: % prolaza u kojima je izabrana svaka opcija",
    "JSON with codebook": "JSON sa šifarnikom",
    "All runs, events and questionnaires, with variable definitions":
      "Svi prolazi, događaji i upitnici, sa definicijama promenljivih",
    "xAPI statements": "xAPI izjave",
    "For a learning record store (xAPI 1.0.3)":
      "Za skladište zapisa o učenju (xAPI 1.0.3)",
  },
  pt: {
    // Access and not found
    "Not available for research": "Não disponível para investigação",
    "This result belongs to someone else.":
      "Este resultado pertence a outra pessoa.",
    "This learner has not allowed research use of their results.":
      "Este formando não autorizou a utilização dos seus resultados para investigação.",
    "You can only open your own results.":
      "Só pode abrir os seus próprios resultados.",
    "Back to my results": "Voltar aos meus resultados",
    "This result was not found.": "Este resultado não foi encontrado.",
    "Back to results": "Voltar aos resultados",
    // Score card
    "Overall result": "Resultado global",
    "Calculated {n}, changed by trainer":
      "Calculado {n}, alterado pelo formador",
    "{n} written answer not scored yet":
      "{n} resposta escrita ainda por pontuar",
    "{n} written answers not scored yet":
      "{n} respostas escritas ainda por pontuar",
    "A safety-critical rule was broken during this run. The score is capped at 45 regardless of the other KPIs.":
      "Foi violada uma regra crítica de segurança durante esta execução. A pontuação fica limitada a 45, independentemente dos outros KPI.",
    "“{option}” ({block}, {effect})": "“{option}” ({block}, {effect})",
    "a decision": "uma decisão",
    "{kpi} fell by {n}, mostly because you chose {a} and {b}.":
      "{kpi} desceu {n}, sobretudo por ter escolhido {a} e {b}.",
    "{kpi} fell by {n}, mostly because you chose {a}.":
      "{kpi} desceu {n}, sobretudo por ter escolhido {a}.",
    "of 100": "de 100",
    "Not yet competent": "Ainda não competente",
    Developing: "Em desenvolvimento",
    Competent: "Competente",
    Strong: "Forte",
    // Review panel
    "Approved by trainer": "Aprovado pelo formador",
    "Waiting for your review": "A aguardar a sua revisão",
    "Waiting for trainer review": "A aguardar revisão do formador",
    "Waiting for your trainer": "A aguardar o seu formador",
    "AI voiced the characters and may have helped draft this scenario. Decisions are scored by fixed rules; written answers are checked by AI. A trainer confirms every result before it counts.":
      "A IA deu voz às personagens e pode ter ajudado a redigir este cenário. As decisões são pontuadas por regras fixas; as respostas escritas são verificadas pela IA. Um formador confirma cada resultado antes de este contar.",
    "AI voiced the characters. Decisions are scored by fixed rules; written answers are checked by AI. A trainer confirms every result before it counts.":
      "A IA deu voz às personagens. As decisões são pontuadas por regras fixas; as respostas escritas são verificadas pela IA. Um formador confirma cada resultado antes de este contar.",
    "AI is checking the written answers…":
      "A IA está a verificar as respostas escritas…",
    "AI check of written answers is off. Try again":
      "A verificação das respostas escritas pela IA está desativada. Tente novamente",
    "AI check of written answers failed. Try again":
      "A verificação das respostas escritas pela IA falhou. Tente novamente",
    "Approved by {name} on {date}": "Aprovado por {name} em {date}",
    "Approved by {name}": "Aprovado por {name}",
    "Score changed {from} → {to}": "Pontuação alterada {from} → {to}",
    "Feedback from your trainer": "Feedback do seu formador",
    "AI is still checking the written answers.":
      "A IA ainda está a verificar as respostas escritas.",
    "Mark {n} written answer first, or accept the AI's marks.":
      "Avalie primeiro {n} resposta escrita ou aceite as avaliações da IA.",
    "Mark {n} written answers first, or accept the AI's marks.":
      "Avalie primeiro {n} respostas escritas ou aceite as avaliações da IA.",
    "Mark {n} written answer first.": "Avalie primeiro {n} resposta escrita.",
    "Mark {n} written answers first.":
      "Avalie primeiro {n} respostas escritas.",
    "Accept all AI marks ({n})": "Aceitar todas as avaliações da IA ({n})",
    "Approve and release to learner": "Aprovar e disponibilizar ao formando",
    "Reopen review": "Reabrir revisão",
    "Reopen this review?": "Reabrir esta revisão?",
    Cancel: "Cancelar",
    Reopen: "Reabrir",
    "The learner stops seeing this result as approved until you approve it again. The reason is kept in the access log.":
      "O formando deixa de ver este resultado como aprovado até que o aprove novamente. O motivo fica registado no registo de acessos.",
    "Reason (at least {n} characters)": "Motivo (pelo menos {n} caracteres)",
    "Play again": "Jogar novamente",
    'Delete the result "{title}" for {learner}? This cannot be undone.':
      "Eliminar o resultado “{title}” de {learner}? Esta ação não pode ser anulada.",
    "Delete result": "Eliminar resultado",
    Outcome: "Desfecho",
    Decisions: "Decisões",
    "Questions asked": "Perguntas feitas",
    Success: "Sucesso",
    Partial: "Parcial",
    Fail: "Falha",
    "History ({n})": "Histórico ({n})",
    // Decisions and answers
    "Your decisions": "As suas decisões",
    "Stronger option:": "Opção mais forte:",
    "No decisions were made.": "Não foram tomadas decisões.",
    "Open answers to mark": "Respostas abertas por avaliar",
    "Open answers": "Respostas abertas",
    "Your answers": "As suas respostas",
    "A strong answer:": "Uma resposta forte:",
    "Not scored yet · trainer to grade":
      "Ainda não pontuada · avaliação pelo formador",
    "Checked by AI: {rating}. Your trainer will confirm it.":
      "Verificada pela IA: {rating}. O seu formador irá confirmá-la.",
    AI: "IA",
    keywords: "palavras-chave",
    Reflection: "Reflexão",
    "Your reflection": "A sua reflexão",
    "Full transcript": "Transcrição completa",
    Scene: "Cena",
    Learner: "Formando",
    You: "Você",
    answer: "resposta",
    "Opened “{title}”": "Abriu “{title}”",
    "Trainer:": "Formador:",
    "Reopen the review to change comments":
      "Reabra a revisão para alterar comentários",
    "Add a comment for the learner…": "Adicione um comentário para o formando…",
    "Your mark:": "A sua avaliação:",
    "suggested by {source}: {rating}": "sugerido por {source}: {rating}",
    "AI mark accepted": "Avaliação da IA aceite",
    "You disagree with the AI ({rating}). Why?":
      "Discorda da IA ({rating}). Porquê?",
    "(at least {n} characters, kept in the access log)":
      "(pelo menos {n} caracteres, guardado no registo de acessos)",
    "Save mark": "Guardar avaliação",
    "Reason for differing from the AI: “{reason}”":
      "Motivo para divergir da IA: “{reason}”",
    "Reopen the review to change marks":
      "Reabra a revisão para alterar avaliações",
    "Comment on this answer…": "Comentar esta resposta…",
    "Comment on this answer": "Comentar esta resposta",
    Met: "Cumprido",
    "Partly met": "Parcialmente cumprido",
    "Not met": "Não cumprido",
    "AI assessor": "Avaliador de IA",
    "confidence {level}": "confiança {level}",
    low: "baixa",
    medium: "média",
    high: "alta",
    "A suggestion only. Your mark below replaces it.":
      "Apenas uma sugestão. A sua avaliação abaixo substitui-a.",
    // Assessment panel
    "Score saved": "Pontuação guardada",
    "Grade saved": "Classificação guardada",
    "Your assessment": "A sua avaliação",
    "Released to the learner. Reopen the review to make changes.":
      "Disponibilizado ao formando. Reabra a revisão para fazer alterações.",
    "Final score": "Pontuação final",
    calculated: "calculada",
    "Final score slider": "Controlo deslizante da pontuação final",
    "A safety-critical rule was broken; raising the score above 45 overrides the safety cap.":
      "Foi violada uma regra crítica de segurança; subir a pontuação acima de 45 anula o limite de segurança.",
    "Reason for changing the score (required)":
      "Motivo da alteração da pontuação (obrigatório)",
    "Reason for changing the score": "Motivo da alteração da pontuação",
    "A reason of at least {n} characters is needed; it goes into the access log.":
      "É necessário um motivo com pelo menos {n} caracteres; fica guardado no registo de acessos.",
    "Save score": "Guardar pontuação",
    Grade: "Classificação",
    "Feedback for the learner": "Feedback para o formando",
    "What went well, what to practise next…":
      "O que correu bem, o que praticar a seguir…",
    "Saves as you type. The learner sees it once you approve.":
      "É guardado à medida que escreve. O formando vê-o quando aprovar.",
    // Competencies
    Competencies: "Competências",
    "From the marks on the open answers linked to each competency.":
      "Com base nas avaliações das respostas abertas associadas a cada competência.",
    "based on {n} answer": "com base em {n} resposta",
    "based on {n} answers": "com base em {n} respostas",
    "Early indication": "Indicação preliminar",
    "trainer to confirm": "a confirmar pelo formador",
    "Only one answer shows this so far; your trainer confirms the level.":
      "Até agora, apenas uma resposta o demonstra; o seu formador confirma o nível.",
    // Knowledge check and next steps
    "Your knowledge check": "O seu teste de conhecimentos",
    Before: "Antes",
    After: "Depois",
    Change: "Variação",
    Improved: "Melhorou",
    Slipped: "Piorou",
    Correct: "Correto",
    "Still to learn": "Ainda por aprender",
    "Correct answer:": "Resposta correta:",
    "Next steps": "Próximos passos",
    "Where your written answers had the most room to grow.":
      "Onde as suas respostas escritas tinham mais margem para melhorar.",
    "Written answer": "Resposta escrita",
    "Not yet mentioned:": "Ainda não mencionado:",
    "Read:": "Ler:",
    // Results list
    "Approve {n} result? The AI's marks are accepted for answers you haven't marked, and learners see the results straight away.":
      "Aprovar {n} resultado? As avaliações da IA são aceites para as respostas que não avaliou e os formandos veem os resultados de imediato.",
    "Approve {n} results? The AI's marks are accepted for answers you haven't marked, and learners see the results straight away.":
      "Aprovar {n} resultados? As avaliações da IA são aceites para as respostas que não avaliou e os formandos veem os resultados de imediato.",
    "Delete your {n} result, including transcripts and trainer feedback? This cannot be undone. Download your data first if you want a copy.":
      "Eliminar o seu {n} resultado, incluindo transcrições e feedback do formador? Esta ação não pode ser anulada. Transfira primeiro os seus dados se quiser uma cópia.",
    "Delete all {n} of your results, including transcripts and trainer feedback? This cannot be undone. Download your data first if you want a copy.":
      "Eliminar todos os seus {n} resultados, incluindo transcrições e feedback do formador? Esta ação não pode ser anulada. Transfira primeiro os seus dados se quiser uma cópia.",
    "Your results": "Os seus resultados",
    Scoring: "Pontuação",
    "Learners are pseudonymised. Exports use research IDs. Export for analysis.":
      "Os formandos estão pseudonimizados. As exportações usam IDs de investigação. Exporte para análise.",
    "Your trainer confirms every score and can add feedback.":
      "O seu formador confirma cada pontuação e pode adicionar feedback.",
    "Scores wait for your review: check AI-marked answers, add feedback, then approve.":
      "As pontuações aguardam a sua revisão: verifique as respostas avaliadas pela IA, adicione feedback e depois aprove.",
    "Download my data": "Transferir os meus dados",
    "Delete my data": "Eliminar os meus dados",
    "Runs whose written answers all have a mark: yours, or the AI's to accept.":
      "Execuções em que todas as respostas escritas têm avaliação: a sua ou a da IA, por aceitar.",
    "Approve with AI marks ({n})": "Aprovar com avaliações da IA ({n})",
    "Delete {n} play-test run? Learner results are kept.":
      "Eliminar {n} execução de teste? Os resultados dos formandos são mantidos.",
    "Delete all {n} play-test runs? Learner results are kept.":
      "Eliminar todas as {n} execuções de teste? Os resultados dos formandos são mantidos.",
    "Clear test runs": "Limpar execuções de teste",
    "Download Excel": "Transferir Excel",
    "Completed runs": "Execuções concluídas",
    "Average score": "Pontuação média",
    "Safety gate triggered": "Limite de segurança acionado",
    "Needs my review {n}": "Aguarda a minha revisão {n}",
    "Awaiting review": "A aguardar revisão",
    "Test runs {n}": "Execuções de teste {n}",
    All: "Todos",
    Approved: "Aprovado",
    "No results yet": "Ainda sem resultados",
    "Completed simulations appear here.":
      "As simulações concluídas aparecem aqui.",
    Simulation: "Simulação",
    Participant: "Participante",
    Date: "Data",
    Score: "Pontuação",
    Review: "Revisão",
    Actions: "Ações",
    "Deleted simulation": "Simulação eliminada",
    adjusted: "ajustada",
    "Awaiting trainer": "A aguardar formador",
    "To review": "Por rever",
    test: "teste",
    Assess: "Avaliar",
    Open: "Abrir",
    "Accepts the AI's marks for answers you haven't marked":
      "Aceita as avaliações da IA para as respostas que não avaliou",
    Approve: "Aprovar",
    "Mark {n} answer first": "Avalie primeiro {n} resposta",
    "Mark {n} answers first": "Avalie primeiro {n} respostas",
    "AI checking…": "IA a verificar…",
    simulation: "simulação",
    // Decision shares and exports
    Decision: "Decisão",
    Runs: "Execuções",
    "Options chosen": "Opções escolhidas",
    "Unsafe choice": "Escolha insegura",
    "safety-critical": "crítico para a segurança",
    "{n} run": "{n} execução",
    "{n} runs": "{n} execuções",
    "Decisions appear once learners play.":
      "As decisões aparecem quando os formandos jogarem.",
    "No safety-critical choices in this class so far.":
      "Até agora, não houve escolhas críticas para a segurança nesta turma.",
    "More formats": "Mais formatos",
    "Event log (CSV)": "Registo de eventos (CSV)",
    "Every message and decision with timing":
      "Todas as mensagens e decisões com os respetivos tempos",
    "Answers and marks (CSV)": "Respostas e avaliações (CSV)",
    "Written answers with AI and trainer marks and reasons":
      "Respostas escritas com avaliações e justificações da IA e do formador",
    "Decision shares (CSV)": "Distribuição das decisões (CSV)",
    "Per decision: % of runs choosing each option":
      "Por decisão: % de execuções que escolheram cada opção",
    "JSON with codebook": "JSON com livro de códigos",
    "All runs, events and questionnaires, with variable definitions":
      "Todas as execuções, eventos e questionários, com definições das variáveis",
    "xAPI statements": "Declarações xAPI",
    "For a learning record store (xAPI 1.0.3)":
      "Para um repositório de registos de aprendizagem (xAPI 1.0.3)",
  },
};
