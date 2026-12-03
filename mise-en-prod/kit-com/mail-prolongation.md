# Mail de relance — prolongation de la période de test d'une semaine (v4)

> **Contexte** : la période de test lancée le 27/11 devait finir le 04/12/2026.
> **Prolongée d'une semaine → nouvelle fin : jeudi 11/12/2026** (motif : trop peu de
> temps pour tester). Nettoyage des données de test *après* le 11/12.
>
> **Canal d'envoi** : connecteur Gmail — **brouillon uniquement**, envoi sur GO
> explicite de Sébastien (mêmes règles que le mail de lancement).
> **Style** : identique au mail de lancement v3 (vert #2e5d3a, encadrés, CTA unique,
> préheader, aucune image, « je » — « j'ai créé » reste vrai).
>
> **Destinataires (les 9 membres du CS, identiques au lancement) :**
> sebastien.paletti@gmail.com, olivier.blauvac@gmail.com, yves.brunel0073@orange.fr,
> prele.collas@laposte.net, nathalie.delavallee9@gmail.com, davidgomez1143@gmail.com,
> soniallorca75@gmail.com, julien.debastiani@erilia.fr, yohkun@gmail.com
>
> **Objet :** La Pinède de Notre-Dame — période de test prolongée jusqu'au jeudi 11/12 (+ vos retours, formulaire joint)
>
> **Pièce jointe :** `formulaire-retours.html` (petit formulaire autonome, mêmes
> couleurs que le mail ; « Envoyer » ouvre un mail pré-rempli chez Sébastien — les
> retours arrivent directement dans sa boîte Gmail). Le mail liste aussi les 4
> questions en fallback (réponse directe au mail possible).
>
> **Brouillon Gmail v4 :** `r-8118248360128539120` (à remplacer après création)

---

## Version texte brut

Bonjour à toutes et à tous,

Merci à celles et ceux qui ont déjà testé l'outil ! Beaucoup m'ont dit manquer de temps : **je prolonge donc la période de test d'une semaine, jusqu'au jeudi 11/12/2026**.

Jusqu'au 11/12, rien ne change : https://copro-pinede-gardanne.fr — votre compte, vos lots, les tickets de test et l'aide « ? » sont toujours en ligne.

**Vos retours comptent vraiment.** J'ai joint à ce mail un petit formulaire (`formulaire-retours.html` : ouvrez-le dans votre navigateur, remplissez, cliquez « Envoyer mes retours par mail » — vos réponses m'arrivent directement par mail). Vous pouvez aussi répondre directement à ce mail en répondant aux 4 questions :

1. L'outil vous est-il utile ? (oui / plutôt oui / plutôt non / non)
2. Avez-vous pu tester l'outil ? (oui, plusieurs fois / oui, une fois / non, pas eu le temps)
3. Ce qui manque ou n'est pas clair ?
4. Une suggestion ?

**Je reste disponible pour vous aider en personne** : sebastien.paletti@gmail.com ou 06 78 97 59 28 — n'hésitez pas, même pour une démo de 10 minutes à la demande.

Après le 11/12, je nettoie les données de test : vous pourrez ensuite jouer librement avec l'outil, sans risque.

Transparence : l'intelligence artificielle (IA) a été largement utilisée pour créer cette application, sa documentation et ces mails.

Merci d'avance pour votre temps et vos retours !

Bien cordialement,

**Sébastien PALETTI**
Membre du conseil syndical — Copropriétaire (villa 10)
Copropriété « La Pinède de Notre-Dame », Gardanne

---
Pièce jointe : `formulaire-retours.html` — petit formulaire de retours (s'ouvre dans un navigateur, envoi par mail).

---

## Version HTML (champ `htmlBody` du brouillon Gmail)

```html
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>La Pinède de Notre-Dame — période de test prolongée jusqu'au 11/12</title>
</head>
<body style="margin:0;padding:0;background:#f4f6f4;font-family:-apple-system,'Segoe UI',Arial,Helvetica,sans-serif;color:#26332a;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">Prolongation d'une semaine, jusqu'au jeudi 11/12 · vos retours comptent · formulaire joint · https://copro-pinede-gardanne.fr</div>
  <div style="max-width:640px;margin:0 auto;background:#ffffff;">
    <div style="background:#2e5d3a;color:#ffffff;padding:28px 32px;">
      <div style="font-size:13px;letter-spacing:2px;text-transform:uppercase;opacity:.9;">Copropriété « La Pinède de Notre-Dame » — Gardanne</div>
      <div style="font-size:26px;font-weight:bold;margin-top:6px;line-height:1.3;">On prolonge la période de test d'une semaine !</div>
      <div style="font-size:15px;margin-top:8px;opacity:.95;">Jusqu'au jeudi 11/12 · vos retours comptent vraiment · formulaire joint</div>
    </div>
    <div style="padding:28px 32px;">
      <p style="font-size:16px;line-height:1.6;">Bonjour à toutes et à tous,</p>
      <p style="font-size:16px;line-height:1.6;">Merci à celles et ceux qui ont déjà testé l'outil ! Beaucoup m'ont dit manquer de temps : <strong>je prolonge donc la période de test d'une semaine, jusqu'au jeudi 11/12/2026</strong>.</p>
      <div style="text-align:center;margin:24px 0;">
        <a href="https://copro-pinede-gardanne.fr" style="display:inline-block;background:#2e5d3a;color:#ffffff;text-decoration:none;font-size:18px;font-weight:bold;padding:14px 28px;border-radius:8px;">https://copro-pinede-gardanne.fr</a>
      </div>
      <p style="font-size:16px;line-height:1.6;">Jusqu'au 11/12, rien ne change : votre compte, vos lots, les tickets de test et l'aide « ? » sont toujours en ligne.</p>

      <div style="background:#eef5ef;border:1px solid #cfe3d2;border-left:5px solid #2e5d3a;border-radius:8px;padding:18px 22px;margin:24px 0;">
        <div style="font-size:17px;font-weight:bold;color:#2e5d3a;margin-bottom:10px;">📝 Vos retours comptent vraiment</div>
        <p style="font-size:15px;line-height:1.6;margin:0 0 10px;">J'ai joint à ce mail un <strong>petit formulaire</strong> (<code>formulaire-retours.html</code>) : ouvrez-le dans votre navigateur, remplissez, cliquez <strong>« Envoyer mes retours par mail »</strong> — vos réponses m'arrivent directement par mail.</p>
        <p style="font-size:15px;line-height:1.6;margin:0;">Vous pouvez aussi <strong>répondre directement à ce mail</strong> en répondant aux 4 questions :</p>
        <ol style="font-size:15px;line-height:1.7;margin:8px 0 0;padding-left:20px;">
          <li>L'outil vous est-il utile ? (oui / plutôt oui / plutôt non / non)</li>
          <li>Avez-vous pu tester l'outil ? (oui, plusieurs fois / oui, une fois / non, pas eu le temps)</li>
          <li>Ce qui manque ou n'est pas clair ?</li>
          <li>Une suggestion ?</li>
        </ol>
      </div>

      <div style="background:#eef2fb;border:1px solid #ccd6f0;border-left:5px solid #4a6fd4;border-radius:8px;padding:18px 22px;margin:24px 0;">
        <div style="font-size:17px;font-weight:bold;color:#3a55a8;margin-bottom:8px;">📞 Je reste disponible pour vous aider en personne</div>
        <p style="font-size:15px;line-height:1.6;margin:0;">📧 <strong>sebastien.paletti@gmail.com</strong> &nbsp;·&nbsp; 📞 <strong>06 78 97 59 28</strong> — n'hésitez pas, même pour une démo de 10 minutes à la demande.<br>
        <span style="font-size:13px;color:#3a55a8;">Transparence : l'intelligence artificielle (IA) a été largement utilisée pour créer cette application, sa documentation et ces mails.</span></p>
      </div>

      <div style="background:#fdf6e3;border:1px solid #f0dfae;border-left:5px solid #a8821a;border-radius:8px;padding:18px 22px;margin:24px 0;">
        <div style="font-size:17px;font-weight:bold;color:#7a5f14;margin-bottom:8px;">🧹 Et après le 11/12 ?</div>
        <p style="font-size:15px;line-height:1.6;margin:0;">Je nettoie les données de test : vous pourrez ensuite <strong>jouer librement avec l'outil, sans risque</strong>.</p>
      </div>

      <p style="font-size:16px;line-height:1.6;">Merci d'avance pour votre temps et vos retours !</p>
      <p style="font-size:16px;line-height:1.5;margin-bottom:0;">Bien cordialement,</p>
      <p style="font-size:16px;line-height:1.5;margin-top:6px;">
        <strong>Sébastien PALETTI</strong><br>
        <span style="color:#5a6b5e;">Membre du conseil syndical — Copropriétaire (villa 10)<br>
        Copropriété « La Pinède de Notre-Dame », Gardanne</span>
      </p>
    </div>
    <div style="background:#f4f6f4;color:#5f6b62;font-size:12px;padding:14px 32px;line-height:1.5;">
      Pièce jointe : <code>formulaire-retours.html</code> — petit formulaire de retours (s'ouvre dans un navigateur, envoi par mail).
    </div>
  </div>
</body>
</html>
```

---

## Le formulaire joint (`formulaire-retours.html`)

- Fichier HTML **autonome** (CSS inline, ~4 Ko), mêmes couleurs que le mail (vert #2e5d3a).
- Champs : nom + email (facultatifs), Q1 « L'outil vous est-il utile ? » (4 radios, requis),
  Q2 « Avez-vous pu tester ? » (3 radios, requis), Q3 « Ce qui manque / pas clair »,
  Q4 « Une suggestion » (textareas).
- Bouton **« Envoyer mes retours par mail »** → ouvre `mailto:sebastien.paletti@gmail.com`
  avec objet « Retours outil copro — La Pinède de Notre-Dame » et corps pré-rempli :
  **les retours arrivent directement dans la boîte Gmail de Sébastien**.
- Fallback sans JS/messagerie : lien mailto + « répondre directement au mail de lancement ».

## Check-list de conformité

- [x] Brouillon Gmail uniquement — envoi sur GO explicite ultérieur
- [x] Mêmes 9 destinataires que le lancement
- [x] Prolongation d'une semaine annoncée (nouvelle fin : jeudi 11/12/2026), motif « pas assez de temps pour tester »
- [x] Même style que la v3 (couleurs, encadrés, CTA unique, préheader, « je », pas de sapin)
- [x] Dispo rappelée : sebastien.paletti@gmail.com / 06 78 97 59 28 (+ démo 10 min)
- [x] Petit formulaire joint (`formulaire-retours.html`) + 4 questions en fallback dans le mail
- [x] Rappel nettoyage des données de test après le 11/12 → jouer librement
- [x] Transparence IA maintenue (« …et ces mails »)
- [x] Signature Sébastien PALETTI
