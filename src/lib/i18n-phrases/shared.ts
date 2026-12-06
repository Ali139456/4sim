// Translations for shared components: dialogs, flag-a-line control, media (T14).
import type { PhraseGroup } from "./types";

export const shared: PhraseGroup = {
  fi: {
    // Consent notice
    "Before you start": "Ennen kuin aloitat",
    "Welcome to 4SiM, {name}": "Tervetuloa 4SiM:iin, {name}",
    "Please read how 4SiM works and what happens with your data. It takes about a minute.":
      "Lue, miten 4SiM toimii ja mitä tiedoillesi tapahtuu. Siihen menee noin minuutti.",
    "You talk to AI characters": "Keskustelet tekoälyhahmojen kanssa",
    "The people in each simulation are AI characters, not real people. They can be wrong. They never decide your result.":
      "Simulaatioiden henkilöt ovat tekoälyhahmoja, eivät oikeita ihmisiä. He voivat erehtyä. He eivät koskaan päätä tulostasi.",
    "How your work is marked": "Miten työsi arvioidaan",
    "Decisions are scored by fixed rules. Written answers get a suggested mark from an AI assessor, which your trainer checks and can change. Your trainer approves the final result.":
      "Päätökset pisteytetään kiinteillä säännöillä. Kirjallisiin vastauksiin tekoälyarvioija ehdottaa arvosanaa, jonka kouluttajasi tarkistaa ja voi muuttaa. Kouluttajasi hyväksyy lopullisen tuloksen.",
    "What we keep": "Mitä säilytämme",
    "Your name, email, the choices you make, your written answers, the chat with characters, times and scores. Text you type is sent to the AI provider to create replies and suggested marks; it is not used to train their models on the paid service.":
      "Nimesi, sähköpostisi, tekemäsi valinnat, kirjalliset vastauksesi, keskustelut hahmojen kanssa, ajat ja pisteet. Kirjoittamasi teksti lähetetään tekoälypalvelun tarjoajalle vastausten ja arvosanaehdotusten luomiseksi; maksullisessa palvelussa sitä ei käytetä niiden mallien kouluttamiseen.",
    "Who can see it": "Kuka voi nähdä sen",
    "You, and the trainers and admins of your course. Researchers only see results under a code, never your name, and only if you allow research use below. Every time someone opens, marks, exports or deletes your results, it is logged and you can see it on My data.":
      "Sinä sekä kurssisi kouluttajat ja ylläpitäjät. Tutkijat näkevät tulokset vain koodin alla, eivät koskaan nimeäsi, ja vain jos sallit tutkimuskäytön alla. Aina kun joku avaa, arvioi, vie tai poistaa tuloksiasi, siitä jää loki, jonka näet Omat tiedot -sivulla.",
    "Your rights": "Oikeutesi",
    "You can download your data, delete your results and withdraw research use at any time on the My data page. Withdrawing does not affect your training.":
      "Voit milloin tahansa ladata tietosi, poistaa tuloksesi ja perua tutkimuskäytön Omat tiedot -sivulla. Peruminen ei vaikuta koulutukseesi.",
    "I have read this notice and agree to use 4SiM as described.":
      "Olen lukenut tämän ilmoituksen ja suostun käyttämään 4SiM:ää kuvatulla tavalla.",
    "My results may be used, under a code and without my name, for the 4SiM research project (Erasmus+). Optional, and I can withdraw at any time.":
      "Tuloksiani saa käyttää koodin alla ja ilman nimeäni 4SiM-tutkimushankkeessa (Erasmus+). Vapaaehtoinen, ja voin perua sen milloin tahansa.",
    "Agree and continue": "Hyväksy ja jatka",
    "Decline and sign out": "Kieltäydy ja kirjaudu ulos",
    "Notice version {v}": "Ilmoituksen versio {v}",
    Required: "Pakollinen",
    "Reported: {reason}": "Ilmoitettu: {reason}",
    "checked by trainer": "kouluttaja tarkisti",
    "Report a problem with this line": "Ilmoita ongelmasta tässä repliikissä",
    Report: "Ilmoita",
    "What is wrong with this line?": "Mikä tässä repliikissä on vialla?",
    "Wrong or made-up information": "Väärää tai keksittyä tietoa",
    "Out of character": "Ei sovi hahmolle",
    "Unsafe advice": "Vaarallinen neuvo",
    "Rude or inappropriate": "Epäkohtelias tai asiaton",
    "Something else": "Jokin muu",
    "Optional: what should it have said?":
      "Valinnainen: mitä sen olisi pitänyt sanoa?",
    "Note for the trainer": "Huomio kouluttajalle",
    "Send to trainer": "Lähetä kouluttajalle",
    Cancel: "Peruuta",
    Close: "Sulje",
    Video: "Video",
    "Nothing to act on there. Look again.":
      "Siinä ei ole mitään tehtävää. Katso uudelleen.",
    // Dialogs
    OK: "OK",
    Save: "Tallenna",
    Confirm: "Vahvista",
    Delete: "Poista",
    "Sign out?": "Kirjaudutaanko ulos?",
    "Your progress is saved. You can sign in again any time.":
      "Edistymisesi on tallennettu. Voit kirjautua takaisin sisään milloin tahansa.",
    "At least {n} characters ({m} so far).":
      "Vähintään {n} merkkiä ({m} tähän mennessä).",
    "Looks good.": "Näyttää hyvältä.",
  },
  el: {
    // Consent notice
    "Before you start": "Πριν ξεκινήσετε",
    "Welcome to 4SiM, {name}": "Καλώς ήρθατε στο 4SiM, {name}",
    "Please read how 4SiM works and what happens with your data. It takes about a minute.":
      "Διαβάστε πώς λειτουργεί το 4SiM και τι γίνεται με τα δεδομένα σας. Χρειάζεται περίπου ένα λεπτό.",
    "You talk to AI characters": "Μιλάτε με χαρακτήρες ΤΝ",
    "The people in each simulation are AI characters, not real people. They can be wrong. They never decide your result.":
      "Τα πρόσωπα σε κάθε προσομοίωση είναι χαρακτήρες ΤΝ, όχι πραγματικοί άνθρωποι. Μπορεί να κάνουν λάθη. Δεν αποφασίζουν ποτέ για το αποτέλεσμά σας.",
    "How your work is marked": "Πώς αξιολογείται η εργασία σας",
    "Decisions are scored by fixed rules. Written answers get a suggested mark from an AI assessor, which your trainer checks and can change. Your trainer approves the final result.":
      "Οι αποφάσεις βαθμολογούνται με σταθερούς κανόνες. Για τις γραπτές απαντήσεις ένας αξιολογητής ΤΝ προτείνει βαθμό, τον οποίο ο εκπαιδευτής σας ελέγχει και μπορεί να αλλάξει. Ο εκπαιδευτής σας εγκρίνει το τελικό αποτέλεσμα.",
    "What we keep": "Τι κρατάμε",
    "Your name, email, the choices you make, your written answers, the chat with characters, times and scores. Text you type is sent to the AI provider to create replies and suggested marks; it is not used to train their models on the paid service.":
      "Το όνομά σας, το email σας, τις επιλογές σας, τις γραπτές απαντήσεις σας, τη συνομιλία με τους χαρακτήρες, χρόνους και βαθμολογίες. Το κείμενο που πληκτρολογείτε αποστέλλεται στον πάροχο ΤΝ για να δημιουργηθούν απαντήσεις και προτεινόμενοι βαθμοί· στην επί πληρωμή υπηρεσία δεν χρησιμοποιείται για την εκπαίδευση των μοντέλων του.",
    "Who can see it": "Ποιος μπορεί να τα δει",
    "You, and the trainers and admins of your course. Researchers only see results under a code, never your name, and only if you allow research use below. Every time someone opens, marks, exports or deletes your results, it is logged and you can see it on My data.":
      "Εσείς και οι εκπαιδευτές και διαχειριστές του μαθήματός σας. Οι ερευνητές βλέπουν αποτελέσματα μόνο με κωδικό, ποτέ το όνομά σας, και μόνο αν επιτρέψετε την ερευνητική χρήση παρακάτω. Κάθε φορά που κάποιος ανοίγει, βαθμολογεί, εξάγει ή διαγράφει τα αποτελέσματά σας, καταγράφεται και μπορείτε να το δείτε στα Δεδομένα μου.",
    "Your rights": "Τα δικαιώματά σας",
    "You can download your data, delete your results and withdraw research use at any time on the My data page. Withdrawing does not affect your training.":
      "Μπορείτε οποιαδήποτε στιγμή να κατεβάσετε τα δεδομένα σας, να διαγράψετε τα αποτελέσματά σας και να ανακαλέσετε την ερευνητική χρήση στη σελίδα Δεδομένα μου. Η ανάκληση δεν επηρεάζει την εκπαίδευσή σας.",
    "I have read this notice and agree to use 4SiM as described.":
      "Διάβασα αυτή την ενημέρωση και συμφωνώ να χρησιμοποιώ το 4SiM όπως περιγράφεται.",
    "My results may be used, under a code and without my name, for the 4SiM research project (Erasmus+). Optional, and I can withdraw at any time.":
      "Τα αποτελέσματά μου μπορούν να χρησιμοποιηθούν, με κωδικό και χωρίς το όνομά μου, για το ερευνητικό έργο 4SiM (Erasmus+). Προαιρετικό, και μπορώ να το ανακαλέσω οποιαδήποτε στιγμή.",
    "Agree and continue": "Συμφωνώ και συνεχίζω",
    "Decline and sign out": "Αρνούμαι και αποσυνδέομαι",
    "Notice version {v}": "Έκδοση ενημέρωσης {v}",
    Required: "Υποχρεωτικό",
    "Reported: {reason}": "Αναφέρθηκε: {reason}",
    "checked by trainer": "ελέγχθηκε από τον εκπαιδευτή",
    "Report a problem with this line": "Αναφορά προβλήματος σε αυτή τη φράση",
    Report: "Αναφορά",
    "What is wrong with this line?": "Τι δεν πάει καλά με αυτή τη φράση;",
    "Wrong or made-up information": "Λανθασμένη ή επινοημένη πληροφορία",
    "Out of character": "Δεν ταιριάζει στον χαρακτήρα",
    "Unsafe advice": "Μη ασφαλής συμβουλή",
    "Rude or inappropriate": "Αγενές ή ακατάλληλο",
    "Something else": "Κάτι άλλο",
    "Optional: what should it have said?": "Προαιρετικά: τι θα έπρεπε να πει;",
    "Note for the trainer": "Σημείωση για τον εκπαιδευτή",
    "Send to trainer": "Αποστολή στον εκπαιδευτή",
    Cancel: "Ακύρωση",
    Close: "Κλείσιμο",
    Video: "Βίντεο",
    "Nothing to act on there. Look again.":
      "Δεν υπάρχει κάτι να κάνετε εκεί. Κοιτάξτε ξανά.",
    // Dialogs
    OK: "OK",
    Save: "Αποθήκευση",
    Confirm: "Επιβεβαίωση",
    Delete: "Διαγραφή",
    "Sign out?": "Αποσύνδεση;",
    "Your progress is saved. You can sign in again any time.":
      "Η πρόοδός σας έχει αποθηκευτεί. Μπορείτε να συνδεθείτε ξανά οποιαδήποτε στιγμή.",
    "At least {n} characters ({m} so far).":
      "Τουλάχιστον {n} χαρακτήρες ({m} μέχρι στιγμής).",
    "Looks good.": "Όλα καλά.",
  },
  it: {
    // Consent notice
    "Before you start": "Prima di iniziare",
    "Welcome to 4SiM, {name}": "Benvenuto in 4SiM, {name}",
    "Please read how 4SiM works and what happens with your data. It takes about a minute.":
      "Leggi come funziona 4SiM e cosa succede ai tuoi dati. Ci vuole circa un minuto.",
    "You talk to AI characters": "Parli con personaggi IA",
    "The people in each simulation are AI characters, not real people. They can be wrong. They never decide your result.":
      "Le persone in ogni simulazione sono personaggi IA, non persone reali. Possono sbagliare. Non decidono mai il tuo risultato.",
    "How your work is marked": "Come viene valutato il tuo lavoro",
    "Decisions are scored by fixed rules. Written answers get a suggested mark from an AI assessor, which your trainer checks and can change. Your trainer approves the final result.":
      "Le decisioni sono valutate con regole fisse. Per le risposte scritte un valutatore IA suggerisce un voto, che il tuo formatore controlla e può modificare. Il tuo formatore approva il risultato finale.",
    "What we keep": "Cosa conserviamo",
    "Your name, email, the choices you make, your written answers, the chat with characters, times and scores. Text you type is sent to the AI provider to create replies and suggested marks; it is not used to train their models on the paid service.":
      "Il tuo nome, la tua email, le scelte che fai, le tue risposte scritte, la chat con i personaggi, i tempi e i punteggi. Il testo che scrivi viene inviato al fornitore IA per creare risposte e voti suggeriti; nel servizio a pagamento non viene usato per addestrare i suoi modelli.",
    "Who can see it": "Chi può vederli",
    "You, and the trainers and admins of your course. Researchers only see results under a code, never your name, and only if you allow research use below. Every time someone opens, marks, exports or deletes your results, it is logged and you can see it on My data.":
      "Tu e i formatori e gli amministratori del tuo corso. I ricercatori vedono i risultati solo sotto un codice, mai il tuo nome, e solo se consenti l'uso per la ricerca qui sotto. Ogni volta che qualcuno apre, valuta, esporta o elimina i tuoi risultati, viene registrato e puoi vederlo in I miei dati.",
    "Your rights": "I tuoi diritti",
    "You can download your data, delete your results and withdraw research use at any time on the My data page. Withdrawing does not affect your training.":
      "Puoi scaricare i tuoi dati, eliminare i tuoi risultati e revocare l'uso per la ricerca in qualsiasi momento nella pagina I miei dati. La revoca non influisce sulla tua formazione.",
    "I have read this notice and agree to use 4SiM as described.":
      "Ho letto questa informativa e accetto di usare 4SiM come descritto.",
    "My results may be used, under a code and without my name, for the 4SiM research project (Erasmus+). Optional, and I can withdraw at any time.":
      "I miei risultati possono essere usati, sotto un codice e senza il mio nome, per il progetto di ricerca 4SiM (Erasmus+). Facoltativo, e posso revocarlo in qualsiasi momento.",
    "Agree and continue": "Accetta e continua",
    "Decline and sign out": "Rifiuta ed esci",
    "Notice version {v}": "Versione dell'informativa {v}",
    Required: "Obbligatorio",
    "Reported: {reason}": "Segnalato: {reason}",
    "checked by trainer": "verificato dal formatore",
    "Report a problem with this line": "Segnala un problema con questa battuta",
    Report: "Segnala",
    "What is wrong with this line?": "Cosa c'è che non va in questa battuta?",
    "Wrong or made-up information": "Informazione errata o inventata",
    "Out of character": "Fuori dal personaggio",
    "Unsafe advice": "Consiglio non sicuro",
    "Rude or inappropriate": "Scortese o inappropriato",
    "Something else": "Altro",
    "Optional: what should it have said?":
      "Facoltativo: cosa avrebbe dovuto dire?",
    "Note for the trainer": "Nota per il formatore",
    "Send to trainer": "Invia al formatore",
    Cancel: "Annulla",
    Close: "Chiudi",
    Video: "Video",
    "Nothing to act on there. Look again.":
      "Lì non c'è niente da fare. Guarda di nuovo.",
    // Dialogs
    OK: "OK",
    Save: "Salva",
    Confirm: "Conferma",
    Delete: "Elimina",
    "Sign out?": "Vuoi uscire?",
    "Your progress is saved. You can sign in again any time.":
      "I tuoi progressi sono salvati. Puoi accedere di nuovo in qualsiasi momento.",
    "At least {n} characters ({m} so far).":
      "Almeno {n} caratteri ({m} finora).",
    "Looks good.": "Va bene così.",
  },
  sr: {
    // Consent notice
    "Before you start": "Pre nego što počnete",
    "Welcome to 4SiM, {name}": "Dobro došli u 4SiM, {name}",
    "Please read how 4SiM works and what happens with your data. It takes about a minute.":
      "Pročitajte kako 4SiM radi i šta se dešava sa vašim podacima. Potrebno je oko minut.",
    "You talk to AI characters": "Razgovarate sa AI likovima",
    "The people in each simulation are AI characters, not real people. They can be wrong. They never decide your result.":
      "Osobe u svakoj simulaciji su AI likovi, a ne stvarni ljudi. Mogu da pogreše. Nikada ne odlučuju o vašem rezultatu.",
    "How your work is marked": "Kako se ocenjuje vaš rad",
    "Decisions are scored by fixed rules. Written answers get a suggested mark from an AI assessor, which your trainer checks and can change. Your trainer approves the final result.":
      "Odluke se boduju po fiksnim pravilima. Za pisane odgovore AI ocenjivač predlaže ocenu, koju vaš trener proverava i može da promeni. Vaš trener odobrava konačni rezultat.",
    "What we keep": "Šta čuvamo",
    "Your name, email, the choices you make, your written answers, the chat with characters, times and scores. Text you type is sent to the AI provider to create replies and suggested marks; it is not used to train their models on the paid service.":
      "Vaše ime, e-poštu, izbore koje napravite, pisane odgovore, razgovor sa likovima, vremena i bodove. Tekst koji unesete šalje se AI provajderu radi kreiranja odgovora i predloženih ocena; u plaćenoj usluzi ne koristi se za treniranje njegovih modela.",
    "Who can see it": "Ko može da ih vidi",
    "You, and the trainers and admins of your course. Researchers only see results under a code, never your name, and only if you allow research use below. Every time someone opens, marks, exports or deletes your results, it is logged and you can see it on My data.":
      "Vi, kao i treneri i administratori vašeg kursa. Istraživači vide rezultate samo pod šifrom, nikada vaše ime, i samo ako ispod dozvolite upotrebu u istraživanju. Svaki put kada neko otvori, oceni, izveze ili obriše vaše rezultate, to se beleži i možete to videti na stranici Moji podaci.",
    "Your rights": "Vaša prava",
    "You can download your data, delete your results and withdraw research use at any time on the My data page. Withdrawing does not affect your training.":
      "U bilo kom trenutku na stranici Moji podaci možete preuzeti svoje podatke, obrisati rezultate i povući saglasnost za istraživanje. Povlačenje ne utiče na vašu obuku.",
    "I have read this notice and agree to use 4SiM as described.":
      "Pročitao/la sam ovo obaveštenje i saglasan/na sam da koristim 4SiM kako je opisano.",
    "My results may be used, under a code and without my name, for the 4SiM research project (Erasmus+). Optional, and I can withdraw at any time.":
      "Moji rezultati mogu da se koriste, pod šifrom i bez mog imena, za istraživački projekat 4SiM (Erasmus+). Neobavezno, i mogu da povučem saglasnost u bilo kom trenutku.",
    "Agree and continue": "Prihvati i nastavi",
    "Decline and sign out": "Odbij i odjavi se",
    "Notice version {v}": "Verzija obaveštenja {v}",
    Required: "Obavezno",
    "Reported: {reason}": "Prijavljeno: {reason}",
    "checked by trainer": "proverio trener",
    "Report a problem with this line": "Prijavite problem sa ovom replikom",
    Report: "Prijavi",
    "What is wrong with this line?": "Šta nije u redu sa ovom replikom?",
    "Wrong or made-up information": "Pogrešna ili izmišljena informacija",
    "Out of character": "Ne odgovara liku",
    "Unsafe advice": "Nebezbedan savet",
    "Rude or inappropriate": "Nepristojno ili neprikladno",
    "Something else": "Nešto drugo",
    "Optional: what should it have said?": "Opciono: šta je trebalo da kaže?",
    "Note for the trainer": "Napomena za trenera",
    "Send to trainer": "Pošalji treneru",
    Cancel: "Otkaži",
    Close: "Zatvori",
    Video: "Video",
    "Nothing to act on there. Look again.":
      "Tu nema ničega za akciju. Pogledajte ponovo.",
    // Dialogs
    OK: "U redu",
    Save: "Sačuvaj",
    Confirm: "Potvrdi",
    Delete: "Obriši",
    "Sign out?": "Odjaviti se?",
    "Your progress is saved. You can sign in again any time.":
      "Vaš napredak je sačuvan. Možete se ponovo prijaviti u bilo kom trenutku.",
    "At least {n} characters ({m} so far).":
      "Najmanje {n} znakova ({m} do sada).",
    "Looks good.": "Izgleda dobro.",
  },
  pt: {
    // Consent notice
    "Before you start": "Antes de começar",
    "Welcome to 4SiM, {name}": "Bem-vindo ao 4SiM, {name}",
    "Please read how 4SiM works and what happens with your data. It takes about a minute.":
      "Leia como funciona o 4SiM e o que acontece aos seus dados. Demora cerca de um minuto.",
    "You talk to AI characters": "Fala com personagens de IA",
    "The people in each simulation are AI characters, not real people. They can be wrong. They never decide your result.":
      "As pessoas em cada simulação são personagens de IA, não pessoas reais. Podem enganar-se. Nunca decidem o seu resultado.",
    "How your work is marked": "Como o seu trabalho é avaliado",
    "Decisions are scored by fixed rules. Written answers get a suggested mark from an AI assessor, which your trainer checks and can change. Your trainer approves the final result.":
      "As decisões são pontuadas segundo regras fixas. As respostas escritas recebem uma nota sugerida por um avaliador de IA, que o seu formador verifica e pode alterar. O seu formador aprova o resultado final.",
    "What we keep": "O que guardamos",
    "Your name, email, the choices you make, your written answers, the chat with characters, times and scores. Text you type is sent to the AI provider to create replies and suggested marks; it is not used to train their models on the paid service.":
      "O seu nome, o seu email, as escolhas que faz, as suas respostas escritas, a conversa com as personagens, tempos e pontuações. O texto que escreve é enviado ao fornecedor de IA para criar respostas e notas sugeridas; no serviço pago, não é utilizado para treinar os modelos do fornecedor.",
    "Who can see it": "Quem pode ver",
    "You, and the trainers and admins of your course. Researchers only see results under a code, never your name, and only if you allow research use below. Every time someone opens, marks, exports or deletes your results, it is logged and you can see it on My data.":
      "O próprio, bem como os formadores e administradores do seu curso. Os investigadores só veem resultados sob um código, nunca o seu nome, e apenas se autorizar a utilização para investigação abaixo. Sempre que alguém abre, avalia, exporta ou elimina os seus resultados, isso fica registado e pode consultá-lo em Os meus dados.",
    "Your rights": "Os seus direitos",
    "You can download your data, delete your results and withdraw research use at any time on the My data page. Withdrawing does not affect your training.":
      "Pode transferir os seus dados, eliminar os seus resultados e retirar a autorização para investigação a qualquer momento na página Os meus dados. A retirada não afeta a sua formação.",
    "I have read this notice and agree to use 4SiM as described.":
      "Li este aviso e aceito utilizar o 4SiM conforme descrito.",
    "My results may be used, under a code and without my name, for the 4SiM research project (Erasmus+). Optional, and I can withdraw at any time.":
      "Os meus resultados podem ser utilizados, sob um código e sem o meu nome, no projeto de investigação 4SiM (Erasmus+). Opcional, e posso retirar a autorização a qualquer momento.",
    "Agree and continue": "Aceitar e continuar",
    "Decline and sign out": "Recusar e terminar sessão",
    "Notice version {v}": "Versão do aviso {v}",
    Required: "Obrigatório",
    "Reported: {reason}": "Comunicado: {reason}",
    "checked by trainer": "verificado pelo formador",
    "Report a problem with this line": "Comunicar um problema com esta fala",
    Report: "Comunicar",
    "What is wrong with this line?": "O que está errado nesta fala?",
    "Wrong or made-up information": "Informação errada ou inventada",
    "Out of character": "Não condiz com a personagem",
    "Unsafe advice": "Conselho inseguro",
    "Rude or inappropriate": "Indelicado ou inadequado",
    "Something else": "Outro motivo",
    "Optional: what should it have said?": "Opcional: o que deveria ter dito?",
    "Note for the trainer": "Nota para o formador",
    "Send to trainer": "Enviar ao formador",
    Cancel: "Cancelar",
    Close: "Fechar",
    Video: "Vídeo",
    "Nothing to act on there. Look again.":
      "Não há nada a fazer aí. Observe novamente.",
    // Dialogs
    OK: "OK",
    Save: "Guardar",
    Confirm: "Confirmar",
    Delete: "Eliminar",
    "Sign out?": "Terminar sessão?",
    "Your progress is saved. You can sign in again any time.":
      "O seu progresso está guardado. Pode iniciar sessão novamente a qualquer momento.",
    "At least {n} characters ({m} so far).":
      "Pelo menos {n} caracteres ({m} até agora).",
    "Looks good.": "Tudo certo.",
  },
};
