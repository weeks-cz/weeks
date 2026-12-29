/**
 * Programy z návodu. `ZAKLAD` je doslova řešení lekce „Noční světlo“ v učebně
 * (weeks-iot, `src/features/lessons/content/07-nocni-svetlo.ts`). Obě verze
 * prošly 29. 12. 2026 kontrolou lekce v učebně. Změní-li se lekce, změň i tohle.
 */
export const ZAKLAD = `int senzor = A0;
int led = 9;
int hranice = 400;

void setup() {
  pinMode(led, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int svetlo = analogRead(senzor);
  Serial.println(svetlo);

  if (svetlo < hranice) {
    digitalWrite(led, HIGH);
  } else {
    digitalWrite(led, LOW);
  }

  delay(200);
}`

export const DVE_HRANICE = `int senzor = A0;
int led = 9;
int tma = 350;
int den = 450;

void setup() {
  pinMode(led, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int svetlo = analogRead(senzor);
  Serial.println(svetlo);

  if (svetlo < tma) {
    digitalWrite(led, HIGH);
  } else if (svetlo > den) {
    digitalWrite(led, LOW);
  }

  delay(200);
}`
