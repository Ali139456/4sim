// Translations for the round 5 builder work: route analysis (task 8). Keys are the English text used with t().
import type { PhraseGroup } from "./types";

export const round5Builder: PhraseGroup = {
  fi: {
    // Route analysis (task 8)
    'Ending "{title}" cannot be reached on any route.':
      'Loppuun "{title}" ei pääse millään reitillä.',
    'Ending "{title}" needs {kpi} ≥ {value} at "{check}", but routes reach {low}–{high} there: only a near-perfect run gets there.':
      'Loppu "{title}" vaatii, että {kpi} ≥ {value} kohdassa "{check}", mutta reitit saavuttavat siinä {low}–{high}: sinne pääsee vain lähes täydellisellä suorituksella.',
    'Uneven routes: the best way to "{title}" scores at most {max}, {gap} points below another successful ending.':
      'Epätasaiset reitit: paras tie loppuun "{title}" tuottaa enintään {max} pistettä, {gap} pistettä vähemmän kuin toinen onnistunut loppu.',
    "Score budget per route": "Pistebudjetti reiteittäin",
    "Every route a learner can take to each ending, played through with the {curve} KPI curve, so each check takes the branch the KPIs lead to. Shows the highest and lowest decision score and the range of each KPI on arrival. Successful endings more than {n} points apart are flagged as uneven.":
      "Jokainen reitti, jota oppija voi kulkea kuhunkin loppuun, pelattuna läpi mittarikäyrällä {curve}, joten jokainen tarkistus valitsee haaran, johon mittarit johtavat. Näyttää korkeimman ja matalimman päätöspistemäärän sekä kunkin mittarin vaihteluvälin perillä. Onnistuneet loput, joiden ero on yli {n} pistettä, merkitään epätasaisiksi.",
    linear: "lineaarinen",
    diminishing: "rajoilla hidastuva",
    "The story is too large to walk every route: counts are a lower bound.":
      "Tarina on liian laaja kaikkien reittien läpikäyntiin: luvut ovat alarajoja.",
    "{n} route in total.": "Yhteensä {n} reitti.",
    "{n} routes in total.": "Yhteensä {n} reittiä.",
    Ending: "Loppu",
    Routes: "Reitit",
    "Max points": "Enimmäispisteet",
    "Min points": "Vähimmäispisteet",
    "KPIs at this ending (lowest–highest)":
      "Mittarit tässä lopussa (pienin–suurin)",
    "cannot be reached": "ei saavutettavissa",
    "{n} points below the best successful ending":
      "{n} pistettä parasta onnistunutta loppua alempana",
    uneven: "epätasainen",
    'Needs {kpi} ≥ {value} at "{check}"; routes reach {low}–{high} there.':
      'Vaatii {kpi} ≥ {value} kohdassa "{check}"; reitit saavuttavat siinä {low}–{high}.',
    "near-perfect run needed": "vaatii lähes täydellisen suorituksen",
    "Best route": "Paras reitti",
    "Worst route": "Heikoin reitti",
    "No End blocks yet.": "Ei vielä Loppu-lohkoja.",
    "Written answers add up to 40% on top of this once marked; a safety-critical choice caps the total at 45. Timed events are not played through.":
      "Kirjalliset vastaukset tuovat arvioinnin jälkeen tähän päälle enintään 40 %; turvallisuuskriittinen valinta rajaa kokonaispisteet 45:een. Ajastettuja tapahtumia ei pelata läpi.",
    // Documents released during the story (task 10)
    "Available later": "Saatavilla myöhemmin",
    "Available from": "Saatavilla alkaen",
    "Available from block, for {doc}": "Saatavilla alkaen lohkosta: {doc}",
    "the start": "alusta",
    '"Available from" releases a document later in the story: until the learner reaches that block it is listed as "Available later" and can\'t be opened.':
      '"Saatavilla alkaen" avaa asiakirjan myöhemmin tarinassa: siihen asti, kunnes oppija pääsee kyseiseen lohkoon, se näkyy merkinnällä "Saatavilla myöhemmin" eikä sitä voi avata.',
    // Scenario export and import (task 12)
    "Export scenario": "Vie simulaatio",
    "Import scenario": "Tuo simulaatio",
    "Import failed": "Tuonti epäonnistui",
    "This file could not be read.": "Tiedostoa ei voitu lukea.",
    "This file isn't valid JSON.": "Tiedosto ei ole kelvollista JSONia.",
    "This file has no scenario in it.": "Tiedostossa ei ole simulaatiota.",
    "This file is not a 4SiM scenario export.":
      "Tiedosto ei ole 4SiM-simulaation vientitiedosto.",
    "This file has an unknown format version.":
      "Tiedoston muotoversio on tuntematon.",
    "This file was made by a newer version of 4SiM (format {version}). Update the app, then import it again.":
      "Tiedosto on tehty uudemmalla 4SiM-versiolla (muoto {version}). Päivitä sovellus ja tuo tiedosto sitten uudelleen.",
    "The scenario in this file is incomplete (id, title, nodes, edges or cast missing).":
      "Tiedoston simulaatio on puutteellinen (tunniste, otsikko, lohkot, linkit tai roolitus puuttuu).",
    "A block in this file is damaged ({id}).":
      "Tiedoston lohko on vioittunut ({id}).",
    "A link in this file points to a block that isn't in it.":
      "Tiedoston linkki osoittaa lohkoon, jota tiedostossa ei ole.",
    "A cast member in this file has no character.":
      "Tiedoston roolituksessa on jäsen ilman hahmoa.",
    "The scenario in this file has no starting KPIs.":
      "Tiedoston simulaatiolta puuttuvat mittareiden lähtöarvot.",
    "The characters in this file are damaged.":
      "Tiedoston hahmot ovat vioittuneet.",
    "The documents in this file are damaged.":
      "Tiedoston asiakirjat ovat vioittuneet.",
    "The competencies in this file are damaged.":
      "Tiedoston osaamiset ovat vioittuneet.",
    "The media items in this file are damaged.":
      "Tiedoston mediatiedostot ovat vioittuneet.",
    // Translation review flag (task 13)
    "Needs native review": "Vaatii äidinkielisen tarkistuksen",
    "Reviewed by a native speaker": "Äidinkielinen puhuja on tarkistanut",
    "Publishing a translation needs a native speaker's check.":
      "Käännöksen julkaiseminen vaatii äidinkielisen puhujan tarkistuksen.",
    'Translated copy: tick "Reviewed by a native speaker" before you publish it.':
      'Käännetty kopio: rastita "Äidinkielinen puhuja on tarkistanut" ennen kuin julkaiset sen.',
    // Builder mini-map and block search (task 14)
    "Find a block ({n})…": "Etsi lohko ({n})…",
    "Find a block by its title or text":
      "Etsi lohkoa sen otsikon tai tekstin perusteella",
    "Matching blocks": "Löytyneet lohkot",
    "No block matches.": "Yhtään lohkoa ei löytynyt.",
    "Mini-map of the scenario": "Skenaarion pienoiskartta",
  },
  el: {
    'Ending "{title}" cannot be reached on any route.':
      'Η κατάληξη "{title}" δεν μπορεί να επιτευχθεί από καμία διαδρομή.',
    'Ending "{title}" needs {kpi} ≥ {value} at "{check}", but routes reach {low}–{high} there: only a near-perfect run gets there.':
      'Η κατάληξη "{title}" απαιτεί {kpi} ≥ {value} στον έλεγχο "{check}", αλλά οι διαδρομές φτάνουν εκεί {low}–{high}: μόνο μια σχεδόν τέλεια εκτέλεση φτάνει εκεί.',
    'Uneven routes: the best way to "{title}" scores at most {max}, {gap} points below another successful ending.':
      'Άνισες διαδρομές: ο καλύτερος δρόμος προς "{title}" δίνει το πολύ {max} μονάδες, {gap} μονάδες κάτω από άλλη επιτυχημένη κατάληξη.',
    "Score budget per route": "Βαθμολογικό περιθώριο ανά διαδρομή",
    "Every route a learner can take to each ending, played through with the {curve} KPI curve, so each check takes the branch the KPIs lead to. Shows the highest and lowest decision score and the range of each KPI on arrival. Successful endings more than {n} points apart are flagged as uneven.":
      "Κάθε διαδρομή που μπορεί να ακολουθήσει ο εκπαιδευόμενος προς κάθε κατάληξη, εκτελεσμένη με την καμπύλη δεικτών {curve}, ώστε κάθε έλεγχος να ακολουθεί τον κλάδο όπου οδηγούν οι δείκτες. Εμφανίζει την υψηλότερη και τη χαμηλότερη βαθμολογία αποφάσεων και το εύρος κάθε δείκτη κατά την άφιξη. Επιτυχημένες καταλήξεις που απέχουν πάνω από {n} μονάδες επισημαίνονται ως άνισες.",
    linear: "γραμμική",
    diminishing: "φθίνουσα κοντά στα όρια",
    "The story is too large to walk every route: counts are a lower bound.":
      "Η ιστορία είναι πολύ μεγάλη για να εξεταστεί κάθε διαδρομή: οι αριθμοί είναι κατώτατα όρια.",
    "{n} route in total.": "{n} διαδρομή συνολικά.",
    "{n} routes in total.": "{n} διαδρομές συνολικά.",
    Ending: "Κατάληξη",
    Routes: "Διαδρομές",
    "Max points": "Μέγιστες μονάδες",
    "Min points": "Ελάχιστες μονάδες",
    "KPIs at this ending (lowest–highest)":
      "Δείκτες σε αυτή την κατάληξη (χαμηλότερο–υψηλότερο)",
    "cannot be reached": "δεν είναι εφικτή",
    "{n} points below the best successful ending":
      "{n} μονάδες κάτω από την καλύτερη επιτυχημένη κατάληξη",
    uneven: "άνιση",
    'Needs {kpi} ≥ {value} at "{check}"; routes reach {low}–{high} there.':
      'Απαιτεί {kpi} ≥ {value} στον έλεγχο "{check}"; οι διαδρομές φτάνουν εκεί {low}–{high}.',
    "near-perfect run needed": "απαιτείται σχεδόν τέλεια εκτέλεση",
    "Best route": "Καλύτερη διαδρομή",
    "Worst route": "Χειρότερη διαδρομή",
    "No End blocks yet.": "Δεν υπάρχουν ακόμη μπλοκ Τέλους.",
    "Written answers add up to 40% on top of this once marked; a safety-critical choice caps the total at 45. Timed events are not played through.":
      "Οι γραπτές απαντήσεις προσθέτουν έως 40% μόλις βαθμολογηθούν· μια επιλογή κρίσιμη για την ασφάλεια περιορίζει το σύνολο στο 45. Τα χρονικά συμβάντα δεν εκτελούνται.",
    "Available later": "Διαθέσιμο αργότερα",
    "Available from": "Διαθέσιμο από",
    "Available from block, for {doc}": "Διαθέσιμο από μπλοκ, για {doc}",
    "the start": "την αρχή",
    '"Available from" releases a document later in the story: until the learner reaches that block it is listed as "Available later" and can\'t be opened.':
      'Το "Διαθέσιμο από" αποδεσμεύει ένα έγγραφο αργότερα στην ιστορία: μέχρι ο εκπαιδευόμενος να φτάσει σε εκείνο το μπλοκ, εμφανίζεται ως "Διαθέσιμο αργότερα" και δεν ανοίγει.',
    "Export scenario": "Εξαγωγή σεναρίου",
    "Import scenario": "Εισαγωγή σεναρίου",
    "Import failed": "Η εισαγωγή απέτυχε",
    "This file could not be read.": "Δεν ήταν δυνατή η ανάγνωση του αρχείου.",
    "This file isn't valid JSON.": "Το αρχείο δεν είναι έγκυρο JSON.",
    "This file has no scenario in it.": "Το αρχείο δεν περιέχει σενάριο.",
    "This file is not a 4SiM scenario export.":
      "Το αρχείο δεν είναι εξαγωγή σεναρίου του 4SiM.",
    "This file has an unknown format version.":
      "Το αρχείο έχει άγνωστη έκδοση μορφής.",
    "This file was made by a newer version of 4SiM (format {version}). Update the app, then import it again.":
      "Το αρχείο δημιουργήθηκε με νεότερη έκδοση του 4SiM (μορφή {version}). Ενημερώστε την εφαρμογή και εισαγάγετέ το ξανά.",
    "The scenario in this file is incomplete (id, title, nodes, edges or cast missing).":
      "Το σενάριο στο αρχείο είναι ελλιπές (λείπει αναγνωριστικό, τίτλος, μπλοκ, σύνδεσμοι ή διανομή ρόλων).",
    "A block in this file is damaged ({id}).":
      "Ένα μπλοκ στο αρχείο είναι κατεστραμμένο ({id}).",
    "A link in this file points to a block that isn't in it.":
      "Ένας σύνδεσμος στο αρχείο οδηγεί σε μπλοκ που δεν υπάρχει σε αυτό.",
    "A cast member in this file has no character.":
      "Ένα μέλος της διανομής στο αρχείο δεν έχει χαρακτήρα.",
    "The scenario in this file has no starting KPIs.":
      "Το σενάριο στο αρχείο δεν έχει αρχικές τιμές δεικτών.",
    "The characters in this file are damaged.":
      "Οι χαρακτήρες στο αρχείο είναι κατεστραμμένοι.",
    "The documents in this file are damaged.":
      "Τα έγγραφα στο αρχείο είναι κατεστραμμένα.",
    "The competencies in this file are damaged.":
      "Οι ικανότητες στο αρχείο είναι κατεστραμμένες.",
    "The media items in this file are damaged.":
      "Τα πολυμέσα στο αρχείο είναι κατεστραμμένα.",
    "Needs native review": "Χρειάζεται έλεγχο από φυσικό ομιλητή",
    "Reviewed by a native speaker": "Ελέγχθηκε από φυσικό ομιλητή",
    "Publishing a translation needs a native speaker's check.":
      "Η δημοσίευση μιας μετάφρασης απαιτεί έλεγχο από φυσικό ομιλητή.",
    'Translated copy: tick "Reviewed by a native speaker" before you publish it.':
      'Μεταφρασμένο αντίγραφο: επιλέξτε "Ελέγχθηκε από φυσικό ομιλητή" πριν το δημοσιεύσετε.',
    "Find a block ({n})…": "Αναζήτηση μπλοκ ({n})…",
    "Find a block by its title or text":
      "Αναζητήστε ένα μπλοκ με βάση τον τίτλο ή το κείμενό του",
    "Matching blocks": "Μπλοκ που ταιριάζουν",
    "No block matches.": "Κανένα μπλοκ δεν ταιριάζει.",
    "Mini-map of the scenario": "Μικρός χάρτης του σεναρίου",
  },
  it: {
    'Ending "{title}" cannot be reached on any route.':
      'Il finale "{title}" non è raggiungibile da nessun percorso.',
    'Ending "{title}" needs {kpi} ≥ {value} at "{check}", but routes reach {low}–{high} there: only a near-perfect run gets there.':
      'Il finale "{title}" richiede {kpi} ≥ {value} al controllo "{check}", ma lì i percorsi arrivano a {low}–{high}: ci arriva solo una partita quasi perfetta.',
    'Uneven routes: the best way to "{title}" scores at most {max}, {gap} points below another successful ending.':
      'Percorsi squilibrati: la strada migliore verso "{title}" vale al massimo {max} punti, {gap} punti sotto un altro finale positivo.',
    "Score budget per route": "Budget di punteggio per percorso",
    "Every route a learner can take to each ending, played through with the {curve} KPI curve, so each check takes the branch the KPIs lead to. Shows the highest and lowest decision score and the range of each KPI on arrival. Successful endings more than {n} points apart are flagged as uneven.":
      "Ogni percorso che chi impara può seguire verso ciascun finale, giocato con la curva KPI {curve}, così ogni controllo prende il ramo a cui portano i KPI. Mostra il punteggio decisionale più alto e più basso e l'intervallo di ogni KPI all'arrivo. I finali positivi distanti più di {n} punti sono segnalati come squilibrati.",
    linear: "lineare",
    diminishing: "decrescente vicino ai limiti",
    "The story is too large to walk every route: counts are a lower bound.":
      "La storia è troppo grande per percorrere ogni percorso: i conteggi sono un minimo.",
    "{n} route in total.": "{n} percorso in totale.",
    "{n} routes in total.": "{n} percorsi in totale.",
    Ending: "Finale",
    Routes: "Percorsi",
    "Max points": "Punti massimi",
    "Min points": "Punti minimi",
    "KPIs at this ending (lowest–highest)":
      "KPI a questo finale (minimo–massimo)",
    "cannot be reached": "non raggiungibile",
    "{n} points below the best successful ending":
      "{n} punti sotto il miglior finale positivo",
    uneven: "squilibrato",
    'Needs {kpi} ≥ {value} at "{check}"; routes reach {low}–{high} there.':
      'Richiede {kpi} ≥ {value} al controllo "{check}"; lì i percorsi arrivano a {low}–{high}.',
    "near-perfect run needed": "serve una partita quasi perfetta",
    "Best route": "Percorso migliore",
    "Worst route": "Percorso peggiore",
    "No End blocks yet.": "Ancora nessun blocco Fine.",
    "Written answers add up to 40% on top of this once marked; a safety-critical choice caps the total at 45. Timed events are not played through.":
      "Le risposte scritte aggiungono fino al 40% una volta valutate; una scelta critica per la sicurezza limita il totale a 45. Gli eventi a tempo non vengono simulati.",
    "Available later": "Disponibile più avanti",
    "Available from": "Disponibile da",
    "Available from block, for {doc}": "Disponibile dal blocco, per {doc}",
    "the start": "l'inizio",
    '"Available from" releases a document later in the story: until the learner reaches that block it is listed as "Available later" and can\'t be opened.':
      '"Disponibile da" rende disponibile un documento più avanti nella storia: finché chi impara non raggiunge quel blocco, appare come "Disponibile più avanti" e non si può aprire.',
    "Export scenario": "Esporta scenario",
    "Import scenario": "Importa scenario",
    "Import failed": "Importazione non riuscita",
    "This file could not be read.": "Non è stato possibile leggere il file.",
    "This file isn't valid JSON.": "Questo file non è un JSON valido.",
    "This file has no scenario in it.":
      "Questo file non contiene uno scenario.",
    "This file is not a 4SiM scenario export.":
      "Questo file non è un'esportazione di scenario 4SiM.",
    "This file has an unknown format version.":
      "Questo file ha una versione di formato sconosciuta.",
    "This file was made by a newer version of 4SiM (format {version}). Update the app, then import it again.":
      "Questo file è stato creato con una versione più recente di 4SiM (formato {version}). Aggiorna l'app e poi importalo di nuovo.",
    "The scenario in this file is incomplete (id, title, nodes, edges or cast missing).":
      "Lo scenario in questo file è incompleto (mancano id, titolo, blocchi, collegamenti o personaggi).",
    "A block in this file is damaged ({id}).":
      "Un blocco in questo file è danneggiato ({id}).",
    "A link in this file points to a block that isn't in it.":
      "Un collegamento in questo file punta a un blocco che non c'è.",
    "A cast member in this file has no character.":
      "Un membro del cast in questo file non ha un personaggio.",
    "The scenario in this file has no starting KPIs.":
      "Lo scenario in questo file non ha i valori iniziali dei KPI.",
    "The characters in this file are damaged.":
      "I personaggi in questo file sono danneggiati.",
    "The documents in this file are damaged.":
      "I documenti in questo file sono danneggiati.",
    "The competencies in this file are damaged.":
      "Le competenze in questo file sono danneggiate.",
    "The media items in this file are damaged.":
      "I contenuti multimediali in questo file sono danneggiati.",
    "Needs native review": "Da rivedere da un madrelingua",
    "Reviewed by a native speaker": "Rivisto da un madrelingua",
    "Publishing a translation needs a native speaker's check.":
      "Per pubblicare una traduzione serve il controllo di un madrelingua.",
    'Translated copy: tick "Reviewed by a native speaker" before you publish it.':
      'Copia tradotta: spunta "Rivisto da un madrelingua" prima di pubblicarla.',
    "Find a block ({n})…": "Cerca un blocco ({n})…",
    "Find a block by its title or text": "Cerca un blocco per titolo o testo",
    "Matching blocks": "Blocchi trovati",
    "No block matches.": "Nessun blocco corrisponde.",
    "Mini-map of the scenario": "Mini-mappa dello scenario",
  },
  sr: {
    'Ending "{title}" cannot be reached on any route.':
      'Do završetka "{title}" ne vodi nijedna putanja.',
    'Ending "{title}" needs {kpi} ≥ {value} at "{check}", but routes reach {low}–{high} there: only a near-perfect run gets there.':
      'Završetak "{title}" zahteva {kpi} ≥ {value} na proveri "{check}", ali putanje tu dostižu {low}–{high}: do njega stiže samo gotovo savršen prolaz.',
    'Uneven routes: the best way to "{title}" scores at most {max}, {gap} points below another successful ending.':
      'Neujednačene putanje: najbolji put do "{title}" donosi najviše {max} poena, {gap} poena manje od drugog uspešnog završetka.',
    "Score budget per route": "Bodovni budžet po putanji",
    "Every route a learner can take to each ending, played through with the {curve} KPI curve, so each check takes the branch the KPIs lead to. Shows the highest and lowest decision score and the range of each KPI on arrival. Successful endings more than {n} points apart are flagged as uneven.":
      "Svaka putanja kojom polaznik može doći do svakog završetka, odigrana sa {curve} krivom pokazatelja, tako da svaka provera ide granom na koju vode pokazatelji. Prikazuje najviši i najniži rezultat odluka i raspon svakog pokazatelja po dolasku. Uspešni završeci koji se razlikuju za više od {n} poena označeni su kao neujednačeni.",
    linear: "linearnom",
    diminishing: "opadajućom blizu granica",
    "The story is too large to walk every route: counts are a lower bound.":
      "Priča je prevelika da bi se prošla svaka putanja: brojevi su donja granica.",
    "{n} route in total.": "Ukupno {n} putanja.",
    "{n} routes in total.": "Ukupno putanja: {n}.",
    Ending: "Završetak",
    Routes: "Putanje",
    "Max points": "Najviše poena",
    "Min points": "Najmanje poena",
    "KPIs at this ending (lowest–highest)":
      "Pokazatelji na ovom završetku (najniže–najviše)",
    "cannot be reached": "nedostižan",
    "{n} points below the best successful ending":
      "{n} poena ispod najboljeg uspešnog završetka",
    uneven: "neujednačeno",
    'Needs {kpi} ≥ {value} at "{check}"; routes reach {low}–{high} there.':
      'Zahteva {kpi} ≥ {value} na proveri "{check}"; putanje tu dostižu {low}–{high}.',
    "near-perfect run needed": "potreban je gotovo savršen prolaz",
    "Best route": "Najbolja putanja",
    "Worst route": "Najslabija putanja",
    "No End blocks yet.": "Još nema blokova Kraj.",
    "Written answers add up to 40% on top of this once marked; a safety-critical choice caps the total at 45. Timed events are not played through.":
      "Pisani odgovori dodaju do 40% kada se ocene; izbor kritičan za bezbednost ograničava ukupni rezultat na 45. Vremenski događaji se ne simuliraju.",
    "Available later": "Dostupno kasnije",
    "Available from": "Dostupno od",
    "Available from block, for {doc}": "Dostupno od bloka, za {doc}",
    "the start": "početka",
    '"Available from" releases a document later in the story: until the learner reaches that block it is listed as "Available later" and can\'t be opened.':
      '"Dostupno od" otvara dokument kasnije u priči: dok polaznik ne stigne do tog bloka, dokument je naveden kao "Dostupno kasnije" i ne može se otvoriti.',
    "Export scenario": "Izvezi scenario",
    "Import scenario": "Uvezi scenario",
    "Import failed": "Uvoz nije uspeo",
    "This file could not be read.": "Datoteka nije mogla da se pročita.",
    "This file isn't valid JSON.": "Ova datoteka nije ispravan JSON.",
    "This file has no scenario in it.": "Ova datoteka ne sadrži scenario.",
    "This file is not a 4SiM scenario export.":
      "Ova datoteka nije izvoz 4SiM scenarija.",
    "This file has an unknown format version.":
      "Ova datoteka ima nepoznatu verziju formata.",
    "This file was made by a newer version of 4SiM (format {version}). Update the app, then import it again.":
      "Ova datoteka je napravljena novijom verzijom 4SiM-a (format {version}). Ažurirajte aplikaciju, pa je ponovo uvezite.",
    "The scenario in this file is incomplete (id, title, nodes, edges or cast missing).":
      "Scenario u ovoj datoteci je nepotpun (nedostaje oznaka, naslov, blokovi, veze ili podela uloga).",
    "A block in this file is damaged ({id}).":
      "Blok u ovoj datoteci je oštećen ({id}).",
    "A link in this file points to a block that isn't in it.":
      "Veza u ovoj datoteci vodi do bloka koji u njoj ne postoji.",
    "A cast member in this file has no character.":
      "Član podele uloga u ovoj datoteci nema lik.",
    "The scenario in this file has no starting KPIs.":
      "Scenario u ovoj datoteci nema početne vrednosti pokazatelja.",
    "The characters in this file are damaged.":
      "Likovi u ovoj datoteci su oštećeni.",
    "The documents in this file are damaged.":
      "Dokumenti u ovoj datoteci su oštećeni.",
    "The competencies in this file are damaged.":
      "Kompetencije u ovoj datoteci su oštećene.",
    "The media items in this file are damaged.":
      "Medijske stavke u ovoj datoteci su oštećene.",
    "Needs native review": "Potrebna provera izvornog govornika",
    "Reviewed by a native speaker": "Proverio izvorni govornik",
    "Publishing a translation needs a native speaker's check.":
      "Za objavljivanje prevoda potrebna je provera izvornog govornika.",
    'Translated copy: tick "Reviewed by a native speaker" before you publish it.':
      'Prevedena kopija: označite "Proverio izvorni govornik" pre nego što je objavite.',
    "Find a block ({n})…": "Pronađite blok ({n})…",
    "Find a block by its title or text": "Pronađite blok po naslovu ili tekstu",
    "Matching blocks": "Pronađeni blokovi",
    "No block matches.": "Nijedan blok ne odgovara.",
    "Mini-map of the scenario": "Mini-mapa scenarija",
  },
  pt: {
    'Ending "{title}" cannot be reached on any route.':
      'O final "{title}" não pode ser alcançado por nenhum percurso.',
    'Ending "{title}" needs {kpi} ≥ {value} at "{check}", but routes reach {low}–{high} there: only a near-perfect run gets there.':
      'O final "{title}" exige {kpi} ≥ {value} na verificação "{check}", mas os percursos chegam aí a {low}–{high}: só uma execução quase perfeita lá chega.',
    'Uneven routes: the best way to "{title}" scores at most {max}, {gap} points below another successful ending.':
      'Percursos desequilibrados: o melhor caminho para "{title}" vale no máximo {max} pontos, {gap} pontos abaixo de outro final bem-sucedido.',
    "Score budget per route": "Orçamento de pontuação por percurso",
    "Every route a learner can take to each ending, played through with the {curve} KPI curve, so each check takes the branch the KPIs lead to. Shows the highest and lowest decision score and the range of each KPI on arrival. Successful endings more than {n} points apart are flagged as uneven.":
      "Cada percurso que o formando pode seguir até cada final, simulado com a curva de indicadores {curve}, para que cada verificação siga o ramo a que os indicadores levam. Mostra a pontuação de decisão mais alta e mais baixa e o intervalo de cada indicador à chegada. Finais bem-sucedidos com mais de {n} pontos de diferença são assinalados como desequilibrados.",
    linear: "linear",
    diminishing: "decrescente junto aos limites",
    "The story is too large to walk every route: counts are a lower bound.":
      "A história é demasiado grande para percorrer todos os percursos: as contagens são um mínimo.",
    "{n} route in total.": "{n} percurso no total.",
    "{n} routes in total.": "{n} percursos no total.",
    Ending: "Final",
    Routes: "Percursos",
    "Max points": "Pontos máximos",
    "Min points": "Pontos mínimos",
    "KPIs at this ending (lowest–highest)":
      "Indicadores neste final (mínimo–máximo)",
    "cannot be reached": "inalcançável",
    "{n} points below the best successful ending":
      "{n} pontos abaixo do melhor final bem-sucedido",
    uneven: "desequilibrado",
    'Needs {kpi} ≥ {value} at "{check}"; routes reach {low}–{high} there.':
      'Exige {kpi} ≥ {value} na verificação "{check}"; os percursos chegam aí a {low}–{high}.',
    "near-perfect run needed": "exige uma execução quase perfeita",
    "Best route": "Melhor percurso",
    "Worst route": "Pior percurso",
    "No End blocks yet.": "Ainda não há blocos de Fim.",
    "Written answers add up to 40% on top of this once marked; a safety-critical choice caps the total at 45. Timed events are not played through.":
      "As respostas escritas acrescentam até 40% depois de avaliadas; uma escolha crítica para a segurança limita o total a 45. Os eventos temporizados não são simulados.",
    "Available later": "Disponível mais tarde",
    "Available from": "Disponível a partir de",
    "Available from block, for {doc}":
      "Disponível a partir do bloco, para {doc}",
    "the start": "o início",
    '"Available from" releases a document later in the story: until the learner reaches that block it is listed as "Available later" and can\'t be opened.':
      '"Disponível a partir de" liberta um documento mais tarde na história: até o formando chegar a esse bloco, aparece como "Disponível mais tarde" e não pode ser aberto.',
    "Export scenario": "Exportar cenário",
    "Import scenario": "Importar cenário",
    "Import failed": "A importação falhou",
    "This file could not be read.": "Não foi possível ler o ficheiro.",
    "This file isn't valid JSON.": "Este ficheiro não é JSON válido.",
    "This file has no scenario in it.":
      "Este ficheiro não contém nenhum cenário.",
    "This file is not a 4SiM scenario export.":
      "Este ficheiro não é uma exportação de cenário do 4SiM.",
    "This file has an unknown format version.":
      "Este ficheiro tem uma versão de formato desconhecida.",
    "This file was made by a newer version of 4SiM (format {version}). Update the app, then import it again.":
      "Este ficheiro foi criado com uma versão mais recente do 4SiM (formato {version}). Atualize a aplicação e importe-o novamente.",
    "The scenario in this file is incomplete (id, title, nodes, edges or cast missing).":
      "O cenário neste ficheiro está incompleto (falta o identificador, o título, os blocos, as ligações ou o elenco).",
    "A block in this file is damaged ({id}).":
      "Um bloco neste ficheiro está danificado ({id}).",
    "A link in this file points to a block that isn't in it.":
      "Uma ligação neste ficheiro aponta para um bloco que não está nele.",
    "A cast member in this file has no character.":
      "Um membro do elenco neste ficheiro não tem personagem.",
    "The scenario in this file has no starting KPIs.":
      "O cenário neste ficheiro não tem valores iniciais dos indicadores.",
    "The characters in this file are damaged.":
      "As personagens neste ficheiro estão danificadas.",
    "The documents in this file are damaged.":
      "Os documentos neste ficheiro estão danificados.",
    "The competencies in this file are damaged.":
      "As competências neste ficheiro estão danificadas.",
    "The media items in this file are damaged.":
      "Os itens multimédia neste ficheiro estão danificados.",
    "Needs native review": "Precisa de revisão por um falante nativo",
    "Reviewed by a native speaker": "Revisto por um falante nativo",
    "Publishing a translation needs a native speaker's check.":
      "Para publicar uma tradução é necessária a revisão de um falante nativo.",
    'Translated copy: tick "Reviewed by a native speaker" before you publish it.':
      'Cópia traduzida: assinale "Revisto por um falante nativo" antes de a publicar.',
    "Find a block ({n})…": "Procurar um bloco ({n})…",
    "Find a block by its title or text":
      "Procurar um bloco pelo título ou pelo texto",
    "Matching blocks": "Blocos encontrados",
    "No block matches.": "Nenhum bloco corresponde.",
    "Mini-map of the scenario": "Minimapa do cenário",
  },
};
