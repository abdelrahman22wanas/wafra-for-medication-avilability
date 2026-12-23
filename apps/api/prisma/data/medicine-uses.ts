/**
 * Turns the drug class of the eg-drugs list ("antibiotic.quinolone") into what the medicine is used for.
 * The first rule that fits wins, so the special cases come first. A class that fits no rule gives no use:
 * an empty line on the site is better than a wrong one.
 */
import type { MedicineUse } from '@wafra/shared';
import { CORRECTIONS, MIXTURES, NAME_WORDS, SIMPLE } from './medicine-uses.ingredients.js';

/** The class in lower case with one space between words. "anti-acne" and "anti acne" both become "antiacne". */
export const classKey = (s: string) => s.toLowerCase().replace(/[^a-z0-9+]+/g, ' ').trim().replace(/\banti /g, 'anti');

const STEROID = String.raw`(gluco|cortico)?(corticoid|steroid|costeroid)`;
const RULES: [RegExp, ...MedicineUse[]][] = [
  // Drips, by what is in them
  [/^sterile solutions? .*dialysis/, 'DIALYSIS'],
  [/^sterile solutions? .*(amino|leucine|lipid|\boil|phospholip|copper)/, 'DRIP_FOOD'],
  [/^sterile solution/, 'DRIP_FLUIDS'],

  // Two uses in one product
  [/statin combined with ca channel/, 'CHOLESTEROL', 'BLOOD_PRESSURE'],
  [new RegExp(`(antibiotic|aminoglycoside).*${STEROID}|${STEROID} with anti(biotic|infective)`), 'BACTERIAL_INFECTION', 'INFLAMMATION'],
  [new RegExp(`antifungal.*${STEROID}`), 'FUNGAL_INFECTION', 'INFLAMMATION'],
  [/(antibiotic|quinolone).*(antiprotozoal|nitroimidazole)/, 'BACTERIAL_INFECTION', 'PARASITES'],
  [/antibiotic with mucolytic/, 'BACTERIAL_INFECTION', 'PHLEGM'],
  [/antifungal (and |)antibacterial|antibacterial antifungal/, 'FUNGAL_INFECTION', 'BACTERIAL_INFECTION'],
  [new RegExp(`${STEROID} with keratolytic`), 'INFLAMMATION', 'ROUGH_SKIN'],
  [/carbonic anhydrase/, 'GLAUCOMA', 'FLUID_RETENTION'],
  [/nsaid analgesic antibacterial/, 'PAIN_INFLAMMATION', 'BACTERIAL_INFECTION'],
  [/urinary analgesic/, 'URINARY_INFECTION'],
  // Words that a later rule would misread
  [/colony stim/, 'WHITE_CELLS'],
  [/thrombocythemia/, 'HIGH_PLATELETS'],
  [/parathyroid|calcimimetic/, 'OVERACTIVE_PARATHYROID'],
  [/antidiuretic$/, 'URINE_CONTROL'],
  [/osmotic diuretic/, 'BRAIN_PRESSURE'],
  [/vasopressin receptor 2/, 'LOW_SODIUM'],
  [/hypoxia inducible/, 'ANEMIA_KIDNEY'],
  [/pyrimidine synthesis/, 'RHEUMATIC_DISEASE'],
  [/ophthalmic immunomod/, 'DRY_EYES'],
  [/prostate tumor/, 'CANCER'],
  [/kidney stones recurrence/, 'KIDNEY_STONES'],
  [/cod liver|antitriglycerides/, 'OMEGA'],
  [/open appetite/, 'APPETITE'],
  [/iron chelating/, 'IRON_OVERLOAD'],
  [/garcinia/, 'WEIGHT_LOSS'],
  [/liposomal iron/, 'IRON_DEFICIENCY'],
  [/^vit c serum/, 'SKIN_CARE'],
  [/antidiarrh?\w* antiprotozoal|antiprotozoal antidiarrh/, 'DIARRHEA', 'PARASITES'],
  [/orthostatic hypotension|antihypotens|\bhypotension/, 'LOW_BLOOD_PRESSURE'],
  [/smoking cessation/, 'SMOKING'],
  [/addiction/, 'ADDICTION'],
  [/antidote|toxicity|chelating agents?$/, 'ANTIDOTE'],
  [/wilson/, 'RHEUMATIC_DISEASE', 'ANTIDOTE'],

  // Baby milk and food
  [/milk products|milk formula|infant formula|follow up formula|growing formula|lactose free milk|allergenic milk|extra care milk/, 'BABY_MILK'],
  [/sweet[e]?ner|sugar substitute|diet sugar|stevia/, 'SWEETENER'],
  [/^cereals|nutritive powder/, 'NUTRITION'],

  // Skin, hair and mouth
  [/diaper|\bdiaber rash|\bdiper|nappy|napkin/, 'DIAPER_RASH'],
  [/sun ?(block|scre)|sub block|sun protection/, 'SUN_PROTECTION'],
  [/dandruff/, 'DANDRUFF'],
  [/\blice\b|antilice/, 'LICE'],
  [/scabic/, 'SCABIES'],
  [/hair removal/, 'HAIR_REMOVAL'],
  [/hirsutism/, 'EXCESS_HAIR'],
  [/hair ?(loss|fall)|hairloss|falling|hair regrowth|alopecia|hair fallen/, 'HAIR_LOSS'],
  [/^(?!.*(vitamin|supplement|nails)).*(\bhair|hare care|scalp|shampoo|conditioner leave|leave in cond)/, 'HAIR_CARE'],
  [/psoria/, 'PSORIASIS'],
  [/vitiligo/, 'VITILIGO'],
  [/eczema/, 'ECZEMA'],
  [/\bacne|antiacne/, 'ACNE'],
  [/antiulcer.*mouth|mouth.*ulcer|oral.*ulcer|mouth ?wash|mouth|tooth ?paste|tooth gel|^oral (care|gel|spray|rinse|fresh|and throat|cavity)|dental spray|breath|cavity fighter|gargle|oropharyngeal/, 'MOUTH_CARE'],
  [/dental (local )?an[a]?esthetic|anthelmentic dental/, 'NUMBING'],
  [/eye ?contour|eye countor|dark circles/, 'EYE_CONTOUR'],
  [/vagina|vaganial|feminin|feminie|intimate?\b|women need/, 'FEMININE_CARE'],
  [/a?nal fissure|ha?emm?or+r?h?oid|heamor+oid|\bpiles\b|anorectal/, 'PILES'],
  [/\bscars?\b|antiscar/, 'SCARS'],
  [/stretch mark/, 'STRETCH_MARKS'],
  [/\bburns?\b|\bwounds?\b|bed sores/, 'WOUNDS_BURNS'],
  [/whiten|whiting|lightening|pigment/, 'DARK_SPOTS'],
  [/wrinkle|antiaging|antiageing|firming|rejuvenat/, 'WRINKLES'],
  [/^(?!.*(inflammat|corticoid)).*(emol+i|emulient|moistur|moisturi|moistr|moisteur|moisur|mositur|hydrating lotion)/, 'DRY_SKIN'],
  [/deodorant|antipre?spirant|foot odour|sweat rash/, 'SWEAT_ODOR'],
  [/nail (care|polish)/, 'NAIL_CARE'],
  [/keratolytic|peeling/, 'ROUGH_SKIN'],
  [/massage|message (cream|spray)/, 'MASSAGE'],
  [/healing|panthenol( 5)?( cream)?$|skin repair/, 'WOUNDS_BURNS'],
  [/^(?!.*(throat|joint)).*(soothing|sooth|calamine)/, 'SKIN_SOOTHING'],
  [/antiseptic|disinfect|topical bactericidal/, 'ANTISEPTIC'],
  [/antiprurit/, 'ITCHING'],
  [/\bskin (care|acre|cream|lotion|gel|serum|cleanser|wash|pelar|emol)|^(face|facial|foaming facial|cleans|body|soap|serum|baby c|bsby|shower|cosmetic|lips? care|foot care|feet care|lotion|exfoliating)/, 'SKIN_CARE'],

  // Women, men and family
  [/contracept|\biud\b|spermicide/, 'CONTRACEPTION'],
  [/premature ej|^delay|for men delay/, 'PREMATURE_EJACULATION'],
  [/lactagog|lactagauge|lactogog|breast ?feeding|milk production|lactating mothers|^lactation/, 'BREASTFEEDING'],
  [/fertil|ovulation|spermatogen|oligosperm/, 'FERTILITY'],
  [/aphrodisiac|tonic for men|sexual tonic|\bmen s? ?health|^for men|male health/, 'MENS_HEALTH'],
  [/menstrual pain/, 'PERIOD_PAIN'],
  [/menopaus|hormone replacement|estrogene? replacement|menstrual|^estrogens?$|female (sex )?hormones|estrogen and progest/, 'WOMENS_HORMONES'],
  [/progest(erone|agen|ogen|rone)|progestogens/, 'PROGESTERONE'],
  [/labour inducer|uterotonic/, 'LABOR'],
  [/uterine relax/, 'EARLY_LABOR'],
  [/^androgen|synthetic androgen/, 'LOW_TESTOSTERONE'],
  [/women health|woman health/, 'WOMENS_HEALTH'],

  // Infections
  [/h pylori/, 'STOMACH_BACTERIA'],
  [/tubercul/, 'TUBERCULOSIS'],
  [/hepatitis/, 'HEPATITIS'],
  [/antimalarial antirheum/, 'MALARIA', 'RHEUMATIC_DISEASE'],
  [/malaria/, 'MALARIA'],
  [/\buti\b|urinary (tract infection|antibacterial|analgesic antiseptic)|urinary tract health/, 'URINARY_INFECTION'],
  [/anthelm|antihelm|antiparasit|antiprotoz|am[o]?ebi/, 'PARASITES'],
  [/antifung/, 'FUNGAL_INFECTION'],
  [/interferon beta/, 'MULTIPLE_SCLEROSIS'],
  [/antiviral|antiretro|herpes|chicken pox/, 'VIRAL_INFECTION'],
  [/antibiotic|antiboitic|antibact|antibect|penici|cephalo|carbapenem|bactericidal|impetigo|antiinfective$/, 'BACTERIAL_INFECTION'],
  [/vaccine/, 'VACCINE'],
  [/immunoglob|\biv ig\b|antitetanus|antitoxin/, 'ANTIBODIES'],

  // Stomach and bowel
  [/ulcerative colitis|intestinal antiinflam/, 'COLITIS'],
  [/antacid with antiflatulent|antiflatulent antacid/, 'STOMACH_ACID', 'GAS'],
  [/antacid|antiacid|peptic|proton pump|\bppi\b|h2 blocker|h2 receptors? blocker|famotidine|^antiulcer/, 'STOMACH_ACID'],
  [/antiflatul|antigas|anticolic|colic|antibloat|carminative/, 'GAS'],
  [/rehydration|\bors\b|\bo r s\b|electrolyte|dehydration/, 'DEHYDRATION'],
  [/diarrh/, 'DIARRHEA'],
  [/laxative|constipation|costipation/, 'CONSTIPATION'],
  [/antiemetic|nausea/, 'NAUSEA'],
  [/lactas/, 'LACTOSE'],
  [/prebiotic|peribiotic|probiotic|synbiotic|lactobac|reuteri/, 'GUT_BACTERIA'],
  [/urinary.*antispasm|antispasm.*urinary|bladder|urge incontinence/, 'OVERACTIVE_BLADDER'],
  [/antispas|antispam|spasmolytic|irritable|\bcolon\b/, 'BOWEL_CRAMPS'],
  [/digest|\bgit\b|motility stim|prokinetic|gastrointest|intestin/, 'DIGESTION'],
  [/jaundice/, 'JAUNDICE'],
  [/liver|hepatoprot|farnesoid/, 'LIVER'],
  [/choler|chole(cyst|lith)/, 'BILE'],

  // Heart and blood
  [/pulmonary hypertension|endothelian|prostacyclin receptor/, 'LUNG_PRESSURE'],
  [/antiarrh?ythm|antitachy/, 'HEART_RHYTHM'],
  [/heart failure|cardiotonic|neprilysin|cardiac stimulant/, 'HEART_FAILURE'],
  [/antiangin|antiischemic|organic nitrate|heart rate lowering|decrease heart rate/, 'CHEST_PAIN'],
  [/antihyperten|antihyper ten|calcium channel blocker$|beta block|^hypertension|treatment of hypertension/, 'BLOOD_PRESSURE'],
  [/diuretic/, 'FLUID_RETENTION'],
  [/hyperlipid|hypolipid|cholesterol|statins|dyslipid|bile acid seq/, 'CHOLESTEROL'],
  [/antihemorrh|fibrinolytics inhib|coagulation factor(?! inhib)|h(a)?emophil|haemostat|vitamin k bleeding/, 'BLEEDING'],
  [/coagula|antiplat|platelet (agg|inhib)|antithromb|thrombolytic|plasminogen/, 'BLOOD_CLOTS'],
  [/thrombocyt/, 'LOW_PLATELETS'],
  [/an[a]?emia|iron\b|iro supp|ferr|h[ae]+matin|hematenic|antian[a]?emic|hemoglobin|haemoglobin|red blood/, 'IRON_DEFICIENCY'],
  [/erythropoi/, 'ANEMIA_KIDNEY'],
  [/cerebr|cebral/, 'BRAIN_CIRCULATION'],
  [/veno(us|ton)|vein|varicose|vasoprotect|vascular protect|capillary|angioprot/, 'VEINS'],
  [/blood circulation/, 'CIRCULATION'],

  // Hormones and metabolism
  [/antihypoglyc/, 'LOW_SUGAR'],
  [/antidiab|insulin|glp 1|^diabetes$|alpha glucosidase|oral antidiab/, 'DIABETES'],
  [/diabetic neurop|neuropath/, 'NERVE_PAIN'],
  [/antithyroid/, 'OVERACTIVE_THYROID'],
  [/thyroid/, 'UNDERACTIVE_THYROID'],
  [/osteoporosis/, 'OSTEOPOROSIS'],
  [/human growth hormone/, 'GROWTH'],
  [/weight|weigh loss|obesity|slimming|fat burn/, 'WEIGHT_LOSS'],
  [/prolactin/, 'HIGH_PROLACTIN'],
  [/phosphate binder|hyperphosph/, 'HIGH_PHOSPHATE'],
  [/potassium binder/, 'HIGH_POTASSIUM'],

  // Urine
  [/prostat|urination difficulty|bph|alpha reductase/, 'PROSTATE'],
  [/oxaluria|lithiasis|urolith|renal stone|kidney stone|alkaliz|alkalin/, 'KIDNEY_STONES'],
  [/kidney/, 'KIDNEYS'],

  // Allergy, cough and breathing
  [/antiglauc|antiglucoma|intra occular/, 'GLAUCOMA'],
  [/mydriatic/, 'PUPIL'],
  [/ophthalmic antihist|corneal vascul|ophthalmic decong/, 'EYE_ALLERGY'],
  [/eye lubric|artificial tears|dry eye|lubricant eye/, 'DRY_EYES'],
  [/contact lens/, 'CONTACT_LENSES'],
  [/ear ?wax|wax removal/, 'EAR_WAX'],
  [/allerg.*(decongest|vasoconstr)|antihistamin.*decongest/, 'ALLERGY', 'BLOCKED_NOSE'],
  [/bronch|asthma|long acting beta|\bcopd/, 'ASTHMA'],
  [/\bcold\b|antiflu\b/, 'COLD_FLU'],
  [/antituss.*expector|expector.*antituss/, 'COUGH', 'PHLEGM'],
  [/^mucolytic|expectorant$|wet cough|^expectorant|muco reg/, 'PHLEGM'],
  [/co?ug?h|co[u]?ph\b|cogh|couch|antituss|ivy lea/, 'COUGH'],
  [/sea ?water|nasal (care|wash|gel)|isotonic nasal|nasal cavity|hypertonic nasal/, 'NOSE_CARE'],
  [/nasal (cong|decong)|^decongestant/, 'BLOCKED_NOSE'],
  [/throat|lozenge/, 'SORE_THROAT'],
  [/antiemet.*antihist|vertigo/, 'VERTIGO'],
  [/antihistam|antiallerg|ant allerg|mast cell|^h1 (antag|recept)|selective h1/, 'ALLERGY'],

  // Brain and nerves
  [/epilep|epilip|convuls/, 'EPILEPSY'],
  [/migraine/, 'MIGRAINE'],
  [/antipsych|antiphsych|phsychotic|antiphychotic|schizo/, 'PSYCHOSIS'],
  [/mood stab/, 'BIPOLAR'],
  [/antidepress|serotonin reup|\bssri/, 'DEPRESSION'],
  [/anxiol|anixol|hypnotic/, 'ANXIETY_SLEEP'],
  [/sleep|insomnia|melatonin/, 'SLEEP'],
  [/attention deficit|\badhd/, 'ADHD'],
  [/parkins/, 'PARKINSON'],
  [/alzheim/, 'ALZHEIMER'],
  [/wakeful/, 'SLEEPINESS'],
  [/sclerosis$/, 'MULTIPLE_SCLEROSIS'],
  [/nootrop|brain|cogn|memory|\bmind boost/, 'BRAIN_SUPPORT'],

  // Pain, joints and immunity
  [/general ana?esth|inhalation ana?esth|halogenated ana?esth|^ana?esth|neuromuscular block(er|ing)/, 'ANESTHESIA'],
  [/eye surgery/, 'EYE_SURGERY'],
  [/local ana?esth|topical ana?esth/, 'NUMBING'],
  [/gout/, 'GOUT'],
  [/muscle relax/, 'MUSCLE_SPASM'],
  [/opioid|^narcotic/, 'STRONG_PAIN'],
  [/chondro|osteoarth|orthoarth|antirheumatic|antireumatic|antiosteo|rheumatic|rhumat|arth?rit|artharit|joint|cartilage|viscosup/, 'JOINTS'],
  [/janus|tnf|tumor necrosis|il 17a|costimulation/, 'RHEUMATIC_DISEASE'],
  [/antipyretic|mild analgesic/, 'PAIN_FEVER'],
  [/nsaid/, 'PAIN_INFLAMMATION'],
  [/analges|\bpain\b/, 'PAIN'],
  [/antied|antioed|antineoed|antiodem|proteolytic|antiinflam\w* (enzym|digest)/, 'SWELLING'],
  [/gluco ?corticoid|corticosteroid|adrenocort|adenocort|cortico|cortisone/, 'INFLAMMATION'],
  [/antiinflam|antiphlog/, 'PAIN_INFLAMMATION'],
  [/immunosup|graft/, 'IMMUNE_SUPPRESSION'],
  [/antineop|anticancer|antitumor|tyrosine|egfr|aromatase|proteasome|chemother|kinase inhib|myelodys|osteosarc/, 'CANCER'],

  // Vitamins and other supplements
  [/omega|omege|fish oil|cod liver|evening primrose/, 'OMEGA'],
  [/calci(um|am)|\bca vitd/, 'CALCIUM'],
  [/bone/, 'BONES'],
  [/appeti/, 'APPETITE'],
  [/^(?!.*(multi|b complex|ace)).*(vit(amin)? ?d|vitd|d3)/, 'VITAMIN_D'],
  [/fol(ic|ate|ic) ?|folicacid|methylfol/, 'FOLIC_ACID'],
  [/^(?!.*(multi|mulit|maltiv)).*(vit(amin)? ?c\b|b complex bitamin c)/, 'VITAMIN_C'],
  [/^(?!.*(multi|nerv|neurot)).*(vit(amin)? ?b|b complex|\bb12)/, 'VITAMIN_B'],
  [/neurot(rop|on)|nerv(e|ous)/, 'NERVE_SUPPORT'],
  [/^vitamin e/, 'VITAMIN_E'],
  [/^vitamin k/, 'VITAMIN_K'],
  [/^vitamin a/, 'VITAMIN_A'],
  [/m\w*l\w*ti ?-?vi|mul\w*vi|mutivit|vitamins?|miner|minir|for growth/, 'VITAMINS'],
  [/magn/, 'MAGNESIUM'],
  [/zinc supp|^zinc$/, 'ZINC'],
  [/potassium supp|^potassium$/, 'POTASSIUM'],
  [/immun|lactofer|lactoffer/, 'IMMUNITY'],
  [/antiox/, 'ANTIOXIDANT'],
  [/biotin/, 'HAIR_SKIN_NAILS'],
  [/nails/, 'HAIR_SKIN_NAILS'],
  [/collagen/, 'HAIR_SKIN_NAILS'],
  [/amino ?acid|protien|protein/, 'NUTRITION'],
  [/s\w+pl\w*ment|suplemnt|food supp|herbal|nutraceut|^supplem|ginseng|^general tonic|^tonics/, 'SUPPLEMENT'],

  // Classes that only a few products have
  [/^drinks|chamomile caraway/, 'HERBAL_DRINK'],
  [/nasal spray/, 'NOSE_CARE'],
  [/respirat/, 'COUGH'],
  [/enzyme (repl|ther)|enzymatic|amylase|antiproteolytic|antiswelling/, 'SWELLING'],
  [/silicon gel|scares/, 'SCARS'],
  [/coenzyme|alpha lipoic|^selenium/, 'ANTIOXIDANT'],
  [/muscle function/, 'MAGNESIUM'],
  [/intra articular|condro|glucosamin$/, 'JOINTS'],
  [/tissue adhesive|^hydrogel|chronic ulcers/, 'WOUNDS_BURNS'],
  [/stress/, 'STRESS'],
  [/cranberry|urinary system/, 'URINARY_INFECTION'],
  [/eye (health|care)|normal vision/, 'EYE_SUPPORT'],
  [/nipple/, 'NIPPLE_CARE'],
  [/^milk$|soy milk/, 'BABY_MILK'],
  [/skin renewal|skin regener|niacinamide|all skin types|nourishing cream|overnight|eyelid cleanser/, 'SKIN_CARE'],
  [/after laser/, 'SKIN_SOOTHING'],
  [/rough dry skin/, 'DRY_SKIN'],
  [/contour cream/, 'EYE_CONTOUR'],
  [/^styling|hair shaft/, 'HAIR_CARE'],
  [/antidiper/, 'DIAPER_RASH'],
  [/antimucolytic/, 'PHLEGM'],
  [/heamoglobin/, 'IRON_DEFICIENCY'],
  [/multivut|stimulant tonic/, 'VITAMINS'],
  [/apple vinegar|morinda|^diet|source of fibers|heart health|turmeric|^flavonoids|normal body energy/, 'SUPPLEMENT'],

  // In hospital
  [/contrast/, 'IMAGING'],
  [/ringer|normal saline|^saline|parenteral sol|parenteral rehy|plasma expander/, 'DRIP_FLUIDS'],
  [/albumin/, 'LOW_PROTEIN'],
  [/^water|purified water|water for inj|solvent/, 'DILUTING'],
  [/irrigation/, 'WASHING'],
  [/lubricant|lubricating/, 'LUBRICANT'],
];

export interface UseSource {
  name_en: string;
  drug_class: string | null;
  scientific: string | null;
}

/** From the class alone. */
export function usesOfClass(drugClass: string | null): MedicineUse[] {
  const key = classKey(drugClass ?? '');
  const [, ...uses] = RULES.find(([words]) => words.test(key)) ?? [null];
  return uses as MedicineUse[];
}

const contents = (r: UseSource) => (r.scientific ?? '').toLowerCase().replace(/\s*\+\s*/g, '+').trim();
/** Products with the same ingredients, in any order. */
const recipe = (r: UseSource) => contents(r).split('+').sort((a, b) => a.localeCompare(b)).join('+');

function match(rules: typeof SIMPLE, r: UseSource) {
  const name = r.name_en.toLowerCase();
  const rule = rules.find(([inside, words]) => inside.test(contents(r)) && (words === null || words.test(name)));
  return rule && (rule.slice(2) as MedicineUse[]);
}

/** What the source itself says: a correction, or else the class. */
function stated(r: UseSource) {
  const corrected = match(CORRECTIONS, r);
  if (corrected) return corrected;
  return usesOfClass(classKey(r.drug_class ?? '').startsWith('sterile solution') ? `${r.drug_class} ${contents(r)}` : r.drug_class);
}

/** Same order as `rows`. An empty list means that nothing in the source says what the product is for. */
export function usesOfAll(rows: UseSource[]): MedicineUse[][] {
  const first = rows.map(stated);
  const seen = new Map<string, Map<string, number>>();
  rows.forEach((r, i) => {
    if (!first[i].length || !contents(r)) return;
    const counts = seen.get(recipe(r)) ?? new Map<string, number>();
    counts.set(first[i].join(), (counts.get(first[i].join()) ?? 0) + 1);
    seen.set(recipe(r), counts);
  });
  /** At least two other products with these ingredients, and four of five of them agree. */
  const sameRecipe = (r: UseSource) => {
    const counts = [...(seen.get(recipe(r)) ?? [])].sort((a, b) => b[1] - a[1]);
    const total = counts.reduce((sum, [, n]) => sum + n, 0);
    return total >= 2 && counts[0][1] / total >= 0.8 ? (counts[0][0].split(',') as MedicineUse[]) : [];
  };
  return rows.map((r, i) => {
    if (first[i].length || match(CORRECTIONS, r)) return first[i];
    const same = sameRecipe(r);
    if (same.length) return same;
    const mixture = MIXTURES.filter(([inside]) => inside.test(contents(r))).map(([, use]) => use);
    if (mixture.length) return mixture;
    const word = NAME_WORDS.find(([words]) => words.test(r.name_en.toLowerCase()));
    return word ? [word[1]] : (match(SIMPLE, r) ?? []);
  });
}
