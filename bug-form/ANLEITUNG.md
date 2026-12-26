# Fehlerformular → Telegram einrichten

Das Formular auf der Webseite schickt die Meldung an einen kleinen Cloudflare Worker. Der Worker kennt den geheimen Bot-Schlüssel und leitet die Meldung als Telegram-Nachricht an dich weiter. Der Schlüssel steht so nie öffentlich auf der Seite.

Kosten: keine. Der kostenlose Workers-Tarif erlaubt 100.000 Aufrufe pro Tag.

Die Menüpunkte bei Telegram und Cloudflare können leicht anders heißen, als sie hier stehen. Der Ablauf bleibt gleich.

## 1. Telegram-Bot anlegen (5 Minuten)

1. Schreib in Telegram an **@BotFather** (blauer Haken) und sende `/newbot`.
2. Gib einen Namen ein, z. B. `Dämon Bugs`, dann einen Benutzernamen, der auf `bot` endet, z. B. `daemon_bugs_bot`.
3. BotFather schickt dir einen **Token** (sieht aus wie `123456789:AA...`). Den behältst du für dich.
4. Öffne deinen neuen Bot und schick ihm irgendeine Nachricht, z. B. `hallo`.
5. Öffne im Browser `https://api.telegram.org/bot<TOKEN>/getUpdates`, wobei du `<TOKEN>` durch deinen Token ersetzt. Such dort `"chat":{"id":`. Die Zahl dahinter ist deine **Chat-ID**.

## 2. Worker bei Cloudflare anlegen (10 Minuten)

1. Erstell ein kostenloses Konto auf cloudflare.com.
2. Wähle **Workers & Pages** → **Create** → **Worker** (Vorlage „Hello World“), nenne ihn z. B. `daemon-bugs` und klicke auf **Deploy**.
3. Klicke auf **Edit code**. Ersetz den ganzen Code durch den Inhalt von `worker.js` aus diesem Ordner und klicke wieder auf **Deploy**.
4. Unter **Settings → Variables and Secrets** legst du drei Einträge an:
   - `BOT_TOKEN`: Typ **Secret**, Wert = dein Token aus Schritt 1.3
   - `CHAT_ID`: Typ Text, Wert = deine Chat-ID aus Schritt 1.5
   - `ALLOWED_ORIGIN`: Typ Text, Wert = `https://lucase91.github.io` (die Adresse deiner GitHub-Seite, klein geschrieben und ohne `/` am Ende)
5. Kopier die Adresse des Workers, etwa `https://daemon-bugs.<dein-name>.workers.dev`.

## 3. Formular einschalten

Trag in `docs/index.html` ganz unten die Adresse ein (bereits eingetragen: `https://daemon-bugs.lucas-schaefer01.workers.dev`):

```js
const BUG_ENDPOINT = "https://daemon-bugs.<dein-name>.workers.dev";
```

Danach fragt der 🐞-Knopf: **Kurzes Formular** oder **Auf GitHub**. Solange `BUG_ENDPOINT` leer ist, führt der Knopf direkt zu GitHub.

## 4. Testen

Öffne deine Seite, klicke auf 🐞, wähle das Formular und schick eine Testmeldung. Sie sollte nach wenigen Sekunden als Nachricht von deinem Bot in Telegram ankommen, mit normaler Push-Benachrichtigung.

## Anhänge (Fotos, Videos)

Im Formular kann man bis zu 3 Fotos oder kurze Videos anhängen, jedes höchstens 20 MB (etwa 20–30 Sekunden Handyvideo). Sie kommen in Telegram als Antwort direkt unter der Meldung an: Fotos bis 10 MB als Bild, Videos als abspielbares Video. Größere Bilder kommen als Datei. Die Grenzen gibt Telegram vor: Bots dürfen Fotos bis 10 MB und andere Dateien bis 50 MB schicken.

Dateien nimmt der Worker nur bis 15 Minuten nach einer echten Meldung an. Dafür bekommt das Formular ein „Ticket“, das niemand fälschen kann.

Die Grenze von 20 MB ist bewusst niedrig gewählt, damit Dateien sicher ankommen: weit unter Telegrams 50 MB und mit Luft für die 10 ms Rechenzeit im kostenlosen Cloudflare-Tarif. Sie steht an zwei Stellen: `MAX_FILE` in `worker.js` und `MAX` in `docs/index.html`. Wer sie ändert, muss beide anpassen.

## Schutz vor Spam

- Der Worker nimmt nur Meldungen von deiner Seite an (`ALLOWED_ORIGIN`).
- Ein verstecktes Feld fängt einfache Bots ab.
- Pro Absender ist höchstens eine Meldung alle 30 Sekunden möglich. Diese Sperre ist grob, weil Cloudflare mehrere Instanzen laufen lässt.
- Falls doch Spam kommt, kannst du den Worker in Cloudflare jederzeit abschalten. Oder du setzt `BUG_ENDPOINT` wieder leer, dann gibt es nur noch GitHub.

## Warum nicht WhatsApp?

WhatsApp erlaubt Nachrichten von Programmen nur über die WhatsApp Business API mit Meta-Konto und Freigabe. Das ist für ein Hobbyprojekt zu aufwendig. Telegram-Bots sind dagegen kostenlos und in fünf Minuten fertig.
