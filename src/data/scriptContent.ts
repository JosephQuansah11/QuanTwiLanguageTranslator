export interface ParagraphBlock {
  id: string;
  kind: 'prose' | 'scripture' | 'quote';
  twi: string;
  original: string;
  attributionTwi?: string;
  attributionOriginal?: string;
  footnoteRef?: number;
}

export interface ScriptSection {
  id: string;
  index: string;
  navLabel: string;
  titleTwi: string;
  titleOriginal: string;
  blocks: ParagraphBlock[];
}

export interface FootnoteItem {
  number: number;
  citation: string;
}

export interface TranslatedDocument {
  detectedLanguage: string;
  titleTwi: string;
  titleOriginal: string;
  coverPrimaryTwi?: string;
  coverSecondaryTwi?: string;
  coverPrimaryOriginal?: string;
  coverSecondaryOriginal?: string;
  scriptureRef: string;
  sections: ScriptSection[];
  footnotes: FootnoteItem[];
}

export interface SpeechSegment {
  id: string;
  sectionId: string;
  label: string;
  text: string;
}

export const DEFAULT_SOURCE_TEXT = `Clip Title (YouTube title: What If the Road You Never Chose Is the Road God Walks With You?
Cover/Thumbnail Title: WHEN YOU HAVE TO START OVER / Where is God?
1.HOOK
How much of your life did you actually choose? Take a moment to think about it. You didn't choose when you were born, the family you were born into, or all the people who have crossed your path. Some of those encounters may have completely changed the course of your life without you ever planning them. We like to chart our own course, but much of our lives is shaped by circumstances we didn't choose. And sometimes, those circumstances take us in a direction we never would have imagined. How do we move forward on a road we never chose to take? That's a question faced by a young family we read about in the Gospel of Matthew.
2.THE BIBLICAL STORY:
We are in Bethlehem, nearly two thousand years ago. Jesus has been born, and wise men from the East have come to kneel before him and offer him precious gifts.But their visit has also caused quite a stir in Jerusalem. King Herod has heard that a new king has been born in Bethlehem. And Herod has no intention of sharing his throne with anyone.One night, while Joseph is sleeping, an angel appears to him in a dream:“Get up, take the child and his mother and escape to Egypt. Stay there until I tell you, for Herod is going to search for the child to kill him.”Imagine Joseph waking Mary in the middle of the night. They have to leave, and they have to leave now.Bethlehem is still wrapped in darkness as Mary and Joseph quietly make their way out of the village with their little boy. The familiar houses gradually disappear behind them. Ahead lies a long and uncertain journey through dry, rugged landscapes.They're heading towards a country with different customs and a different language, a land where their ancestors were once slaves.Where will they find shelter? How will they earn a living? What kind of life awaits them there?Meanwhile, back in Bethlehem, Herod's soldiers carry out his terrible orders. The town is filled with the cries of grieving families.Mary and Joseph are now refugees.They know where they have to go, but they have no idea how long they'll have to stay there. The angel has given them no return date, no detailed plan for their future. They have received the Son of God, but not a safe place to raise him.
3.THE SPIRITUAL PUNCHLINE
Their obedience did not spare them from suffering. It led them into exile. They had been entrusted with the greatest gift ever given, and yet they had to carry it as strangers in a land that was not their own. There is a particular weariness in having to begin again, and again, and again. We know something of that weariness. We fear losing what we have built. We fear that one more loss will finally break us. And so we cling to what is familiar, even when it is no longer safe. Henri Nouwen once wrote: “The new country is where you are called to go, and the only way to go there is naked and vulnerable.”[ Henri J. M. Nouwen, The Inner Voice of Love: A Journey Through Anguish to Freedom (Westminster: Crown Publishing Group, 2010), chap."Enter the New Country," EPUB.] Mary and Joseph could not stay where they were. Nor could they know when they would return home. Yet they refused to let fear have the final word. They kept walking, one night at a time. Their strength did not come from knowing the way, but from knowing who was walking with them.
4.CONCLUSION AND INVITATION
Perhaps you, too, have been forced to leave something behind. A home, a relationship, a dream, a version of yourself you once believed would last forever. You are trying to start over. You tell yourself to be strong. But somewhere deep within, you are tired, and you wonder how much longer you can keep going. Henri Nouwen reminds us: “Jesus walks with us on the road, unrecognized; he joins us in our sadness and despair.”[ Henri J. M. Nouwen, Discernment: Reading the Signs of Daily Life (n.p.: HarperCollins, 2013), chap. 8, "Open Your Heart: Discerning Divine Presence," EPUB.] But what if, on the road you never chose, you are not walking alone? What if God has stepped onto it with you? What if this season of exile is not the end of your story, but a place where something precious is being protected? Don’t give up. Keep walking with Him. Mary and Joseph carried Jesus into the unknown, and God carried them through it. What might He carry you through if you dared to keep walking?`;

export const DEFAULT_DOCUMENT: TranslatedDocument = {
  detectedLanguage: 'English',
  titleTwi:
    'Na Sɛ Ɔkwan a Woanhwɛ Anim Da sɛ Wobɛfa Soɔ No, Ɛno Na Onyankopɔn Ne Wo Nam Soɔ Nso Ɛ?',
  titleOriginal: 'What If the Road You Never Chose Is the Road God Walks With You?',
  coverPrimaryTwi: 'BERƐ A ƐSƐ SƐ WOHYƐ ASEƐ FOFROƆ',
  coverSecondaryTwi: 'Onyankopɔn Wɔ He?',
  coverPrimaryOriginal: 'WHEN YOU HAVE TO START OVER',
  coverSecondaryOriginal: 'Where is God?',
  scriptureRef: 'Mateo 2:13–15 (ASWDC)',
  sections: [
    {
      id: 'hook',
      index: '01',
      navLabel: '1. Hook',
      titleTwi: '1. Nnianim Asɛm',
      titleOriginal: '1. Hook',
      blocks: [
        {
          id: 'hook-1',
          kind: 'prose',
          twi: 'W’abrabɔ mu nneɛma dodoɔ sɛn na wo ara woyii sɛ wobɛyɛ? Gye berɛ kakra na dwene ho. Woanyi berɛ a wɔwoo wo, abusua a wɔwoo wo too mu, anaa nnipa nyinaa a wɔabɛtwam wɔ w’abrabɔ kwan mu. Saa nhyiamu no bi sesaa w’abrabɔ kwan korakora a woammɔ ho tirim da.',
          original:
            "How much of your life did you actually choose? Take a moment to think about it. You didn't choose when you were born, the family you were born into, or all the people who have crossed your path. Some of those encounters may have completely changed the course of your life without you ever planning them.",
        },
        {
          id: 'hook-2',
          kind: 'prose',
          twi: 'Yɛpɛ sɛ yɛn ara yɛtwa yɛn ankasa kwan, nanso yɛn abrabɔ mu fa kɛseɛ no ara nam tebea ahorow a yɛanyi so na ɛsiesie. Na ɛtɔ da a, saa tebea yi de yɛn kɔ ɔkwan bi so a yɛannwene ho da. Yɛbɛyɛ dɛn akɔ yɛn anim wɔ ɔkwan bi a yɛanyi sɛ yɛbɛfa soɔ no so? Ɛno ne asɛmmisa a abusua ketewa bi a yɛkenkan wɔn ho asɛm wɔ Mateo Asɛmpa no mu no hyiaeɛ.',
          original:
            "We like to chart our own course, but much of our lives is shaped by circumstances we didn't choose. And sometimes, those circumstances take us in a direction we never would have imagined. How do we move forward on a road we never chose to take? That's a question faced by a young family we read about in the Gospel of Matthew.",
        },
      ],
    },
    {
      id: 'biblical-story',
      index: '02',
      navLabel: '2. Story',
      titleTwi: '2. Twerɛ Kronkron Mu Asɛm',
      titleOriginal: '2. The Biblical Story',
      blocks: [
        {
          id: 'story-1',
          kind: 'prose',
          twi: 'Yɛwɔ Betlehem, bɛyɛ mfeɛ mpem mmienu a atwam nie. Wɔawo Yesu, na anyansafoɔ a wɔfiri Apueeɛ aba abɛkoto n’anim de akyɛdeɛ a ɛsom bo ama no. Nanso wɔn ba no nso akɔfa basabasayɛ kɛseɛ aba Yerusalem. Ɔhene Herode ate sɛ wɔawo ɔhene fofroɔ wɔ Betlehem. Na Herode nni adwene biara sɛ ɔne obiara bɛkyɛ n’ahennwa.',
          original:
            'We are in Bethlehem, nearly two thousand years ago. Jesus has been born, and wise men from the East have come to kneel before him and offer him precious gifts. But their visit has also caused quite a stir in Jerusalem. King Herod has heard that a new king has been born in Bethlehem. And Herod has no intention of sharing his throne with anyone.',
        },
        {
          id: 'story-2',
          kind: 'prose',
          twi: 'Anadwo bi, berɛ a Yosef da no, Awurade bɔfoɔ yii ne ho adi kyerɛɛ no wɔ daeɛ mu sɛ:',
          original: 'One night, while Joseph is sleeping, an angel appears to him in a dream:',
        },
        {
          id: 'story-scripture',
          kind: 'scripture',
          twi: '“Sɔre, fa abɔfra no ne ne na na dwane kɔ Misraim, na tena hɔ kɔsi sɛ mɛka akyerɛ wo; ɛfiri sɛ Herode rebɛhwehwɛ abɔfra no akum no.”',
          original:
            '“Get up, take the child and his mother and escape to Egypt. Stay there until I tell you, for Herod is going to search for the child to kill him.”',
          attributionTwi: 'Mateo 2:13 · Twerɛ Kronkron (ASWDC)',
          attributionOriginal: 'Matthew 2:13',
        },
        {
          id: 'story-3',
          kind: 'prose',
          twi: 'Twa ho mfoni wɔ w’adwene mu sɛ Yosef renyane Maria anadwo dasuom. Ɛsɛ sɛ wɔfiri hɔ, na ɛsɛ sɛ wɔfiri hɔ seesei ara. Na esum da so ara akata Betlehem so berɛ a Maria ne Yosef de wɔn abarimaa ketewa no nam komm refiri akuraa no mu no. Adan a wɔnim no yie no firi aseɛ yera wɔ wɔn akyi nkakrankakra. Wɔn anim da akwantuo tenten a ɛho nni awerɛhyɛmu a ɛfa asase kesee ne mmepɔ a ɛso yɛ den so.',
          original:
            'Imagine Joseph waking Mary in the middle of the night. They have to leave, and they have to leave now. Bethlehem is still wrapped in darkness as Mary and Joseph quietly make their way out of the village with their little boy. The familiar houses gradually disappear behind them. Ahead lies a long and uncertain journey through dry, rugged landscapes.',
        },
        {
          id: 'story-4',
          kind: 'prose',
          twi: 'Wɔrekɔ ɔman a ɛwɔ amammerɛ fofroɔ ne kasa fofroɔ mu, asase a berɛ bi wɔn nananom yɛɛ nkoa wɔ soɔ. Ɛhe na wɔbɛnya dabereɛ? Ɛdeɛn na wɔbɛyɛ de anya wɔn ano aduane? Abrabɔ bɛn na ɛretwɛn wɔn wɔ hɔ?',
          original:
            "They're heading towards a country with different customs and a different language, a land where their ancestors were once slaves. Where will they find shelter? How will they earn a living? What kind of life awaits them there?",
        },
        {
          id: 'story-5',
          kind: 'prose',
          twi: 'Saa berɛ no ara, wɔ Betlehem akyi no, Herode asraafoɔ no dii n’ahyɛdeɛ huhuu no so. Awerɛhoɔ ne mmusua a wɔredi ya su hyɛɛ kuro no mu ma. Seesei Maria ne Yosef abɛyɛ atukɔfoɔ. Wɔnim baabi a ɛsɛ sɛ wɔkɔ, nanso wɔnnim berɛ tenten a wɔbɛdi wɔ hɔ. Ɔbɔfoɔ no amma wɔn da a wɔbɛsan aba, na wamma wɔn daakye ho nhyehyɛeɛ pɔtee biara. Wɔagye Onyankopɔn Ba no, nanso wɔnnyaa baabi a asomdwoeɛ wɔ a wɔbɛtete no wɔ hɔ.',
          original:
            "Meanwhile, back in Bethlehem, Herod's soldiers carry out his terrible orders. The town is filled with the cries of grieving families. Mary and Joseph are now refugees. They know where they have to go, but they have no idea how long they'll have to stay there. The angel has given them no return date, no detailed plan for their future. They have received the Son of God, but not a safe place to raise him.",
        },
      ],
    },
    {
      id: 'spiritual-punchline',
      index: '03',
      navLabel: '3. Reflection',
      titleTwi: '3. Honhom Mu Asɛm Titiriw',
      titleOriginal: '3. The Spiritual Punchline',
      blocks: [
        {
          id: 'punch-1',
          kind: 'prose',
          twi: 'Wɔn osetie no amma wɔamfiri amanehunu mu. Ɛdii wɔn anim kɔɔ atubrafoɔ asase so. Wɔde akyɛdeɛ kɛseɛ a wɔde ama pɛn no hyɛɛ wɔn nsa, nanso na ɛsɛ sɛ wɔsoa no sɛ ahɔhoɔ wɔ asase a ɛnyɛ wɔn deɛ so.',
          original:
            'Their obedience did not spare them from suffering. It led them into exile. They had been entrusted with the greatest gift ever given, and yet they had to carry it as strangers in a land that was not their own.',
        },
        {
          id: 'punch-2',
          kind: 'prose',
          twi: 'Ɔbrɛ soronko bi wɔ mu sɛ ɛsɛ sɛ wohyɛ aseɛ fofroɔ, bio, ne bio. Yɛnim saa ɔbrɛ no ho biribi. Yɛsuro sɛ yɛbɛhwere deɛ yɛasi no. Yɛsuro sɛ adehwere baako bio bɛbubu yɛn korakora. Enti yɛsɔ deɛ yɛnim dada no mu denneennen, mpo berɛ a bammɔ nni mu bio.',
          original:
            'There is a particular weariness in having to begin again, and again, and again. We know something of that weariness. We fear losing what we have built. We fear that one more loss will finally break us. And so we cling to what is familiar, even when it is no longer safe.',
        },
        {
          id: 'punch-quote',
          kind: 'quote',
          twi: '“Ɔman fofroɔ no ne baabi a wɔafrɛ wo sɛ kɔ, na ɔkwan koro pɛ a wobɛfa so akɔ hɔ ne sɛ wobɛda adagya na woayɛ mmerɛ.”',
          original:
            '“The new country is where you are called to go, and the only way to go there is naked and vulnerable.”',
          attributionTwi: 'Henri Nouwen twerɛɛ berɛ bi sɛ',
          attributionOriginal: 'Henri Nouwen once wrote',
          footnoteRef: 1,
        },
        {
          id: 'punch-3',
          kind: 'prose',
          twi: 'Na Maria ne Yosef ntumi ntena baabi a wɔwɔ no. Na wɔntumi nhunu berɛ a wɔbɛsan aba fie nso. Nanso wɔamma ehu amma no anni asɛm a ɛtwa toɔ. Wɔkɔɔ so nanteeɛ, anadwo biara mu baako. Wɔn ahoɔden amfiri ɔkwan no a wɔnim mu, na mmom ɛfirii Onii a na ɔne wɔn nam no a wɔnim no mu.',
          original:
            'Mary and Joseph could not stay where they were. Nor could they know when they would return home. Yet they refused to let fear have the final word. They kept walking, one night at a time. Their strength did not come from knowing the way, but from knowing who was walking with them.',
        },
      ],
    },
    {
      id: 'conclusion',
      index: '04',
      navLabel: '4. Invitation',
      titleTwi: '4. Awieeɛ Ne Nfrɛ',
      titleOriginal: '4. Conclusion and Invitation',
      blocks: [
        {
          id: 'conc-1',
          kind: 'prose',
          twi: 'Ebia wo nso, tebea ahyɛ wo ama woagya biribi hɔ. Efie bi, ayɔnkofa bi, daeɛ bi, anaa wo ara wo suban bi a berɛ bi na wogye di sɛ ɛbɛtena hɔ daa. Worebɔ mmɔden sɛ wobɛhyɛ aseɛ fofroɔ. Woka kyerɛ wo ho sɛ yɛ den. Nanso w’akoma mu tɔnn no, woabrɛ, na wodwene berɛ tenten a wobɛtumi akɔ soɔ ho.',
          original:
            'Perhaps you, too, have been forced to leave something behind. A home, a relationship, a dream, a version of yourself you once believed would last forever. You are trying to start over. You tell yourself to be strong. But somewhere deep within, you are tired, and you wonder how much longer you can keep going.',
        },
        {
          id: 'conc-quote',
          kind: 'quote',
          twi: '“Yesu ne yɛn nam ɔkwan no so a yɛnhunu no; ɔbɛka yɛn ho wɔ yɛn awerɛhoɔ ne yɛn anidasopa mu.”',
          original:
            '“Jesus walks with us on the road, unrecognized; he joins us in our sadness and despair.”',
          attributionTwi: 'Henri Nouwen kae yɛn sɛ',
          attributionOriginal: 'Henri Nouwen reminds us',
          footnoteRef: 2,
        },
        {
          id: 'conc-2',
          kind: 'prose',
          twi: 'Na sɛ, wɔ ɔkwan a woanyi no soɔ no, wonnam wo nko ara nso ɛ? Na sɛ Onyankopɔn asi so ne wo nam nso ɛ? Na sɛ saa atubrafoɔ berɛ yi nyɛ w’abrabɔ mu asɛm awieeɛ, na mmom ɛyɛ baabi a wɔrebɔ biribi a ɛsom bo ho ban nso ɛ? Mma w’abamu mmu. Kɔ so ne No nnante. Maria ne Yosef soaa Yesu kɔɔ baabi a wɔnnim, na Onyankopɔn nso soaa wɔn faa mu. Deɛn mu na Ɔbɛtumi asoa wo afa sɛ wunya akokoduro sɛ wobɛkɔ so anante a?',
          original:
            'But what if, on the road you never chose, you are not walking alone? What if God has stepped onto it with you? What if this season of exile is not the end of your story, but a place where something precious is being protected? Don’t give up. Keep walking with Him. Mary and Joseph carried Jesus into the unknown, and God carried them through it. What might He carry you through if you dared to keep walking?',
        },
      ],
    },
  ],
  footnotes: [
    {
      number: 1,
      citation:
        'Henri J. M. Nouwen, The Inner Voice of Love: A Journey Through Anguish to Freedom (Westminster: Crown Publishing Group, 2010), ti "Enter the New Country," EPUB.',
    },
    {
      number: 2,
      citation:
        'Henri J. M. Nouwen, Discernment: Reading the Signs of Daily Life (n.p.: HarperCollins, 2013), ti 8, "Open Your Heart: Discerning Divine Presence," EPUB.',
    },
  ],
};

export const ORIGINAL_SAMPLES = [
  {
    id: 'devotional',
    label: 'Matthew 2:13 Script (EN)',
    text: DEFAULT_SOURCE_TEXT,
  },
  {
    id: 'french',
    label: 'French Reflection (FR)',
    text: `Le Chemin Que Nous N'avons Pas Choisi\n\nParfois, la vie nous mène sur des routes inconnues. Comme Marie et Joseph fuyant vers l'Égypte dans la nuit, nous quittons ce qui nous est familier sans savoir combien de temps durera le voyage. Mais la fidélité de Dieu ne dépend pas de notre compréhension du chemin. Il marche avec nous, pas à pas, même dans le désert.`,
  },
  {
    id: 'spanish',
    label: 'Spanish Scripture & Hope (ES)',
    text: `Cuando Hay Que Empezar De Nuevo\n\n"El Señor es mi pastor, nada me faltará. En lugares de delicados pastos me hará descansar; junto a aguas de reposo me pastoreará." (Salmo 23:1-2)\n\nAunque camines por un valle oscuro que no elegiste, no estás solo. La gracia de Dios sostiene cada paso hacia un nuevo comienzo.`,
  },
  {
    id: 'german',
    label: 'German Meditation (DE)',
    text: `Kraft auf Unbekannten Wegen\n\nWenn alles Vertraute hinter uns zurückbleibt, wächst oft die Angst vor dem Morgen. Doch Gott verspricht uns nicht einen Weg ohne Prüfungen, sondern seine treue Gegenwart mitten im Sturm. Wer weitergeht, wird erfahren, dass Gottes Hand ihn trägt.`,
  },
];

export function formatFullTwiDocument(doc: TranslatedDocument): string {
  const lines: string[] = [
    `TITLE (ASANTE TWI — ASWDC):`,
    doc.titleTwi,
    ``,
  ];

  if (doc.coverPrimaryTwi || doc.coverSecondaryTwi) {
    lines.push(`COVER / THUMBNAIL TITLE:`);
    lines.push(
      [doc.coverPrimaryTwi, doc.coverSecondaryTwi].filter(Boolean).join(' / ')
    );
    lines.push('');
  }

  for (const section of doc.sections) {
    lines.push(section.titleTwi.toUpperCase());
    for (const block of section.blocks) {
      if ((block.kind === 'quote' || block.kind === 'scripture') && block.attributionTwi) {
        lines.push(`${block.attributionTwi}: ${block.twi}`);
      } else {
        lines.push(block.twi);
      }
      lines.push('');
    }
  }

  if (doc.footnotes.length > 0) {
    lines.push(`NSƐM A WƆFAA FIRII NWOMA MU (FOOTNOTES):`);
    for (const fn of doc.footnotes) {
      lines.push(`[${fn.number}] ${fn.citation}`);
    }
  }

  return lines.join('\n').trim();
}

export function formatSectionTwi(section: ScriptSection): string {
  const lines: string[] = [section.titleTwi, ''];
  for (const block of section.blocks) {
    if ((block.kind === 'quote' || block.kind === 'scripture') && block.attributionTwi) {
      lines.push(`${block.attributionTwi}: ${block.twi}`);
    } else {
      lines.push(block.twi);
    }
    lines.push('');
  }
  return lines.join('\n').trim();
}

export function buildSpeechQueue(doc: TranslatedDocument): SpeechSegment[] {
  const segments: SpeechSegment[] = [
    {
      id: 'title',
      sectionId: 'overview',
      label: 'Title · Asante Twi (ASWDC)',
      text: doc.titleTwi,
    },
  ];

  if (doc.coverPrimaryTwi || doc.coverSecondaryTwi) {
    segments.push({
      id: 'cover',
      sectionId: 'overview',
      label: 'Cover Title',
      text: [doc.coverPrimaryTwi, doc.coverSecondaryTwi].filter(Boolean).join('. '),
    });
  }

  for (const section of doc.sections) {
    for (let i = 0; i < section.blocks.length; i++) {
      const block = section.blocks[i];
      const spokenPrefix =
        i === 0 ? `${section.titleTwi}. ` : '';
      const attribution =
        (block.kind === 'quote' || block.kind === 'scripture') && block.attributionTwi
          ? `${block.attributionTwi}: `
          : '';
      segments.push({
        id: block.id,
        sectionId: section.id,
        label: `${section.titleTwi} · Part ${i + 1} of ${section.blocks.length}`,
        text: `${spokenPrefix}${attribution}${block.twi}`,
      });
    }
  }

  return segments;
}

export function buildSectionSpeechQueue(section: ScriptSection): SpeechSegment[] {
  return section.blocks.map((block, i) => {
    const spokenPrefix = i === 0 ? `${section.titleTwi}. ` : '';
    const attribution =
      (block.kind === 'quote' || block.kind === 'scripture') && block.attributionTwi
        ? `${block.attributionTwi}: `
        : '';
    return {
      id: block.id,
      sectionId: section.id,
      label: `${section.titleTwi} · Part ${i + 1} of ${section.blocks.length}`,
      text: `${spokenPrefix}${attribution}${block.twi}`,
    };
  });
}
