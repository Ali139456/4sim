// Translations for the staff screens: classes, research tab and privacy (T14). Keys are the English text used with t().
import type { PhraseGroup } from "./types";

export const staffClasses: PhraseGroup = {
  fi: {
    // Classes
    "New class {n}": "Uusi ryhmä {n}",
    Teaching: "Opetus",
    "Group learners, assign simulations with a due date, and follow who has finished.":
      "Kokoa oppijat ryhmiin, anna simulaatioita määräpäivällä ja seuraa, kuka on valmis.",
    "New class": "Uusi ryhmä",
    "No classes yet": "Ei vielä ryhmiä",
    "Create a class, add learners and assign simulations with a due date.":
      "Luo ryhmä, lisää oppijat ja anna simulaatioita määräpäivällä.",
    "Create a class": "Luo ryhmä",
    "{n} learner · {m} assigned": "{n} oppija · {m} annettu",
    "{n} learners · {m} assigned": "{n} oppijaa · {m} annettu",
    "Removed simulation": "Poistettu simulaatio",
    "Class name": "Ryhmän nimi",
    'Delete the class "{name}"?': 'Poistetaanko ryhmä "{name}"?',
    "Learners' results are kept.": "Oppijoiden tulokset säilytetään.",
    "Delete class": "Poista ryhmä",
    Description: "Kuvaus",
    "Optional. Learners see it with their assignments.":
      "Valinnainen. Oppijat näkevät sen tehtäviensä yhteydessä.",
    "Learners ({n})": "Oppijat ({n})",
    "The email must match the learner's sign-in so the class shows up for them.":
      "Sähköpostin on vastattava oppijan kirjautumista, jotta ryhmä näkyy hänelle.",
    "No email": "Ei sähköpostia",
    "Remove {name}": "Poista {name}",
    Name: "Nimi",
    "Learner name": "Oppijan nimi",
    Email: "Sähköposti",
    "Learner email": "Oppijan sähköposti",
    Add: "Lisää",
    "Assigned simulations ({n})": "Annetut simulaatiot ({n})",
    "retention test after {n} days": "muistitesti {n} päivän kuluttua",
    "Due date for {title}": "Määräpäivä: {title}",
    "Remove assignment": "Poista tehtävä",
    "Simulation to assign": "Annettava simulaatio",
    "Choose a simulation…": "Valitse simulaatio…",
    "Due date": "Määräpäivä",
    "Pass mark (optional)": "Läpäisyraja (valinnainen)",
    "Retention test after N days (0 = off)":
      "Muistitesti N päivän kuluttua (0 = pois)",
    "Retention test after this many days (0 = off)":
      "Muistitesti näin monen päivän kuluttua (0 = pois)",
    Assign: "Anna",
    "Only published simulations can be assigned. Pass mark is optional; without it, finishing counts.":
      "Vain julkaistuja simulaatioita voi antaa. Läpäisyraja on valinnainen; ilman sitä suorittaminen riittää.",
    "Runs started after the simulation was assigned. Click a score to open the result.":
      "Suoritukset, jotka on aloitettu simulaation antamisen jälkeen. Avaa tulos napsauttamalla pisteitä.",
    "Add learners and assign a simulation to see progress.":
      "Lisää oppijoita ja anna simulaatio nähdäksesi edistymisen.",
    late: "myöhässä",
    "How the class is doing": "Miten ryhmällä menee",
    "Average knowledge gain": "Keskimääräinen osaamisen kasvu",
    "no pre/post yet": "ei vielä alku- ja loppumittausta",
    "Average SUS": "SUS-keskiarvo",
    "usability, 0-100": "käytettävyys, 0-100",
    "Average NASA-TLX": "NASA-TLX-keskiarvo",
    "workload, 0-100": "kuormitus, 0-100",
    "Open reviews": "Avoimet arvioinnit",
    "waiting for a trainer": "odottaa kouluttajaa",
    "all reviewed": "kaikki arvioitu",
    "Common mistakes": "Yleiset virheet",
    "Decisions where class members chose the safety-critical option, worst first.":
      "Päätökset, joissa ryhmän jäsenet valitsivat turvallisuuskriittisen vaihtoehdon, pahimmat ensin.",
    "The AI's marks are accepted for answers you haven't marked, and learners see the results straight away.":
      "Tekoälyn arviot hyväksytään vastauksiin, joita et ole arvioinut, ja oppijat näkevät tulokset heti.",
    "From {n} finished run on the assigned simulations.":
      "{n} valmiin suorituksen perusteella annetuissa simulaatioissa.",
    "From {n} finished runs on the assigned simulations.":
      "{n} valmiin suorituksen perusteella annetuissa simulaatioissa.",
    "Approve {n} result?": "Hyväksytäänkö {n} tulos?",
    "Approve {n} results?": "Hyväksytäänkö {n} tulosta?",
    "Approve {n} result with AI marks accepted":
      "Hyväksy {n} tulos tekoälyn arvioilla",
    "Approve {n} results with AI marks accepted":
      "Hyväksy {n} tulosta tekoälyn arvioilla",
    // Research tab
    "Knowledge test": "Tietotesti",
    "Multiple-choice questions asked before and after the simulation. Mark the right answer with the round button.":
      "Monivalintakysymykset ennen simulaatiota ja sen jälkeen. Merkitse oikea vastaus pyöreällä painikkeella.",
    "No questions yet. Add 3 to 5 for a useful pre/post comparison.":
      "Ei vielä kysymyksiä. Lisää 3–5, jotta alku- ja loppumittausta voi vertailla.",
    Question: "Kysymys",
    "Question {n}": "Kysymys {n}",
    "Delete question": "Poista kysymys",
    "Option {n} is correct": "Vaihtoehto {n} on oikein",
    "Option {n}": "Vaihtoehto {n}",
    "Remove option": "Poista vaihtoehto",
    "Add option": "Lisää vaihtoehto",
    "Why this answer is right (one line, shown in the debrief)":
      "Miksi tämä vastaus on oikein (yksi rivi, näytetään purussa)",
    "Explanation for question {n}": "Selitys kysymykseen {n}",
    "The right answer is option {letter} in {pct}% of the questions. Learners can guess the pattern: mix up the positions. (Options are also shuffled for each learner.)":
      "Oikea vastaus on vaihtoehto {letter} {pct} %:ssa kysymyksistä. Oppijat voivat arvata kaavan: vaihtele paikkoja. (Vaihtoehdot sekoitetaan myös jokaiselle oppijalle.)",
    "Add question": "Lisää kysymys",
    Questionnaires: "Kyselyt",
    "Asked to learners only, never in play-tests. Learners can skip them.":
      "Kysytään vain oppijoilta, ei koskaan testipeleissä. Oppijat voivat ohittaa ne.",
    "Add test questions first.": "Lisää ensin testikysymyksiä.",
    "Answers so far": "Vastauksia tähän mennessä",
    "runs with questionnaire answers": "suoritusta, joissa on kyselyvastauksia",
    "Knowledge test before": "Tietotesti ennen",
    "Learners answer your test questions before the simulation starts.":
      "Oppijat vastaavat testikysymyksiisi ennen simulaation alkua.",
    "Knowledge test after": "Tietotesti jälkeen",
    "The same questions at the end, to measure learning (pre/post gain).":
      "Samat kysymykset lopussa oppimisen mittaamiseksi (alku- ja loppumittauksen ero).",
    "Six sliders on mental demand, time pressure, effort and frustration.":
      "Kuusi liukusäädintä henkisestä kuormituksesta, aikapaineesta, ponnistelusta ja turhautumisesta.",
    "Motivation and confidence": "Motivaatio ja itsevarmuus",
    "Four short statements, 1 to 7.": "Neljä lyhyttä väittämää, 1–7.",
    "Ten standard statements about 4SiM. Asked only once per learner.":
      "Kymmenen vakioväittämää 4SiM:stä. Kysytään vain kerran oppijaa kohden.",
    // Privacy
    "Withdraw research use?": "Perutaanko tutkimuskäyttö?",
    "Your results will no longer appear in research data or exports. Your training is not affected.":
      "Tuloksesi eivät enää näy tutkimusaineistossa tai vienneissä. Tämä ei vaikuta koulutukseesi.",
    Withdraw: "Peru",
    "Transcripts and trainer feedback are deleted too. This cannot be undone. Download your data first if you want a copy.":
      "Myös keskustelut ja kouluttajan palaute poistetaan. Tätä ei voi perua. Lataa tietosi ensin, jos haluat kopion.",
    "Delete your {n} result?": "Poistetaanko {n} tuloksesi?",
    "Delete all {n} of your results?": "Poistetaanko kaikki {n} tulostasi?",
    Privacy: "Tietosuoja",
    "Your consent, a copy of everything we keep about you, and who has looked at your results.":
      "Suostumuksesi, kopio kaikesta, mitä sinusta säilytämme, ja kuka on katsonut tuloksiasi.",
    "Your consent": "Suostumuksesi",
    "You agreed to the notice": "Hyväksyit ilmoituksen",
    "Not answered yet": "Ei vielä vastattu",
    "Version {version} · first agreed {at} · last change {updated}":
      "Versio {version} · hyväksytty ensin {at} · viimeksi muutettu {updated}",
    "Research use of my results": "Tulosteni tutkimuskäyttö",
    "Under a code, never with your name. You can change this at any time.":
      "Koodin alla, ei koskaan nimelläsi. Voit muuttaa tätä milloin tahansa.",
    "Hide the notice": "Piilota ilmoitus",
    "Read the notice again": "Lue ilmoitus uudelleen",
    "Copy and delete": "Kopioi ja poista",
    "Delete my results": "Poista tulokseni",
    "To close your account completely, ask your course admin. Data is kept until the end of the project unless you delete it sooner.":
      "Jos haluat sulkea tilisi kokonaan, pyydä sitä kurssisi ylläpitäjältä. Tietoja säilytetään hankkeen loppuun asti, ellet poista niitä aiemmin.",
    "Who looked at your results": "Kuka on katsonut tuloksiasi",
    "Every time a trainer, admin or researcher opens, marks, approves, exports or deletes your results.":
      "Aina kun kouluttaja, ylläpitäjä tai tutkija avaa, arvioi, hyväksyy, vie tai poistaa tuloksiasi.",
    "Nobody else has opened your results yet.":
      "Kukaan muu ei ole vielä avannut tuloksiasi.",
    "Learners with results": "Oppijat, joilla on tuloksia",
    "Agreed to the notice": "Hyväksyneet ilmoituksen",
    "Allow research use": "Sallivat tutkimuskäytön",
    "Learners without consent": "Oppijat ilman suostumusta",
    "Access log": "Käyttöloki",
    "All views, marks, approvals, exports, deletions and consent changes. Entries cannot be edited.":
      "Kaikki katselut, arvioinnit, hyväksynnät, viennit, poistot ja suostumusmuutokset. Merkintöjä ei voi muokata.",
    "Search the log…": "Hae lokista…",
    "Search the access log": "Hae käyttölokista",
    "No entries yet.": "Ei vielä merkintöjä.",
    When: "Milloin",
    Who: "Kuka",
    What: "Mitä",
    About: "Kenestä",
    Details: "Tiedot",
    "You have {n} result saved. The download includes your results with transcripts and feedback, your consent and the access log.":
      "Sinulla on {n} tallennettu tulos. Lataus sisältää tuloksesi keskusteluineen ja palautteineen, suostumuksesi ja käyttölokin.",
    "You have {n} results saved. The download includes your results with transcripts and feedback, your consent and the access log.":
      "Sinulla on {n} tallennettua tulosta. Lataus sisältää tuloksesi keskusteluineen ja palautteineen, suostumuksesi ja käyttölokin.",
    // Access log actions
    "Viewed a result": "Katsoi tulosta",
    "Marked a result": "Arvioi tuloksen",
    "Approved a result": "Hyväksyi tuloksen",
    "Exported results": "Vei tuloksia",
    "Deleted results": "Poisti tuloksia",
    "Consent changed": "Suostumus muuttui",
    "Changed an AI mark or score (with reason)":
      "Muutti tekoälyn arviota tai pisteitä (perustellen)",
    "Reopened a review (with reason)":
      "Avasi arvioinnin uudelleen (perustellen)",
    "Changed a user account": "Muutti käyttäjätiliä",
    "Imported a simulation": "Toi simulaation",
    "Deleted by the retention rules": "Poistettu säilytyssääntöjen mukaan",
  },
  el: {
    // Classes
    "New class {n}": "Νέο τμήμα {n}",
    Teaching: "Διδασκαλία",
    "Group learners, assign simulations with a due date, and follow who has finished.":
      "Ομαδοποιήστε εκπαιδευόμενους, αναθέστε προσομοιώσεις με προθεσμία και παρακολουθήστε ποιος έχει ολοκληρώσει.",
    "New class": "Νέο τμήμα",
    "No classes yet": "Δεν υπάρχουν ακόμη τμήματα",
    "Create a class, add learners and assign simulations with a due date.":
      "Δημιουργήστε ένα τμήμα, προσθέστε εκπαιδευόμενους και αναθέστε προσομοιώσεις με προθεσμία.",
    "Create a class": "Δημιουργία τμήματος",
    "{n} learner · {m} assigned": "{n} εκπαιδευόμενος · {m} αναθέσεις",
    "{n} learners · {m} assigned": "{n} εκπαιδευόμενοι · {m} αναθέσεις",
    "Removed simulation": "Διαγραμμένη προσομοίωση",
    "Class name": "Όνομα τμήματος",
    'Delete the class "{name}"?': 'Διαγραφή του τμήματος "{name}";',
    "Learners' results are kept.":
      "Τα αποτελέσματα των εκπαιδευόμενων διατηρούνται.",
    "Delete class": "Διαγραφή τμήματος",
    Description: "Περιγραφή",
    "Optional. Learners see it with their assignments.":
      "Προαιρετικό. Οι εκπαιδευόμενοι το βλέπουν μαζί με τις αναθέσεις τους.",
    "Learners ({n})": "Εκπαιδευόμενοι ({n})",
    "The email must match the learner's sign-in so the class shows up for them.":
      "Το email πρέπει να ταιριάζει με τη σύνδεση του εκπαιδευόμενου, ώστε να του εμφανίζεται το τμήμα.",
    "No email": "Χωρίς email",
    "Remove {name}": "Αφαίρεση {name}",
    Name: "Όνομα",
    "Learner name": "Όνομα εκπαιδευόμενου",
    Email: "Email",
    "Learner email": "Email εκπαιδευόμενου",
    Add: "Προσθήκη",
    "Assigned simulations ({n})": "Ανατεθειμένες προσομοιώσεις ({n})",
    "retention test after {n} days": "τεστ διατήρησης μετά από {n} ημέρες",
    "Due date for {title}": "Προθεσμία για {title}",
    "Remove assignment": "Αφαίρεση ανάθεσης",
    "Simulation to assign": "Προσομοίωση για ανάθεση",
    "Choose a simulation…": "Επιλέξτε προσομοίωση…",
    "Due date": "Προθεσμία",
    "Pass mark (optional)": "Βάση (προαιρετικά)",
    "Retention test after N days (0 = off)":
      "Τεστ διατήρησης μετά από N ημέρες (0 = ανενεργό)",
    "Retention test after this many days (0 = off)":
      "Τεστ διατήρησης μετά από τόσες ημέρες (0 = ανενεργό)",
    Assign: "Ανάθεση",
    "Only published simulations can be assigned. Pass mark is optional; without it, finishing counts.":
      "Μόνο δημοσιευμένες προσομοιώσεις μπορούν να ανατεθούν. Η βάση είναι προαιρετική· χωρίς αυτήν, μετράει η ολοκλήρωση.",
    "Runs started after the simulation was assigned. Click a score to open the result.":
      "Εκτελέσεις που ξεκίνησαν μετά την ανάθεση της προσομοίωσης. Κάντε κλικ σε μια βαθμολογία για να ανοίξετε το αποτέλεσμα.",
    "Add learners and assign a simulation to see progress.":
      "Προσθέστε εκπαιδευόμενους και αναθέστε μια προσομοίωση για να δείτε την πρόοδο.",
    late: "εκπρόθεσμα",
    "How the class is doing": "Πώς τα πάει το τμήμα",
    "Average knowledge gain": "Μέση αύξηση γνώσεων",
    "no pre/post yet": "χωρίς πριν/μετά ακόμη",
    "Average SUS": "Μέσος όρος SUS",
    "usability, 0-100": "ευχρηστία, 0-100",
    "Average NASA-TLX": "Μέσος όρος NASA-TLX",
    "workload, 0-100": "φόρτος εργασίας, 0-100",
    "Open reviews": "Ανοιχτοί έλεγχοι",
    "waiting for a trainer": "αναμένουν εκπαιδευτή",
    "all reviewed": "όλα ελέγχθηκαν",
    "Common mistakes": "Συχνά λάθη",
    "Decisions where class members chose the safety-critical option, worst first.":
      "Αποφάσεις όπου μέλη του τμήματος επέλεξαν την κρίσιμη για την ασφάλεια επιλογή, πρώτα οι χειρότερες.",
    "The AI's marks are accepted for answers you haven't marked, and learners see the results straight away.":
      "Οι αξιολογήσεις της ΤΝ γίνονται αποδεκτές για όσες απαντήσεις δεν έχετε αξιολογήσει, και οι εκπαιδευόμενοι βλέπουν αμέσως τα αποτελέσματα.",
    "From {n} finished run on the assigned simulations.":
      "Από {n} ολοκληρωμένη εκτέλεση στις ανατεθειμένες προσομοιώσεις.",
    "From {n} finished runs on the assigned simulations.":
      "Από {n} ολοκληρωμένες εκτελέσεις στις ανατεθειμένες προσομοιώσεις.",
    "Approve {n} result?": "Έγκριση {n} αποτελέσματος;",
    "Approve {n} results?": "Έγκριση {n} αποτελεσμάτων;",
    "Approve {n} result with AI marks accepted":
      "Έγκριση {n} αποτελέσματος με αποδοχή των βαθμών της ΤΝ",
    "Approve {n} results with AI marks accepted":
      "Έγκριση {n} αποτελεσμάτων με αποδοχή των βαθμών της ΤΝ",
    // Research tab
    "Knowledge test": "Τεστ γνώσεων",
    "Multiple-choice questions asked before and after the simulation. Mark the right answer with the round button.":
      "Ερωτήσεις πολλαπλής επιλογής πριν και μετά την προσομοίωση. Σημειώστε τη σωστή απάντηση με το στρογγυλό κουμπί.",
    "No questions yet. Add 3 to 5 for a useful pre/post comparison.":
      "Δεν υπάρχουν ακόμη ερωτήσεις. Προσθέστε 3 έως 5 για μια χρήσιμη σύγκριση πριν/μετά.",
    Question: "Ερώτηση",
    "Question {n}": "Ερώτηση {n}",
    "Delete question": "Διαγραφή ερώτησης",
    "Option {n} is correct": "Η επιλογή {n} είναι σωστή",
    "Option {n}": "Επιλογή {n}",
    "Remove option": "Αφαίρεση επιλογής",
    "Add option": "Προσθήκη επιλογής",
    "Why this answer is right (one line, shown in the debrief)":
      "Γιατί αυτή η απάντηση είναι σωστή (μία γραμμή, εμφανίζεται στην ανασκόπηση)",
    "Explanation for question {n}": "Εξήγηση για την ερώτηση {n}",
    "The right answer is option {letter} in {pct}% of the questions. Learners can guess the pattern: mix up the positions. (Options are also shuffled for each learner.)":
      "Η σωστή απάντηση είναι η επιλογή {letter} στο {pct}% των ερωτήσεων. Οι εκπαιδευόμενοι μπορούν να μαντέψουν το μοτίβο: αλλάξτε τις θέσεις. (Οι επιλογές ανακατεύονται επίσης για κάθε εκπαιδευόμενο.)",
    "Add question": "Προσθήκη ερώτησης",
    Questionnaires: "Ερωτηματολόγια",
    "Asked to learners only, never in play-tests. Learners can skip them.":
      "Τίθενται μόνο στους εκπαιδευόμενους, ποτέ σε δοκιμαστικές εκτελέσεις. Οι εκπαιδευόμενοι μπορούν να τα παραλείψουν.",
    "Add test questions first.": "Προσθέστε πρώτα ερωτήσεις τεστ.",
    "Answers so far": "Απαντήσεις μέχρι στιγμής",
    "runs with questionnaire answers":
      "εκτελέσεις με απαντήσεις σε ερωτηματολόγια",
    "Knowledge test before": "Τεστ γνώσεων πριν",
    "Learners answer your test questions before the simulation starts.":
      "Οι εκπαιδευόμενοι απαντούν στις ερωτήσεις του τεστ σας πριν ξεκινήσει η προσομοίωση.",
    "Knowledge test after": "Τεστ γνώσεων μετά",
    "The same questions at the end, to measure learning (pre/post gain).":
      "Οι ίδιες ερωτήσεις στο τέλος, για τη μέτρηση της μάθησης (κέρδος πριν/μετά).",
    "Six sliders on mental demand, time pressure, effort and frustration.":
      "Έξι ρυθμιστικά για νοητική απαίτηση, χρονική πίεση, προσπάθεια και απογοήτευση.",
    "Motivation and confidence": "Κίνητρο και αυτοπεποίθηση",
    "Four short statements, 1 to 7.": "Τέσσερις σύντομες δηλώσεις, 1 έως 7.",
    "Ten standard statements about 4SiM. Asked only once per learner.":
      "Δέκα τυποποιημένες δηλώσεις για το 4SiM. Τίθενται μόνο μία φορά ανά εκπαιδευόμενο.",
    // Privacy
    "Withdraw research use?": "Ανάκληση της χρήσης για έρευνα;",
    "Your results will no longer appear in research data or exports. Your training is not affected.":
      "Τα αποτελέσματά σας δεν θα εμφανίζονται πλέον σε ερευνητικά δεδομένα ή εξαγωγές. Η εκπαίδευσή σας δεν επηρεάζεται.",
    Withdraw: "Ανάκληση",
    "Transcripts and trainer feedback are deleted too. This cannot be undone. Download your data first if you want a copy.":
      "Διαγράφονται επίσης οι συνομιλίες και τα σχόλια του εκπαιδευτή. Αυτό δεν αναιρείται. Κατεβάστε πρώτα τα δεδομένα σας αν θέλετε αντίγραφο.",
    "Delete your {n} result?": "Διαγραφή του {n} αποτελέσματός σας;",
    "Delete all {n} of your results?":
      "Διαγραφή και των {n} αποτελεσμάτων σας;",
    Privacy: "Απόρρητο",
    "Your consent, a copy of everything we keep about you, and who has looked at your results.":
      "Η συγκατάθεσή σας, ένα αντίγραφο όλων όσων διατηρούμε για εσάς και ποιος έχει δει τα αποτελέσματά σας.",
    "Your consent": "Η συγκατάθεσή σας",
    "You agreed to the notice": "Αποδεχτήκατε την ενημέρωση",
    "Not answered yet": "Δεν έχει απαντηθεί ακόμη",
    "Version {version} · first agreed {at} · last change {updated}":
      "Έκδοση {version} · πρώτη αποδοχή {at} · τελευταία αλλαγή {updated}",
    "Research use of my results": "Χρήση των αποτελεσμάτων μου για έρευνα",
    "Under a code, never with your name. You can change this at any time.":
      "Με κωδικό, ποτέ με το όνομά σας. Μπορείτε να το αλλάξετε ανά πάσα στιγμή.",
    "Hide the notice": "Απόκρυψη της ενημέρωσης",
    "Read the notice again": "Διαβάστε ξανά την ενημέρωση",
    "Copy and delete": "Αντίγραφο και διαγραφή",
    "Delete my results": "Διαγραφή των αποτελεσμάτων μου",
    "To close your account completely, ask your course admin. Data is kept until the end of the project unless you delete it sooner.":
      "Για να κλείσετε πλήρως τον λογαριασμό σας, απευθυνθείτε στον διαχειριστή του μαθήματός σας. Τα δεδομένα διατηρούνται μέχρι το τέλος του έργου, εκτός αν τα διαγράψετε νωρίτερα.",
    "Who looked at your results": "Ποιος είδε τα αποτελέσματά σας",
    "Every time a trainer, admin or researcher opens, marks, approves, exports or deletes your results.":
      "Κάθε φορά που ένας εκπαιδευτής, διαχειριστής ή ερευνητής ανοίγει, βαθμολογεί, εγκρίνει, εξάγει ή διαγράφει τα αποτελέσματά σας.",
    "Nobody else has opened your results yet.":
      "Κανείς άλλος δεν έχει ανοίξει ακόμη τα αποτελέσματά σας.",
    "Learners with results": "Εκπαιδευόμενοι με αποτελέσματα",
    "Agreed to the notice": "Αποδέχτηκαν την ενημέρωση",
    "Allow research use": "Επιτρέπουν τη χρήση για έρευνα",
    "Learners without consent": "Εκπαιδευόμενοι χωρίς συγκατάθεση",
    "Access log": "Αρχείο πρόσβασης",
    "All views, marks, approvals, exports, deletions and consent changes. Entries cannot be edited.":
      "Όλες οι προβολές, βαθμολογήσεις, εγκρίσεις, εξαγωγές, διαγραφές και αλλαγές συγκατάθεσης. Οι εγγραφές δεν μπορούν να τροποποιηθούν.",
    "Search the log…": "Αναζήτηση στο αρχείο…",
    "Search the access log": "Αναζήτηση στο αρχείο πρόσβασης",
    "No entries yet.": "Δεν υπάρχουν ακόμη εγγραφές.",
    When: "Πότε",
    Who: "Ποιος",
    What: "Τι",
    About: "Σχετικά με",
    Details: "Λεπτομέρειες",
    "You have {n} result saved. The download includes your results with transcripts and feedback, your consent and the access log.":
      "Έχετε {n} αποθηκευμένο αποτέλεσμα. Η λήψη περιλαμβάνει τα αποτελέσματά σας με απομαγνητοφωνήσεις και σχόλια, τη συγκατάθεσή σας και το αρχείο πρόσβασης.",
    "You have {n} results saved. The download includes your results with transcripts and feedback, your consent and the access log.":
      "Έχετε {n} αποθηκευμένα αποτελέσματα. Η λήψη περιλαμβάνει τα αποτελέσματά σας με απομαγνητοφωνήσεις και σχόλια, τη συγκατάθεσή σας και το αρχείο πρόσβασης.",
    // Access log actions
    "Viewed a result": "Προβολή αποτελέσματος",
    "Marked a result": "Βαθμολόγηση αποτελέσματος",
    "Approved a result": "Έγκριση αποτελέσματος",
    "Exported results": "Εξαγωγή αποτελεσμάτων",
    "Deleted results": "Διαγραφή αποτελεσμάτων",
    "Consent changed": "Αλλαγή συγκατάθεσης",
    "Changed an AI mark or score (with reason)":
      "Αλλαγή βαθμού ΤΝ ή βαθμολογίας (με αιτιολόγηση)",
    "Reopened a review (with reason)": "Επανάνοιγμα ελέγχου (με αιτιολόγηση)",
    "Changed a user account": "Αλλαγή λογαριασμού χρήστη",
    "Imported a simulation": "Εισαγωγή προσομοίωσης",
    "Deleted by the retention rules": "Διαγραφή βάσει των κανόνων διατήρησης",
  },
  it: {
    // Classes
    "New class {n}": "Nuova classe {n}",
    Teaching: "Insegnamento",
    "Group learners, assign simulations with a due date, and follow who has finished.":
      "Raggruppa i partecipanti, assegna simulazioni con una scadenza e segui chi ha finito.",
    "New class": "Nuova classe",
    "No classes yet": "Ancora nessuna classe",
    "Create a class, add learners and assign simulations with a due date.":
      "Crea una classe, aggiungi partecipanti e assegna simulazioni con una scadenza.",
    "Create a class": "Crea una classe",
    "{n} learner · {m} assigned": "{n} partecipante · {m} assegnate",
    "{n} learners · {m} assigned": "{n} partecipanti · {m} assegnate",
    "Removed simulation": "Simulazione rimossa",
    "Class name": "Nome della classe",
    'Delete the class "{name}"?': 'Eliminare la classe "{name}"?',
    "Learners' results are kept.":
      "I risultati dei partecipanti vengono conservati.",
    "Delete class": "Elimina classe",
    Description: "Descrizione",
    "Optional. Learners see it with their assignments.":
      "Facoltativa. I partecipanti la vedono insieme ai loro compiti.",
    "Learners ({n})": "Partecipanti ({n})",
    "The email must match the learner's sign-in so the class shows up for them.":
      "L'email deve corrispondere all'accesso del partecipante, così la classe gli compare.",
    "No email": "Nessuna email",
    "Remove {name}": "Rimuovi {name}",
    Name: "Nome",
    "Learner name": "Nome del partecipante",
    Email: "Email",
    "Learner email": "Email del partecipante",
    Add: "Aggiungi",
    "Assigned simulations ({n})": "Simulazioni assegnate ({n})",
    "retention test after {n} days": "test di ritenzione dopo {n} giorni",
    "Due date for {title}": "Scadenza per {title}",
    "Remove assignment": "Rimuovi assegnazione",
    "Simulation to assign": "Simulazione da assegnare",
    "Choose a simulation…": "Scegli una simulazione…",
    "Due date": "Scadenza",
    "Pass mark (optional)": "Soglia (facoltativa)",
    "Retention test after N days (0 = off)":
      "Test di ritenzione dopo N giorni (0 = disattivato)",
    "Retention test after this many days (0 = off)":
      "Test di ritenzione dopo questo numero di giorni (0 = disattivato)",
    Assign: "Assegna",
    "Only published simulations can be assigned. Pass mark is optional; without it, finishing counts.":
      "Si possono assegnare solo simulazioni pubblicate. La soglia è facoltativa; senza, conta il completamento.",
    "Runs started after the simulation was assigned. Click a score to open the result.":
      "Sessioni iniziate dopo l'assegnazione della simulazione. Fai clic su un punteggio per aprire il risultato.",
    "Add learners and assign a simulation to see progress.":
      "Aggiungi partecipanti e assegna una simulazione per vedere i progressi.",
    late: "in ritardo",
    "How the class is doing": "Come sta andando la classe",
    "Average knowledge gain": "Guadagno medio di conoscenze",
    "no pre/post yet": "ancora nessun pre/post",
    "Average SUS": "SUS medio",
    "usability, 0-100": "usabilità, 0-100",
    "Average NASA-TLX": "NASA-TLX medio",
    "workload, 0-100": "carico di lavoro, 0-100",
    "Open reviews": "Revisioni aperte",
    "waiting for a trainer": "in attesa di un formatore",
    "all reviewed": "tutto revisionato",
    "Common mistakes": "Errori comuni",
    "Decisions where class members chose the safety-critical option, worst first.":
      "Decisioni in cui i membri della classe hanno scelto l'opzione critica per la sicurezza, a partire dalle peggiori.",
    "The AI's marks are accepted for answers you haven't marked, and learners see the results straight away.":
      "Le valutazioni dell'IA vengono accettate per le risposte che non hai valutato e i partecipanti vedono subito i risultati.",
    "From {n} finished run on the assigned simulations.":
      "Da {n} sessione completata sulle simulazioni assegnate.",
    "From {n} finished runs on the assigned simulations.":
      "Da {n} sessioni completate sulle simulazioni assegnate.",
    "Approve {n} result?": "Approvare {n} risultato?",
    "Approve {n} results?": "Approvare {n} risultati?",
    "Approve {n} result with AI marks accepted":
      "Approva {n} risultato accettando i voti dell'IA",
    "Approve {n} results with AI marks accepted":
      "Approva {n} risultati accettando i voti dell'IA",
    // Research tab
    "Knowledge test": "Test di conoscenza",
    "Multiple-choice questions asked before and after the simulation. Mark the right answer with the round button.":
      "Domande a scelta multipla poste prima e dopo la simulazione. Segna la risposta giusta con il pulsante rotondo.",
    "No questions yet. Add 3 to 5 for a useful pre/post comparison.":
      "Ancora nessuna domanda. Aggiungine da 3 a 5 per un confronto pre/post utile.",
    Question: "Domanda",
    "Question {n}": "Domanda {n}",
    "Delete question": "Elimina domanda",
    "Option {n} is correct": "L'opzione {n} è corretta",
    "Option {n}": "Opzione {n}",
    "Remove option": "Rimuovi opzione",
    "Add option": "Aggiungi opzione",
    "Why this answer is right (one line, shown in the debrief)":
      "Perché questa risposta è giusta (una riga, mostrata nel debriefing)",
    "Explanation for question {n}": "Spiegazione per la domanda {n}",
    "The right answer is option {letter} in {pct}% of the questions. Learners can guess the pattern: mix up the positions. (Options are also shuffled for each learner.)":
      "La risposta giusta è l'opzione {letter} nel {pct}% delle domande. I partecipanti possono indovinare lo schema: varia le posizioni. (Le opzioni vengono anche mescolate per ogni partecipante.)",
    "Add question": "Aggiungi domanda",
    Questionnaires: "Questionari",
    "Asked to learners only, never in play-tests. Learners can skip them.":
      "Proposti solo ai partecipanti, mai nelle prove di gioco. I partecipanti possono saltarli.",
    "Add test questions first.": "Aggiungi prima le domande del test.",
    "Answers so far": "Risposte finora",
    "runs with questionnaire answers": "sessioni con risposte ai questionari",
    "Knowledge test before": "Test di conoscenza prima",
    "Learners answer your test questions before the simulation starts.":
      "I partecipanti rispondono alle tue domande del test prima che inizi la simulazione.",
    "Knowledge test after": "Test di conoscenza dopo",
    "The same questions at the end, to measure learning (pre/post gain).":
      "Le stesse domande alla fine, per misurare l'apprendimento (guadagno pre/post).",
    "Six sliders on mental demand, time pressure, effort and frustration.":
      "Sei cursori su carico mentale, pressione temporale, sforzo e frustrazione.",
    "Motivation and confidence": "Motivazione e sicurezza",
    "Four short statements, 1 to 7.": "Quattro brevi affermazioni, da 1 a 7.",
    "Ten standard statements about 4SiM. Asked only once per learner.":
      "Dieci affermazioni standard su 4SiM. Proposte una sola volta per partecipante.",
    // Privacy
    "Withdraw research use?": "Revocare l'uso per la ricerca?",
    "Your results will no longer appear in research data or exports. Your training is not affected.":
      "I tuoi risultati non compariranno più nei dati di ricerca o nelle esportazioni. La tua formazione non ne risente.",
    Withdraw: "Revoca",
    "Transcripts and trainer feedback are deleted too. This cannot be undone. Download your data first if you want a copy.":
      "Vengono eliminati anche le trascrizioni e il feedback del formatore. L'operazione non può essere annullata. Scarica prima i tuoi dati se vuoi una copia.",
    "Delete your {n} result?": "Eliminare il tuo {n} risultato?",
    "Delete all {n} of your results?": "Eliminare tutti i tuoi {n} risultati?",
    Privacy: "Privacy",
    "Your consent, a copy of everything we keep about you, and who has looked at your results.":
      "Il tuo consenso, una copia di tutto ciò che conserviamo su di te e chi ha consultato i tuoi risultati.",
    "Your consent": "Il tuo consenso",
    "You agreed to the notice": "Hai accettato l'informativa",
    "Not answered yet": "Nessuna risposta ancora",
    "Version {version} · first agreed {at} · last change {updated}":
      "Versione {version} · prima accettazione {at} · ultima modifica {updated}",
    "Research use of my results": "Uso dei miei risultati per la ricerca",
    "Under a code, never with your name. You can change this at any time.":
      "Con un codice, mai con il tuo nome. Puoi cambiarlo in qualsiasi momento.",
    "Hide the notice": "Nascondi l'informativa",
    "Read the notice again": "Rileggi l'informativa",
    "Copy and delete": "Copia ed eliminazione",
    "Delete my results": "Elimina i miei risultati",
    "To close your account completely, ask your course admin. Data is kept until the end of the project unless you delete it sooner.":
      "Per chiudere completamente il tuo account, chiedi all'amministratore del corso. I dati vengono conservati fino alla fine del progetto, a meno che tu non li elimini prima.",
    "Who looked at your results": "Chi ha consultato i tuoi risultati",
    "Every time a trainer, admin or researcher opens, marks, approves, exports or deletes your results.":
      "Ogni volta che un formatore, un amministratore o un ricercatore apre, valuta, approva, esporta o elimina i tuoi risultati.",
    "Nobody else has opened your results yet.":
      "Nessun altro ha ancora aperto i tuoi risultati.",
    "Learners with results": "Partecipanti con risultati",
    "Agreed to the notice": "Hanno accettato l'informativa",
    "Allow research use": "Consentono l'uso per la ricerca",
    "Learners without consent": "Partecipanti senza consenso",
    "Access log": "Registro degli accessi",
    "All views, marks, approvals, exports, deletions and consent changes. Entries cannot be edited.":
      "Tutte le visualizzazioni, valutazioni, approvazioni, esportazioni, eliminazioni e modifiche del consenso. Le voci non possono essere modificate.",
    "Search the log…": "Cerca nel registro…",
    "Search the access log": "Cerca nel registro degli accessi",
    "No entries yet.": "Ancora nessuna voce.",
    When: "Quando",
    Who: "Chi",
    What: "Cosa",
    About: "Riguarda",
    Details: "Dettagli",
    "You have {n} result saved. The download includes your results with transcripts and feedback, your consent and the access log.":
      "Hai {n} risultato salvato. Il download include i tuoi risultati con trascrizioni e feedback, il tuo consenso e il registro degli accessi.",
    "You have {n} results saved. The download includes your results with transcripts and feedback, your consent and the access log.":
      "Hai {n} risultati salvati. Il download include i tuoi risultati con trascrizioni e feedback, il tuo consenso e il registro degli accessi.",
    // Access log actions
    "Viewed a result": "Ha visualizzato un risultato",
    "Marked a result": "Ha valutato un risultato",
    "Approved a result": "Ha approvato un risultato",
    "Exported results": "Ha esportato risultati",
    "Deleted results": "Ha eliminato risultati",
    "Consent changed": "Consenso modificato",
    "Changed an AI mark or score (with reason)":
      "Ha modificato un voto dell'IA o un punteggio (con motivazione)",
    "Reopened a review (with reason)":
      "Ha riaperto una revisione (con motivazione)",
    "Changed a user account": "Ha modificato un account utente",
    "Imported a simulation": "Ha importato una simulazione",
    "Deleted by the retention rules":
      "Eliminato in base alle regole di conservazione",
  },
  sr: {
    // Classes
    "New class {n}": "Nova grupa {n}",
    Teaching: "Nastava",
    "Group learners, assign simulations with a due date, and follow who has finished.":
      "Rasporedite polaznike u grupe, dodelite simulacije sa rokom i pratite ko je završio.",
    "New class": "Nova grupa",
    "No classes yet": "Još nema grupa",
    "Create a class, add learners and assign simulations with a due date.":
      "Napravite grupu, dodajte polaznike i dodelite simulacije sa rokom.",
    "Create a class": "Napravite grupu",
    "{n} learner · {m} assigned": "Polaznika: {n} · dodeljeno: {m}",
    "{n} learners · {m} assigned": "Polaznika: {n} · dodeljeno: {m}",
    "Removed simulation": "Uklonjena simulacija",
    "Class name": "Naziv grupe",
    'Delete the class "{name}"?': 'Obrisati grupu "{name}"?',
    "Learners' results are kept.": "Rezultati polaznika se čuvaju.",
    "Delete class": "Obriši grupu",
    Description: "Opis",
    "Optional. Learners see it with their assignments.":
      "Opciono. Polaznici ga vide uz svoje zadatke.",
    "Learners ({n})": "Polaznici ({n})",
    "The email must match the learner's sign-in so the class shows up for them.":
      "Imejl mora da odgovara prijavi polaznika kako bi mu se grupa prikazala.",
    "No email": "Nema imejla",
    "Remove {name}": "Ukloni: {name}",
    Name: "Ime",
    "Learner name": "Ime polaznika",
    Email: "Imejl",
    "Learner email": "Imejl polaznika",
    Add: "Dodaj",
    "Assigned simulations ({n})": "Dodeljene simulacije ({n})",
    "retention test after {n} days": "test zadržavanja znanja posle {n} dana",
    "Due date for {title}": "Rok za {title}",
    "Remove assignment": "Ukloni zadatak",
    "Simulation to assign": "Simulacija za dodelu",
    "Choose a simulation…": "Izaberite simulaciju…",
    "Due date": "Rok",
    "Pass mark (optional)": "Prag prolaznosti (opciono)",
    "Retention test after N days (0 = off)":
      "Test zadržavanja znanja posle N dana (0 = isključeno)",
    "Retention test after this many days (0 = off)":
      "Test zadržavanja znanja posle ovoliko dana (0 = isključeno)",
    Assign: "Dodeli",
    "Only published simulations can be assigned. Pass mark is optional; without it, finishing counts.":
      "Mogu se dodeliti samo objavljene simulacije. Prag prolaznosti je opcion; bez njega se računa završetak.",
    "Runs started after the simulation was assigned. Click a score to open the result.":
      "Prolazi započeti nakon dodele simulacije. Kliknite na broj poena da biste otvorili rezultat.",
    "Add learners and assign a simulation to see progress.":
      "Dodajte polaznike i dodelite simulaciju da biste videli napredak.",
    late: "sa zakašnjenjem",
    "How the class is doing": "Kako grupa napreduje",
    "Average knowledge gain": "Prosečan napredak u znanju",
    "no pre/post yet": "još nema pre/posle",
    "Average SUS": "Prosečan SUS",
    "usability, 0-100": "upotrebljivost, 0-100",
    "Average NASA-TLX": "Prosečan NASA-TLX",
    "workload, 0-100": "opterećenje, 0-100",
    "Open reviews": "Otvorene provere",
    "waiting for a trainer": "čeka instruktora",
    "all reviewed": "sve provereno",
    "Common mistakes": "Česte greške",
    "Decisions where class members chose the safety-critical option, worst first.":
      "Odluke u kojima su članovi grupe izabrali opciju kritičnu za bezbednost, od najgorih.",
    "The AI's marks are accepted for answers you haven't marked, and learners see the results straight away.":
      "AI ocene se prihvataju za odgovore koje niste ocenili, a polaznici odmah vide rezultate.",
    "From {n} finished run on the assigned simulations.":
      "Na osnovu završenih prolaza na dodeljenim simulacijama: {n}.",
    "From {n} finished runs on the assigned simulations.":
      "Na osnovu završenih prolaza na dodeljenim simulacijama: {n}.",
    "Approve {n} result?": "Odobriti rezultate ({n})?",
    "Approve {n} results?": "Odobriti rezultate ({n})?",
    "Approve {n} result with AI marks accepted":
      "Odobri rezultate ({n}) uz prihvaćene AI ocene",
    "Approve {n} results with AI marks accepted":
      "Odobri rezultate ({n}) uz prihvaćene AI ocene",
    // Research tab
    "Knowledge test": "Test znanja",
    "Multiple-choice questions asked before and after the simulation. Mark the right answer with the round button.":
      "Pitanja sa višestrukim izborom pre i posle simulacije. Označite tačan odgovor okruglim dugmetom.",
    "No questions yet. Add 3 to 5 for a useful pre/post comparison.":
      "Još nema pitanja. Dodajte 3 do 5 za korisno poređenje pre/posle.",
    Question: "Pitanje",
    "Question {n}": "Pitanje {n}",
    "Delete question": "Obriši pitanje",
    "Option {n} is correct": "Opcija {n} je tačna",
    "Option {n}": "Opcija {n}",
    "Remove option": "Ukloni opciju",
    "Add option": "Dodaj opciju",
    "Why this answer is right (one line, shown in the debrief)":
      "Zašto je ovaj odgovor tačan (jedan red, prikazuje se u analizi)",
    "Explanation for question {n}": "Objašnjenje za pitanje {n}",
    "The right answer is option {letter} in {pct}% of the questions. Learners can guess the pattern: mix up the positions. (Options are also shuffled for each learner.)":
      "Tačan odgovor je opcija {letter} u {pct}% pitanja. Polaznici mogu da pogode obrazac: izmešajte pozicije. (Opcije se takođe mešaju za svakog polaznika.)",
    "Add question": "Dodaj pitanje",
    Questionnaires: "Upitnici",
    "Asked to learners only, never in play-tests. Learners can skip them.":
      "Postavljaju se samo polaznicima, nikad u probnim prolazima. Polaznici mogu da ih preskoče.",
    "Add test questions first.": "Prvo dodajte pitanja za test.",
    "Answers so far": "Dosadašnji odgovori",
    "runs with questionnaire answers": "prolaza sa odgovorima na upitnike",
    "Knowledge test before": "Test znanja pre",
    "Learners answer your test questions before the simulation starts.":
      "Polaznici odgovaraju na vaša pitanja za test pre početka simulacije.",
    "Knowledge test after": "Test znanja posle",
    "The same questions at the end, to measure learning (pre/post gain).":
      "Ista pitanja na kraju, radi merenja učenja (napredak pre/posle).",
    "Six sliders on mental demand, time pressure, effort and frustration.":
      "Šest klizača o mentalnom opterećenju, vremenskom pritisku, naporu i frustraciji.",
    "Motivation and confidence": "Motivacija i samopouzdanje",
    "Four short statements, 1 to 7.": "Četiri kratke tvrdnje, od 1 do 7.",
    "Ten standard statements about 4SiM. Asked only once per learner.":
      "Deset standardnih tvrdnji o 4SiM-u. Postavljaju se samo jednom po polazniku.",
    // Privacy
    "Withdraw research use?": "Povući saglasnost za korišćenje u istraživanju?",
    "Your results will no longer appear in research data or exports. Your training is not affected.":
      "vaši rezultati se više neće pojavljivati u istraživačkim podacima ni izvozima. To ne utiče na vašu obuku.",
    Withdraw: "Povuci",
    "Transcripts and trainer feedback are deleted too. This cannot be undone. Download your data first if you want a copy.":
      "Brišu se i transkripti i povratne informacije instruktora. Ovo se ne može poništiti. Ako želite kopiju, prvo preuzmite svoje podatke.",
    "Delete your {n} result?": "Obrisati vaš rezultat ({n})?",
    "Delete all {n} of your results?": "Obrisati sve vaše rezultate ({n})?",
    Privacy: "Privatnost",
    "Your consent, a copy of everything we keep about you, and who has looked at your results.":
      "vaša saglasnost, kopija svega što čuvamo o vama i ko je pregledao vaše rezultate.",
    "Your consent": "vaša saglasnost",
    "You agreed to the notice": "Prihvatili ste obaveštenje",
    "Not answered yet": "Još bez odgovora",
    "Version {version} · first agreed {at} · last change {updated}":
      "Verzija {version} · prvi put prihvaćeno {at} · poslednja izmena {updated}",
    "Research use of my results": "Korišćenje mojih rezultata u istraživanju",
    "Under a code, never with your name. You can change this at any time.":
      "Pod šifrom, nikad sa vašim imenom. Ovo možete promeniti u bilo kom trenutku.",
    "Hide the notice": "Sakrij obaveštenje",
    "Read the notice again": "Ponovo pročitajte obaveštenje",
    "Copy and delete": "Kopija i brisanje",
    "Delete my results": "Obriši moje rezultate",
    "To close your account completely, ask your course admin. Data is kept until the end of the project unless you delete it sooner.":
      "Da biste potpuno zatvorili nalog, obratite se administratoru kursa. Podaci se čuvaju do kraja projekta, osim ako ih ranije ne obrišete.",
    "Who looked at your results": "Ko je pregledao vaše rezultate",
    "Every time a trainer, admin or researcher opens, marks, approves, exports or deletes your results.":
      "Svaki put kada instruktor, administrator ili istraživač otvori, oceni, odobri, izveze ili obriše vaše rezultate.",
    "Nobody else has opened your results yet.":
      "Niko drugi još nije otvorio vaše rezultate.",
    "Learners with results": "Polaznici sa rezultatima",
    "Agreed to the notice": "Prihvatili obaveštenje",
    "Allow research use": "Dozvoljavaju korišćenje u istraživanju",
    "Learners without consent": "Polaznici bez saglasnosti",
    "Access log": "Evidencija pristupa",
    "All views, marks, approvals, exports, deletions and consent changes. Entries cannot be edited.":
      "Svi pregledi, ocene, odobrenja, izvozi, brisanja i izmene saglasnosti. Unosi se ne mogu menjati.",
    "Search the log…": "Pretražite evidenciju…",
    "Search the access log": "Pretražite evidenciju pristupa",
    "No entries yet.": "Još nema unosa.",
    When: "Kada",
    Who: "Ko",
    What: "Šta",
    About: "Odnosi se na",
    Details: "Detalji",
    "You have {n} result saved. The download includes your results with transcripts and feedback, your consent and the access log.":
      "Broj sačuvanih rezultata: {n}. Preuzimanje sadrži vaše rezultate sa transkriptima i povratnim informacijama, vašu saglasnost i evidenciju pristupa.",
    "You have {n} results saved. The download includes your results with transcripts and feedback, your consent and the access log.":
      "Broj sačuvanih rezultata: {n}. Preuzimanje sadrži vaše rezultate sa transkriptima i povratnim informacijama, vašu saglasnost i evidenciju pristupa.",
    // Access log actions
    "Viewed a result": "Pregled rezultata",
    "Marked a result": "Ocenjivanje rezultata",
    "Approved a result": "Odobrenje rezultata",
    "Exported results": "Izvoz rezultata",
    "Deleted results": "Brisanje rezultata",
    "Consent changed": "Izmena saglasnosti",
    "Changed an AI mark or score (with reason)":
      "Izmena AI ocene ili broja poena (uz obrazloženje)",
    "Reopened a review (with reason)":
      "Ponovno otvaranje provere (uz obrazloženje)",
    "Changed a user account": "Izmena korisničkog naloga",
    "Imported a simulation": "Uvoz simulacije",
    "Deleted by the retention rules": "Obrisano prema pravilima čuvanja",
  },
  pt: {
    // Classes
    "New class {n}": "Nova turma {n}",
    Teaching: "Ensino",
    "Group learners, assign simulations with a due date, and follow who has finished.":
      "Agrupe formandos, atribua simulações com prazo e acompanhe quem já terminou.",
    "New class": "Nova turma",
    "No classes yet": "Ainda sem turmas",
    "Create a class, add learners and assign simulations with a due date.":
      "Crie uma turma, adicione formandos e atribua simulações com prazo.",
    "Create a class": "Criar uma turma",
    "{n} learner · {m} assigned": "{n} formando · {m} atribuídas",
    "{n} learners · {m} assigned": "{n} formandos · {m} atribuídas",
    "Removed simulation": "Simulação removida",
    "Class name": "Nome da turma",
    'Delete the class "{name}"?': 'Eliminar a turma "{name}"?',
    "Learners' results are kept.": "Os resultados dos formandos são mantidos.",
    "Delete class": "Eliminar turma",
    Description: "Descrição",
    "Optional. Learners see it with their assignments.":
      "Opcional. Os formandos veem-na com as suas tarefas.",
    "Learners ({n})": "Formandos ({n})",
    "The email must match the learner's sign-in so the class shows up for them.":
      "O email tem de corresponder ao início de sessão do formando para que a turma lhe apareça.",
    "No email": "Sem email",
    "Remove {name}": "Remover {name}",
    Name: "Nome",
    "Learner name": "Nome do formando",
    Email: "Email",
    "Learner email": "Email do formando",
    Add: "Adicionar",
    "Assigned simulations ({n})": "Simulações atribuídas ({n})",
    "retention test after {n} days": "teste de retenção após {n} dias",
    "Due date for {title}": "Prazo para {title}",
    "Remove assignment": "Remover atribuição",
    "Simulation to assign": "Simulação a atribuir",
    "Choose a simulation…": "Escolha uma simulação…",
    "Due date": "Prazo",
    "Pass mark (optional)": "Nota mínima (opcional)",
    "Retention test after N days (0 = off)":
      "Teste de retenção após N dias (0 = desligado)",
    "Retention test after this many days (0 = off)":
      "Teste de retenção após este número de dias (0 = desligado)",
    Assign: "Atribuir",
    "Only published simulations can be assigned. Pass mark is optional; without it, finishing counts.":
      "Só é possível atribuir simulações publicadas. A nota mínima é opcional; sem ela, conta a conclusão.",
    "Runs started after the simulation was assigned. Click a score to open the result.":
      "Execuções iniciadas após a atribuição da simulação. Clique numa pontuação para abrir o resultado.",
    "Add learners and assign a simulation to see progress.":
      "Adicione formandos e atribua uma simulação para ver o progresso.",
    late: "com atraso",
    "How the class is doing": "Como está a turma",
    "Average knowledge gain": "Ganho médio de conhecimento",
    "no pre/post yet": "ainda sem pré/pós",
    "Average SUS": "SUS médio",
    "usability, 0-100": "usabilidade, 0-100",
    "Average NASA-TLX": "NASA-TLX médio",
    "workload, 0-100": "carga de trabalho, 0-100",
    "Open reviews": "Revisões pendentes",
    "waiting for a trainer": "a aguardar um formador",
    "all reviewed": "tudo revisto",
    "Common mistakes": "Erros comuns",
    "Decisions where class members chose the safety-critical option, worst first.":
      "Decisões em que membros da turma escolheram a opção crítica para a segurança, das piores para as melhores.",
    "The AI's marks are accepted for answers you haven't marked, and learners see the results straight away.":
      "As avaliações da IA são aceites para as respostas que não avaliou e os formandos veem os resultados de imediato.",
    "From {n} finished run on the assigned simulations.":
      "Com base em {n} execução concluída nas simulações atribuídas.",
    "From {n} finished runs on the assigned simulations.":
      "Com base em {n} execuções concluídas nas simulações atribuídas.",
    "Approve {n} result?": "Aprovar {n} resultado?",
    "Approve {n} results?": "Aprovar {n} resultados?",
    "Approve {n} result with AI marks accepted":
      "Aprovar {n} resultado com as notas da IA aceites",
    "Approve {n} results with AI marks accepted":
      "Aprovar {n} resultados com as notas da IA aceites",
    // Research tab
    "Knowledge test": "Teste de conhecimentos",
    "Multiple-choice questions asked before and after the simulation. Mark the right answer with the round button.":
      "Perguntas de escolha múltipla feitas antes e depois da simulação. Marque a resposta certa com o botão redondo.",
    "No questions yet. Add 3 to 5 for a useful pre/post comparison.":
      "Ainda sem perguntas. Adicione 3 a 5 para uma comparação pré/pós útil.",
    Question: "Pergunta",
    "Question {n}": "Pergunta {n}",
    "Delete question": "Eliminar pergunta",
    "Option {n} is correct": "A opção {n} está correta",
    "Option {n}": "Opção {n}",
    "Remove option": "Remover opção",
    "Add option": "Adicionar opção",
    "Why this answer is right (one line, shown in the debrief)":
      "Porque é que esta resposta está certa (uma linha, mostrada no debriefing)",
    "Explanation for question {n}": "Explicação da pergunta {n}",
    "The right answer is option {letter} in {pct}% of the questions. Learners can guess the pattern: mix up the positions. (Options are also shuffled for each learner.)":
      "A resposta certa é a opção {letter} em {pct}% das perguntas. Os formandos podem adivinhar o padrão: varie as posições. (As opções também são baralhadas para cada formando.)",
    "Add question": "Adicionar pergunta",
    Questionnaires: "Questionários",
    "Asked to learners only, never in play-tests. Learners can skip them.":
      "Feitos apenas aos formandos, nunca em testes de jogo. Os formandos podem ignorá-los.",
    "Add test questions first.": "Adicione primeiro perguntas de teste.",
    "Answers so far": "Respostas até agora",
    "runs with questionnaire answers":
      "execuções com respostas aos questionários",
    "Knowledge test before": "Teste de conhecimentos antes",
    "Learners answer your test questions before the simulation starts.":
      "Os formandos respondem às suas perguntas de teste antes de a simulação começar.",
    "Knowledge test after": "Teste de conhecimentos depois",
    "The same questions at the end, to measure learning (pre/post gain).":
      "As mesmas perguntas no fim, para medir a aprendizagem (ganho pré/pós).",
    "Six sliders on mental demand, time pressure, effort and frustration.":
      "Seis controlos deslizantes sobre exigência mental, pressão de tempo, esforço e frustração.",
    "Motivation and confidence": "Motivação e confiança",
    "Four short statements, 1 to 7.": "Quatro afirmações curtas, de 1 a 7.",
    "Ten standard statements about 4SiM. Asked only once per learner.":
      "Dez afirmações padrão sobre o 4SiM. Feitas apenas uma vez por formando.",
    // Privacy
    "Withdraw research use?": "Retirar a utilização para investigação?",
    "Your results will no longer appear in research data or exports. Your training is not affected.":
      "Os seus resultados deixarão de aparecer em dados de investigação ou exportações. A sua formação não é afetada.",
    Withdraw: "Retirar",
    "Transcripts and trainer feedback are deleted too. This cannot be undone. Download your data first if you want a copy.":
      "As transcrições e o feedback do formador também são eliminados. Esta ação não pode ser anulada. Transfira primeiro os seus dados se quiser uma cópia.",
    "Delete your {n} result?": "Eliminar o seu {n} resultado?",
    "Delete all {n} of your results?": "Eliminar todos os seus {n} resultados?",
    Privacy: "Privacidade",
    "Your consent, a copy of everything we keep about you, and who has looked at your results.":
      "O seu consentimento, uma cópia de tudo o que guardamos sobre si e quem consultou os seus resultados.",
    "Your consent": "O seu consentimento",
    "You agreed to the notice": "Aceitou o aviso",
    "Not answered yet": "Ainda sem resposta",
    "Version {version} · first agreed {at} · last change {updated}":
      "Versão {version} · aceite pela primeira vez {at} · última alteração {updated}",
    "Research use of my results":
      "Utilização dos meus resultados para investigação",
    "Under a code, never with your name. You can change this at any time.":
      "Sob um código, nunca com o seu nome. Pode alterar isto a qualquer momento.",
    "Hide the notice": "Ocultar o aviso",
    "Read the notice again": "Ler o aviso novamente",
    "Copy and delete": "Copiar e eliminar",
    "Delete my results": "Eliminar os meus resultados",
    "To close your account completely, ask your course admin. Data is kept until the end of the project unless you delete it sooner.":
      "Para encerrar completamente a sua conta, contacte o administrador do curso. Os dados são guardados até ao fim do projeto, a menos que os elimine antes.",
    "Who looked at your results": "Quem consultou os seus resultados",
    "Every time a trainer, admin or researcher opens, marks, approves, exports or deletes your results.":
      "Sempre que um formador, administrador ou investigador abre, avalia, aprova, exporta ou elimina os seus resultados.",
    "Nobody else has opened your results yet.":
      "Ainda ninguém mais abriu os seus resultados.",
    "Learners with results": "Formandos com resultados",
    "Agreed to the notice": "Aceitaram o aviso",
    "Allow research use": "Permitem utilização para investigação",
    "Learners without consent": "Formandos sem consentimento",
    "Access log": "Registo de acessos",
    "All views, marks, approvals, exports, deletions and consent changes. Entries cannot be edited.":
      "Todas as visualizações, avaliações, aprovações, exportações, eliminações e alterações de consentimento. As entradas não podem ser editadas.",
    "Search the log…": "Pesquisar no registo…",
    "Search the access log": "Pesquisar no registo de acessos",
    "No entries yet.": "Ainda sem entradas.",
    When: "Quando",
    Who: "Quem",
    What: "O quê",
    About: "Sobre",
    Details: "Detalhes",
    "You have {n} result saved. The download includes your results with transcripts and feedback, your consent and the access log.":
      "Tem {n} resultado guardado. A transferência inclui os seus resultados com transcrições e feedback, o seu consentimento e o registo de acessos.",
    "You have {n} results saved. The download includes your results with transcripts and feedback, your consent and the access log.":
      "Tem {n} resultados guardados. A transferência inclui os seus resultados com transcrições e feedback, o seu consentimento e o registo de acessos.",
    // Access log actions
    "Viewed a result": "Consultou um resultado",
    "Marked a result": "Avaliou um resultado",
    "Approved a result": "Aprovou um resultado",
    "Exported results": "Exportou resultados",
    "Deleted results": "Eliminou resultados",
    "Consent changed": "Consentimento alterado",
    "Changed an AI mark or score (with reason)":
      "Alterou uma nota da IA ou pontuação (com motivo)",
    "Reopened a review (with reason)": "Reabriu uma revisão (com motivo)",
    "Changed a user account": "Alterou uma conta de utilizador",
    "Imported a simulation": "Importou uma simulação",
    "Deleted by the retention rules": "Eliminado pelas regras de retenção",
  },
};
