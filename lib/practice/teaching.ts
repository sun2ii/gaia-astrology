/**
 * PRACTICE · TEACHING: first-principles material for Learn Mode.
 *
 * Interpretive teaching data (traditional Western astrology, whole-sign
 * houses), written for an adult learning the craft and starting a practice.
 * Like lib/learn/signs.ts this is data the engine never reads. It adds what
 * the reference files lack: how to derive a meaning from its parts, how to
 * phrase it for a client, what to ask, and which mistakes to avoid. The
 * astronomy sentences are physical facts; everything else is tradition or
 * interpretation and is labelled as such where it matters.
 */
import type { SolarSystemBodyId } from "@/lib/astronomy/solarSystem";
import type { ZodiacSign } from "@/lib/astrology/types";

export type PointId = SolarSystemBodyId | "ascendant" | "midheaven";

export type PointTeaching = {
  /** The psychological FUNCTION in one short phrase, verb-led: e.g. "how you seek safety and process feeling". */
  fn: string;
  /** One sentence of ASTRONOMY: the physical fact that explains how individual this placement is (speed through signs, dependence on birth time). */
  astronomy: string;
  /** 2–3 example phrasings for speaking to a client. Tentative, invitational language ("you may notice…", "some people with this…"). Use {sign} as a placeholder for the sign name where natural. */
  communicate: string[];
  /** 3–4 open questions to ask the client about this function (not sign-specific). */
  questions: string[];
  /** 3–4 common interpretation mistakes, each one sentence that names the mistake and the better practice. */
  mistakes: string[];
};

export const POINT_TEACHING: Record<PointId, PointTeaching> = {
  sun: {
    fn: "how you build a sense of self and find what makes you feel alive",
    astronomy:
      "The Sun spends about a month in each sign, so everyone born in the same month window shares a Sun sign; only its degree and house (which needs the birth time) make it individual.",
    communicate: [
      "Some people with the Sun in {sign} find they feel most like themselves when they can live in a {sign} way; does that ring true for you?",
      "You may notice that the things which renew your energy have a {sign} flavour to them.",
      "The Sun is often read as something you grow into, so it may feel more true now than it did when you were younger.",
    ],
    questions: [
      "When do you feel most fully like yourself?",
      "What would you want to be known for, if nobody else's opinion counted?",
      "What drains your energy fastest, and what restores it?",
      "Whose approval have you been working for, and is it still yours to seek?",
    ],
    mistakes: [
      "Treating the Sun sign as the whole person; read it as one function among many, and weigh the Moon, Ascendant and chart ruler alongside it.",
      "Describing the Sun as a fixed personality; frame it as a direction of growth the person is still living into.",
      "Leaning on pop Sun sign clichés; derive the style from element, mode and ruler, then check it against the client's own words.",
    ],
  },
  moon: {
    fn: "how you seek safety, process feeling and look after your needs",
    astronomy:
      "The Moon moves about 13 degrees a day and changes sign every two to three days, so it is far more individual than the Sun, and if the birth time is unknown a Moon near the edge of a sign may be uncertain.",
    communicate: [
      "Some people with the Moon in {sign} find they settle best when their surroundings feel {sign} in tone; you may recognise that in what you reach for when stressed.",
      "You may notice that what you need emotionally is quite different from how you present yourself; the Moon often describes the private layer.",
      "This placement is often linked with early patterns of care, which you are free to keep, adapt or set down.",
    ],
    questions: [
      "What do you instinctively do when you feel unsettled?",
      "What made you feel safe as a child, and what does that now?",
      "How do you know when you need care, and how do you ask for it?",
      "Which of your emotional habits feel chosen, and which feel inherited?",
    ],
    mistakes: [
      "Reading the Moon as a statement about the client's mother; it describes the client's own experience and needs, so ask before assuming anything about family.",
      "Trusting the Moon's sign without checking the birth time; if the Moon is within a few degrees of a sign boundary, say so and offer both readings.",
      "Treating emotional needs as flaws to fix; describe them as legitimate needs and explore healthy ways to meet them.",
    ],
  },
  mercury: {
    fn: "how you think, learn, connect ideas and put them into words",
    astronomy:
      "Mercury never strays more than about 28 degrees from the Sun, so it is always in the Sun's sign or one of the two neighbouring signs, which limits how much it varies between people born close together.",
    communicate: [
      "You may notice your mind works in a {sign} way: some people with this find they learn best when the material is approached through {sign} means.",
      "Some people with Mercury here are misunderstood not because they communicate badly, but because their style differs from what others expect.",
      "It may help to notice how you prefer to receive information, not only how you give it.",
    ],
    questions: [
      "How do you learn something new most easily: by reading, talking, doing or watching?",
      "When do people misunderstand you, and what usually causes it?",
      "What subjects can you think about for hours without tiring?",
    ],
    mistakes: [
      "Equating Mercury with intelligence; it describes a style of thinking and speaking, not its quality or capacity.",
      "Making a crisis of Mercury retrograde in a natal chart; it is common and is usually best read as a reflective or unconventional thinking style.",
      "Ignoring that Mercury often shares the Sun's sign; when it does, note that thought and identity are tightly linked rather than repeating the Sun reading.",
    ],
  },
  venus: {
    fn: "how you attract, value, enjoy and relate to what you love",
    astronomy:
      "Venus never strays more than about 47 degrees from the Sun and usually spends four to five weeks in a sign (several months when retrograde), so it varies more than the Sun but less than the Moon.",
    communicate: [
      "Some people with Venus in {sign} find they feel loved when affection is shown in a {sign} way; you may recognise that in what has felt most meaningful to you.",
      "You may notice that what you find beautiful, and what you are drawn to in others, shares a common thread.",
      "Venus is often read as what you value, which can include money and taste as well as relationships.",
    ],
    questions: [
      "What makes you feel genuinely appreciated?",
      "What do you find beautiful, and what does that say about what you value?",
      "How do you show affection, and does it match how you like to receive it?",
      "Where do you allow yourself pleasure, and where do you hold it back?",
    ],
    mistakes: [
      "Reading Venus only as romance; it also describes values, taste, pleasure and how someone relates to resources, so ask which area is most alive for the client.",
      "Assuming a gender role for Venus; it describes everyone's capacity to attract and enjoy, whatever their gender or orientation.",
      "Predicting relationship outcomes from Venus; describe patterns of attraction and let the client draw conclusions about their own relationships.",
    ],
  },
  mars: {
    fn: "how you assert yourself, pursue what you want and handle conflict",
    astronomy:
      "Mars usually spends about six to seven weeks in a sign and up to six months when it turns retrograde, taking roughly two years to circle the zodiac, so it is shared by people born within weeks of each other.",
    communicate: [
      "Some people with Mars in {sign} find they act most effectively when they can go after things in a {sign} way.",
      "You may notice that how you get angry and how you get motivated come from the same source.",
      "This placement can describe how you go after what you want, which may look quite different from how others expect drive to look.",
    ],
    questions: [
      "What reliably gets you moving when you have been stuck?",
      "How do you behave when you are angry, and how do you feel about that?",
      "When you want something, do you pursue it directly or by another route?",
      "Where in your life do you wish you pushed harder, or less hard?",
    ],
    mistakes: [
      "Reading Mars only as aggression or danger; it is also energy, courage, desire and the ability to protect boundaries.",
      "Predicting accidents, illness or violence from Mars; never make physical or safety predictions, and describe it as a style of drive instead.",
      "Judging a quieter Mars as weak; indirect or slow assertion is a style, and it can be highly effective.",
    ],
  },
  jupiter: {
    fn: "how you grow, find meaning and trust in possibility",
    astronomy:
      "Jupiter takes about twelve years to orbit the Sun and spends roughly a year in each sign, so everyone born in the same year or so shares the placement; its house, which needs a birth time, is more personal.",
    communicate: [
      "Some people with Jupiter in {sign} find that their sense of hope and meaning grows through {sign} kinds of experience.",
      "You may notice that opportunities tend to come where you are generous or curious, which is how this placement is often read.",
      "Jupiter is traditionally linked with growth, which can include growing past what is helpful, so balance is part of the picture.",
    ],
    questions: [
      "What gives your life a sense of meaning or direction?",
      "Where have you found that things tend to open up for you?",
      "Where might you overextend, overpromise or overdo?",
    ],
    mistakes: [
      "Over-personalising the sign, which is shared by a whole year of births; give more weight to Jupiter's house and aspects to personal planets.",
      "Promising luck or wealth from Jupiter; never make financial predictions, and describe it as where the client tends to expand and find meaning.",
      "Treating Jupiter as purely good; growth can mean excess, and naming that gently is more useful than flattery.",
    ],
  },
  saturn: {
    fn: "how you meet limits, build structure and earn mastery over time",
    astronomy:
      "Saturn takes about 29.5 years to orbit the Sun and spends about two and a half years in each sign, so its sign is shared by a broad cohort, while its house and its return around ages 29 and 58 are more telling.",
    communicate: [
      "Some people with Saturn in {sign} find that {sign} matters feel weighty at first, and become an area of real strength with time and practice.",
      "You may notice a place in your life where you hold yourself to a very high standard; this is often how Saturn is described.",
      "Saturn is often read as slow but durable: what is built here tends to last.",
    ],
    questions: [
      "Where in your life have you felt you had to work harder than others?",
      "What responsibility do you carry that you never quite chose?",
      "Where do you feel most competent, and how long did it take to get there?",
      "Which of your rules for yourself still serve you?",
    ],
    mistakes: [
      "Presenting Saturn as punishment or bad luck; frame it as where effort, structure and patience produce mastery.",
      "Over-personalising Saturn's sign, which is shared by people born across two or three years; focus on its house and its aspects to personal points.",
      "Predicting hardship at the Saturn return; describe it as a common period of taking stock, and let the client name what it means for them.",
    ],
  },
  uranus: {
    fn: "how you break from convention, seek freedom and invite sudden insight",
    astronomy:
      "Uranus takes about 84 years to orbit the Sun and stays roughly seven years in each sign, so its sign describes a generation rather than a person; it was discovered by telescope in 1781 and has no classical tradition behind it.",
    communicate: [
      "Your generation has Uranus in {sign}, which is often linked with collective change around {sign} themes; the personal part is where it falls in your chart.",
      "You may notice an area of life where you resist doing things the usual way; Uranus's house often points there.",
      "Some people with Uranus strongly placed find change comes in sudden steps rather than gradually.",
    ],
    questions: [
      "Where in your life do you most need freedom or room to experiment?",
      "How do you respond to sudden change: excitement, anxiety, or both?",
      "What conventions have you broken, and what did that give you?",
    ],
    mistakes: [
      "Over-personalising a generational placement; Uranus's sign is shared by everyone born over about seven years, so read the sign as a generation and the house and aspects as the person.",
      "Using Uranus to forecast upheaval or catastrophe; describe a disposition toward change, never a predicted event.",
      "Presenting modern meanings as ancient tradition; be clear that Uranus's symbolism was developed after 1781.",
    ],
  },
  neptune: {
    fn: "how you dissolve boundaries, imagine, idealise and seek the transcendent",
    astronomy:
      "Neptune takes about 165 years to orbit the Sun and stays roughly fourteen years in each sign, so its sign marks a long generation; it was found in 1846 from mathematical predictions of its pull on Uranus.",
    communicate: [
      "Your generation shares Neptune in {sign}, which is often linked with collective ideals around {sign} themes; your own relationship to it shows through its house and aspects.",
      "You may notice an area of life where you are especially imaginative or idealistic, and where clarity can take extra effort.",
      "Some people with a strong Neptune describe a deep sensitivity to atmosphere, art or other people's moods.",
    ],
    questions: [
      "Where do you find inspiration or a sense of something larger than yourself?",
      "Where have you tended to see people or situations as you wished they were?",
      "How do you protect yourself when you absorb too much from others?",
    ],
    mistakes: [
      "Over-personalising a generational placement; Neptune's sign spans about fourteen years of births, so interpret the house and close aspects for the individual.",
      "Linking Neptune to addiction, illness or deception as a prediction; never offer medical or diagnostic statements, and speak instead of sensitivity and idealism.",
      "Making Neptune sound mystical and vague; anchor it in concrete examples the client recognises.",
    ],
  },
  pluto: {
    fn: "how you meet power, loss and deep transformation",
    astronomy:
      "Pluto takes about 248 years to orbit the Sun on a strongly eccentric path, so it spends anywhere from about 12 to 30 years in a sign, making its sign one of the least individual facts in a chart.",
    communicate: [
      "Pluto in {sign} is shared by your whole generation and is often read as collective transformation around {sign} themes; what is personal is where it sits in your chart.",
      "You may notice an area of life where things tend to be all or nothing, and where change runs deep when it comes.",
      "Some people with a prominent Pluto describe a strong need to get to the truth beneath the surface.",
    ],
    questions: [
      "Where in your life have you been through a change that reshaped you?",
      "How do you relate to power: your own and other people's?",
      "What are you reluctant to let go of, and what would releasing it allow?",
    ],
    mistakes: [
      "Over-personalising a generational placement; Pluto's sign covers decades of births, so read meaning from its house and its aspects to personal planets.",
      "Using Pluto to frighten, with talk of death or crisis; describe it as depth and renewal, and never make predictions about loss.",
      "Assuming trauma; let the client decide whether a Pluto theme connects to their history.",
    ],
  },
  ascendant: {
    fn: "how you meet the world, begin things and are first perceived",
    astronomy:
      "The Ascendant is the sign rising on the eastern horizon at the exact time and place of birth; because the whole zodiac rises in about a day, it changes sign roughly every two hours, so it needs an accurate birth time.",
    communicate: [
      "Some people with {sign} rising find that others first experience them in a {sign} way, even if they feel different inside.",
      "You may notice that your instinctive approach to new situations has a {sign} quality; the rising sign is often read as the doorway into the rest of the chart.",
      "Your rising sign also sets which planet rules your chart, which can be a useful thread to follow.",
    ],
    questions: [
      "What do people tend to assume about you when they first meet you?",
      "How do you usually approach a new situation or a room full of strangers?",
      "How does that first impression compare with how you feel inside?",
      "How sure are you of your birth time, and where does it come from?",
    ],
    mistakes: [
      "Reading the Ascendant from an unknown or approximate birth time; if the time is missing, say the Ascendant and houses cannot be known and work with the planets by sign instead.",
      "Trusting a rounded time (for example 'around 8 o'clock'); check how close the Ascendant is to a sign boundary and offer both possibilities if it is near one.",
      "Calling the Ascendant a mask or a false self; it is a genuine part of the person's way of engaging, not a disguise.",
    ],
  },
  midheaven: {
    fn: "how you aim for visibility, contribution and a public role",
    astronomy:
      "The Midheaven is the point of the zodiac crossing the meridian, the highest part of the sky, at the moment of birth; like the Ascendant it moves through all twelve signs in a day, so it requires an exact birth time, and in whole-sign houses it often falls in the 9th, 10th or 11th house.",
    communicate: [
      "Some people with a {sign} Midheaven find that the roles which suit them publicly call for {sign} qualities.",
      "You may notice that what you want to be recognised for has a {sign} tone, whatever your actual job title.",
      "The Midheaven is often read as direction rather than a specific career, so it is a question to explore rather than an answer.",
    ],
    questions: [
      "What would you like to be known for in the wider world?",
      "What kind of contribution feels meaningful to you, paid or unpaid?",
      "How do you feel about being seen, visible or in charge?",
      "How certain is your birth time, and has it been checked against a record?",
    ],
    mistakes: [
      "Using the Midheaven without a reliable birth time; if the time is unknown or rounded, say so and do not build a reading on it.",
      "Naming a specific career from the Midheaven; describe the qualities of a fitting public role and never give career or financial advice.",
      "Assuming the Midheaven always sits in the 10th house; in whole-sign houses it can fall elsewhere, and both the 10th sign and the Midheaven's own sign deserve attention.",
    ],
  },
};

export type SignTeaching = {
  /** First-principles derivation in 1–2 sentences: how element + mode (+ ruler) produce the sign's style. e.g. Virgo: "Earth (tangible, practical) + Mutable (adapting, refining) = refining what is practical; ruled by Mercury, so through analysis and skill." */
  principle: string;
  /** 2 clichés to avoid, each phrased "Not just X: more precisely Y." */
  stereotypes: string[];
  /** How to describe the sign's style to a client in one tentative sentence. */
  clientLanguage: string;
  /** 2 sign-specific open questions. */
  questions: string[];
};

export const SIGN_TEACHING: Record<ZodiacSign, SignTeaching> = {
  Aries: {
    principle:
      "Fire (spirited, outgoing) + Cardinal (initiating) = starting things with heat and directness; ruled by Mars, so through action, courage and willingness to go first.",
    stereotypes: [
      "Not just angry: more precisely quick to respond, with energy that needs somewhere to go.",
      "Not just selfish: more precisely self-starting, focused on what can be begun now.",
    ],
    clientLanguage:
      "You may find this part of you works best when it can act first and refine later.",
    questions: [
      "Where in your life do you most enjoy being the one who starts things?",
      "What happens for you when you have to wait?",
    ],
  },
  Taurus: {
    principle:
      "Earth (tangible, practical) + Fixed (sustaining, steady) = holding and stabilising what is real; ruled by Venus, so through pleasure, value and the senses.",
    stereotypes: [
      "Not just lazy: more precisely unhurried, conserving energy for what is worth it.",
      "Not just materialistic: more precisely attuned to what has lasting, felt value.",
    ],
    clientLanguage:
      "You may find this part of you prefers to move at its own pace and trusts what it can touch and test.",
    questions: [
      "What helps you feel steady and secure in your body?",
      "When is your steadiness a strength, and when does it keep you somewhere too long?",
    ],
  },
  Gemini: {
    principle:
      "Air (mental, social) + Mutable (adapting, connecting) = circulating ideas and linking people and information; ruled by Mercury, so through curiosity, language and exchange.",
    stereotypes: [
      "Not just two-faced: more precisely able to hold several viewpoints at once.",
      "Not just flighty: more precisely nourished by variety and new input.",
    ],
    clientLanguage:
      "You may find this part of you comes alive when it can ask questions, compare and keep learning.",
    questions: [
      "What topics are you curious about right now?",
      "How do you decide when to go deep rather than wide?",
    ],
  },
  Cancer: {
    principle:
      "Water (feeling, receptive) + Cardinal (initiating) = taking the lead in creating emotional safety; ruled by the Moon, so through care, memory and belonging.",
    stereotypes: [
      "Not just moody: more precisely responsive to the emotional weather around it.",
      "Not just clingy: more precisely loyal, with a strong instinct to protect what it loves.",
    ],
    clientLanguage:
      "You may find this part of you takes the initiative in making people, including yourself, feel at home.",
    questions: [
      "Who or what do you instinctively protect?",
      "Where do you go, inwardly or outwardly, when you need to retreat?",
    ],
  },
  Leo: {
    principle:
      "Fire (spirited, outgoing) + Fixed (sustaining) = a steady, warm radiance that keeps its light going; ruled by the Sun, so through creativity, pride and generosity of heart.",
    stereotypes: [
      "Not just attention-seeking: more precisely wanting the heart to be seen and met.",
      "Not just arrogant: more precisely carrying a dignity that wants to be honoured.",
    ],
    clientLanguage:
      "You may find this part of you flourishes when it can express itself wholeheartedly and be warmly received.",
    questions: [
      "When do you feel most creatively alive?",
      "How do you respond when your effort goes unnoticed?",
    ],
  },
  Virgo: {
    principle:
      "Earth (tangible, practical) + Mutable (adapting, refining) = refining what is practical; ruled by Mercury, so through analysis, discernment and skill.",
    stereotypes: [
      "Not just a perfectionist: more precisely oriented toward improvement and useful craft.",
      "Not just critical: more precisely discerning, noticing what could work better.",
    ],
    clientLanguage:
      "You may find this part of you is satisfied when something has been made to work well and be of use.",
    questions: [
      "What do you enjoy getting exactly right?",
      "How do you know when something is good enough?",
    ],
  },
  Libra: {
    principle:
      "Air (mental, social) + Cardinal (initiating) = initiating connection and balance between people; ruled by Venus, so through fairness, beauty and relationship.",
    stereotypes: [
      "Not just indecisive: more precisely weighing every side before committing.",
      "Not just people-pleasing: more precisely attuned to what keeps a relationship fair.",
    ],
    clientLanguage:
      "You may find this part of you takes the lead in bringing people together and restoring balance.",
    questions: [
      "What does fairness mean to you in your closest relationships?",
      "When do you put your own preference forward, and when do you hold it back?",
    ],
  },
  Scorpio: {
    principle:
      "Water (feeling, receptive) + Fixed (sustaining, holding) = feeling held at depth and with intensity; traditionally ruled by Mars and in modern practice also by Pluto, so through commitment, privacy and transformation.",
    stereotypes: [
      "Not just secretive: more precisely protective of what is private and important.",
      "Not just obsessed with sex or power: more precisely drawn to depth, honesty and what lies beneath.",
    ],
    clientLanguage:
      "You may find this part of you prefers depth over breadth and commits fully once it trusts.",
    questions: [
      "Who has earned your full trust, and how did they earn it?",
      "What have you let go of that changed you?",
    ],
  },
  Sagittarius: {
    principle:
      "Fire (spirited, outgoing) + Mutable (adapting, ranging) = enthusiasm that roams toward the next horizon; ruled by Jupiter, so through meaning, exploration and belief.",
    stereotypes: [
      "Not just commitment-phobic: more precisely needing room to grow within any commitment.",
      "Not just tactless: more precisely valuing honesty and the bigger picture.",
    ],
    clientLanguage:
      "You may find this part of you is energised by exploring, whether through travel, study or new ideas.",
    questions: [
      "What belief or philosophy has guided you most so far?",
      "Where do you feel the pull toward something larger or further away?",
    ],
  },
  Capricorn: {
    principle:
      "Earth (tangible, practical) + Cardinal (initiating) = taking charge of practical reality and building it upward; ruled by Saturn, so through structure, discipline and long timescales.",
    stereotypes: [
      "Not just cold: more precisely reserved, showing care through reliability.",
      "Not just ambitious for status: more precisely committed to building something that lasts.",
    ],
    clientLanguage:
      "You may find this part of you takes responsibility early and thinks in terms of long-term structures.",
    questions: [
      "What are you building over the long term?",
      "How do you let yourself rest when there is always more to do?",
    ],
  },
  Aquarius: {
    principle:
      "Air (mental, social) + Fixed (sustaining) = holding firmly to ideas and principles about how people should live together; traditionally ruled by Saturn and in modern practice also by Uranus, so through systems, independence and reform.",
    stereotypes: [
      "Not just detached: more precisely caring through principle and the wider group.",
      "Not just rebellious: more precisely loyal to its own ideals, even against the crowd.",
    ],
    clientLanguage:
      "You may find this part of you stands firmly by its principles and sees things from a step back.",
    questions: [
      "Which communities or causes do you feel part of?",
      "Where do you need independence even within close relationships?",
    ],
  },
  Pisces: {
    principle:
      "Water (feeling, receptive) + Mutable (adapting, dissolving) = feeling that flows across boundaries; traditionally ruled by Jupiter and in modern practice also by Neptune, so through compassion, imagination and faith.",
    stereotypes: [
      "Not just escapist: more precisely needing regular contact with something beyond the everyday.",
      "Not just a victim: more precisely deeply empathic, which calls for good boundaries.",
    ],
    clientLanguage:
      "You may find this part of you is highly attuned to atmosphere and finds meaning through imagination or compassion.",
    questions: [
      "Where do you find a sense of connection to something larger than yourself?",
      "How do you tell your own feelings apart from those you pick up from others?",
    ],
  },
};

export type HouseTeaching = {
  /** Why the house means what it does, from first principles (its position relative to the horizon/meridian, its natural sign, the opposite house). 1–2 sentences. */
  derivation: string;
  /** 2 open questions about this life area. */
  questions: string[];
};

export const HOUSE_TEACHING: Record<number, HouseTeaching> = {
  1: {
    derivation:
      "The 1st is the rising sign itself, the part of the sky emerging over the eastern horizon at birth, so tradition reads it as the self coming into view; its natural sign is Aries (beginnings) and it faces the 7th, self opposite other.",
    questions: [
      "How do you tend to start things in your life?",
      "How has your sense of your own body and presence changed over time?",
    ],
  },
  2: {
    derivation:
      "The 2nd follows the self and supports it, so it describes what sustains you: resources, possessions and values; its natural sign is Taurus, and it faces the 8th, what is mine opposite what is shared.",
    questions: [
      "What makes you feel resourced and secure, beyond money?",
      "Which of your values do you feel most sure of?",
    ],
  },
  3: {
    derivation:
      "The 3rd is the near neighbourhood of the self, so it covers everyday movement, siblings and local learning; its natural sign is Gemini, and it faces the 9th, near knowledge opposite far horizons.",
    questions: [
      "What does your everyday mental and social world look like?",
      "How did your early relationships with siblings or peers shape how you speak up?",
    ],
  },
  4: {
    derivation:
      "The 4th lies at the bottom of the chart, under the Earth at birth, so it represents foundations, roots and the private base you return to; its natural sign is Cancer, and it faces the 10th, private opposite public.",
    questions: [
      "What does home mean to you, and where do you feel it?",
      "What did you inherit from your family that you want to keep?",
    ],
  },
  5: {
    derivation:
      "The 5th makes a harmonious trine to the 1st, so tradition saw it as a house of joy where the self flows outward in play, creativity, romance and children; its natural sign is Leo, and it faces the 11th, personal creation opposite collective hopes.",
    questions: [
      "What do you do purely for the pleasure of it?",
      "Where do you let yourself create without needing it to be useful?",
    ],
  },
  6: {
    derivation:
      "The 6th makes no classical aspect to the 1st (it is averse to it), so tradition linked it with what the self must manage rather than enjoy: daily work, routine, service and the body's upkeep; its natural sign is Virgo, and it faces the 12th.",
    questions: [
      "What daily routines keep you steady?",
      "How do you feel about the work you do day to day, paid or unpaid?",
    ],
  },
  7: {
    derivation:
      "The 7th is the sign setting on the western horizon at birth, exactly opposite the rising self, so it represents the other person in one-to-one relationships, both partners and open rivals; its natural sign is Libra.",
    questions: [
      "What qualities do you look for in close partners?",
      "What do your significant relationships tend to teach you about yourself?",
    ],
  },
  8: {
    derivation:
      "The 8th is the 2nd counted from the 7th, so it describes other people's resources and what is shared, and being averse to the 1st it was linked with things outside the self's control, such as endings and inheritance; its natural sign is Scorpio, and it faces the 2nd.",
    questions: [
      "How do you feel about sharing resources, trust or intimacy?",
      "What endings have changed you most?",
    ],
  },
  9: {
    derivation:
      "The 9th makes a trine to the 1st and is the 3rd counted from the 7th, so it extends local learning into distant journeys, higher study and belief; its natural sign is Sagittarius, and it faces the 3rd.",
    questions: [
      "What beliefs or philosophies have shaped how you live?",
      "Where in the world or in your mind do you feel drawn to explore?",
    ],
  },
  10: {
    derivation:
      "The 10th is the sign at or near the top of the chart, closest to where the Sun stands at midday, so it represents what is most visible: public role, reputation and achievement; its natural sign is Capricorn, and it faces the 4th, public opposite private.",
    questions: [
      "What role do you want to play in the wider world?",
      "How do you relate to authority, both holding it and answering to it?",
    ],
  },
  11: {
    derivation:
      "The 11th is the 2nd counted from the 10th and makes a supportive sextile to the 1st, so tradition saw it as the good spirit of allies, friends and hopes that sustain one's path; its natural sign is Aquarius, and it faces the 5th.",
    questions: [
      "Which friendships or groups help you become who you want to be?",
      "What hopes for the future do you carry?",
    ],
  },
  12: {
    derivation:
      "The 12th is the sign that rose just before the Ascendant, already above the horizon but out of view of the self, and averse to the 1st, so it holds what is hidden, solitary or undone; its natural sign is Pisces, and it faces the 6th.",
    questions: [
      "What do you need time alone for?",
      "What parts of yourself are easier to see in hindsight than in the moment?",
    ],
  },
};

export type AspectTeaching = { derivation: string; clientLanguage: string };

/** Keys: "conjunction" | "sextile" | "square" | "trine" | "opposition". derivation explains from geometry (dividing the circle by 1, 6, 4, 3, 2; same/compatible/clashing elements or modes). */
export const ASPECT_TEACHING: Record<
  "conjunction" | "sextile" | "square" | "trine" | "opposition",
  AspectTeaching
> = {
  conjunction: {
    derivation:
      "The circle divided by 1: the two bodies share the same place (0 degrees), usually the same sign and so the same element and mode, which tradition reads as two functions fused and acting as one.",
    clientLanguage:
      "You may notice these two parts of you are hard to tell apart, so when one is active the other comes along too.",
  },
  sextile: {
    derivation:
      "The circle divided by 6 (60 degrees): signs two apart, which pair compatible elements (fire with air, earth with water) but different modes, so tradition reads it as an easy cooperation that still needs some effort to activate.",
    clientLanguage:
      "You may find these two parts of you work well together once you consciously put them to use.",
  },
  square: {
    derivation:
      "The circle divided by 4 (90 degrees): signs three apart, which share a mode but have clashing elements, so both push in the same way from different natures, which tradition reads as friction that drives action and growth.",
    clientLanguage:
      "You may notice a tension between these two parts of you, and some people find that tension becomes a source of real motivation.",
  },
  trine: {
    derivation:
      "The circle divided by 3 (120 degrees): signs four apart, which share the same element in different modes, so tradition reads it as natural flow and ease, which can also mean the gift is taken for granted.",
    clientLanguage:
      "You may find these two parts of you cooperate so easily that the strength they give can go unnoticed.",
  },
  opposition: {
    derivation:
      "The circle divided by 2 (180 degrees): signs six apart, which share a mode and have complementary elements (fire with air, earth with water), so tradition reads it as a polarity seeking balance, often felt through other people.",
    clientLanguage:
      "You may notice yourself swinging between these two sides, or meeting one of them in other people, and some find balance comes from making room for both.",
  },
};
