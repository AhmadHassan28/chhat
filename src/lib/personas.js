// Personas (CLAUDE.md §3 P0-3, §8): Ammi (default), PTV Anchor, Gen Z.
// Every message key has 2–3 variants per persona, in Roman Urdu and English.
// The variant is picked deterministically from the date + key, so the line
// changes every day but stays the same all day (and on every device).
//
// House rules: kind humour only. No insults, nothing about bodies or
// religion, no stereotypes beyond Ammi's loving scolding.
// Placeholders: {time} {day} {start} {finish}

export const PERSONA_IDS = ['ammi', 'anchor', 'genz']
export const DEFAULT_PERSONA = 'ammi'
export const PERSONA_EMOJI = { ammi: '👩‍👧', anchor: '📺', genz: '😎' }

export const MESSAGE_KEYS = [
  'headline.high', 'headline.mid', 'headline.low', 'headline.none',
  'headlineKal.high', 'headlineKal.mid', 'headlineKal.low', 'headlineKal.none',
  'bringIn', 'razaiDay', 'khidki.open', 'khidki.short', 'khidki.closed', 'wind', 'rain',
  'deadline.ok', 'deadline.impossible', 'feedback.wet', 'pakoray.high', 'pakoray.low',
  'dhoop', 'dhoop.none', 'razaiNikalna.high', 'razaiNikalna.low', 'chai.high', 'chai.low',
]

export const MESSAGES = {
  ur: {
    ammi: {
      'headline.high': [
        'Kapray abhi daal do, warna shaam ko geelay hi pehnoge!',
        'Aaj dhoop achhi hai — saari machine aaj hi chala lo, beta.',
        'Aise din roz nahi aate. Balti uthao aur chhat par chalo!',
      ],
      'headline.mid': [
        'Halke kapray daal do, bhaari wale kal ke liye rakho.',
        'Din theek hai, magar jeans ka bharosa nahi. Pehle kurtay daalo.',
        'Thori dhoop hai — jaldi daalo aur waqt par utaar lena.',
      ],
      'headline.low': [
        'Aaj sirf zaroori kapray. Baaqi kal, meri baat suno.',
        'Mushkil din hai beta, uniform andar pankhe ke neeche sukhao.',
      ],
      'headline.none': [
        'Aaj andar hi sukhao, baadal dekh rahe ho?',
        'Aaj kapray mat dho, warna ghar mein geelay kapron ka mela lag jayega.',
        'Aaj line khaali rakho. Kal dekhenge.',
      ],
      'headlineKal.high': [
        'Kal zabardast din hai — raat ko hi kapray alag kar lo!',
        'Kal subah machine lagani hai, yaad rakhna. Dhoop achhi hogi.',
      ],
      'headlineKal.mid': [
        'Kal theek theek din hai — halke kapray tayyar rakho.',
        'Kal thori dhoop milegi. Kurtay dho lena, kambal nahi.',
      ],
      'headlineKal.low': [
        'Kal bhi mushkil hai. Zaroori kapray hi dhona.',
        'Kal ka bharosa nahi beta, uniform aaj hi istri kar lo.',
      ],
      'headlineKal.none': [
        'Kal bhi line khaali. Andar sukhane ka intezam karo.',
        'Kal dhulai band. Pankha aur stand tayyar rakho.',
      ],
      bringIn: [
        '{time} se pehle utaar lena, shaam ki nami sab kharab kar degi!',
        '{time} tak kapray andar — phir na kehna kisi ne bataya nahi.',
      ],
      razaiDay: [
        '{day} ko razai dhoop mein daalni hai. Kab se keh rahi hoon!',
        'Razai bhi uthao — {day} ki dhoop uske liye hai.',
      ],
      'khidki.open': [
        'Khidkiyan khol do, thori taaza hawa aane do.',
        '{time} baje khidki kholo, kamra saans le lega.',
      ],
      'khidki.short': [
        'Sirf {time} baje thori der khidki kholna, phir band.',
        'Khidki zara si kholo, poori nahi — hawa saaf nahi hai. {time} behtar hai.',
      ],
      'khidki.closed': [
        'Aaj khidkiyan band hi rakho. Kholni ho to {time} baje, thori der.',
        'Smog dekha hai bahar? Khidki band. Bas {time} baje do minute.',
      ],
      wind: [
        'Hawa tez hai — dupatta padosi ki chhat par na chala jaye. Clip lagao!',
        'Aaj har kapre par chimti lagana, warna gali mein dhoondte phiroge.',
      ],
      rain: [
        'Baarish aa rahi hai — {time} se pehle sab andar!',
        'Baadal garaj rahe hain beta, kapray chhat par mat chhodna.',
      ],
      'deadline.ok': [
        '{start} tak dho kar daal do — {finish} tak sookh jayega.',
        'Bas {start} tak line par hona chahiye, {finish} tak tayyar.',
      ],
      'deadline.impossible': [
        'Dhoop se nahi hoga beta — andar pankhe ke neeche sukhao ya istri karo.',
        'Itni jaldi nahi sookhega. Doosra jora nikal lo, ya istri ka plan banao.',
      ],
      'feedback.wet': [
        'Oho, abhi geela hai? Thora aur sabar — agli baar behtar bataungi.',
        'Maaf karna beta, agli dafa andaza theek hoga.',
      ],
      'pakoray.high': ['Aaj pakoray banenge, besan nikalo!', 'Aise mausam mein chai ke saath pakoray na hon to kya faida?'],
      'pakoray.low': ['Aaj pakoray nahi, dhoop ka faida uthao.', 'Pakoray kisi aur din — aaj kapray zaroori hain.'],
      dhoop: ['{time} baje chhat par baith jao, dhoop seko. Phone neeche rakh ke!', 'Dhoop {time} baje sab se achhi hai — chai le kar upar aa jao.'],
      'dhoop.none': ['Aaj dhoop sekne wali nahi. Shawl odh lo aur andar raho.', 'Aaj dhoop ka intezar mat karo, garam chai bana leti hoon.'],
      'razaiNikalna.high': ['Pata hai thand hai, magar uth jao beta — naashta thanda ho raha hai.', 'Razai se nikalna mushkil hai, phir bhi school ka waqt nahi badlega.'],
      'razaiNikalna.low': ['Aaj subah utni thand nahi. Koi bahana nahi chalega!', 'Subah theek hai — jaldi utho, dhoop ka din hai.'],
      'chai.high': ['Aaj do cup chai banegi, ek tumhare abbu ke liye.', 'Aise mausam mein chai na ho to ghar ghar nahi lagta.'],
      'chai.low': ['Chai to roz banti hai, aaj ek cup hi kaafi hai.', 'Aaj chai halki rakho, dopahar garam hogi.'],
    },
    anchor: {
      'headline.high': [
        'Naazireen, aaj dhulai ka imkaan nihayat roshan hai.',
        'Mausmiyat ke mutabiq aaj kapron ke sookhne ke halaat behtareen hain.',
        'Ahl-e-khana ko mashwara hai ke aaj dhulai mukammal kar lein.',
      ],
      'headline.mid': [
        'Naazireen, aaj halke kapron ke liye halaat mauzoon hain.',
        'Mausam mutawazin hai; bhaari kapron ke liye intezar behtar hoga.',
      ],
      'headline.low': [
        'Aaj dhulai ke halaat kamzor hain. Sirf zaroori kapre dhoye jayen.',
        'Mahireen ke mutabiq aaj kapron ka sookhna mushkil rahega.',
      ],
      'headline.none': [
        'Naazireen, aaj chhat par kapre phelane se guraiz karein.',
        'Aaj dhulai ka koi imkaan nahi. Aap ka shukriya.',
      ],
      'headlineKal.high': [
        'Kal ke liye pesh-goi: dhulai ka imkaan nihayat roshan.',
        'Naazireen, kal ki dhoop dhulai ke liye behtareen rahegi.',
      ],
      'headlineKal.mid': [
        'Kal mausam mutawazin rahega; halke kapre dhoye ja sakte hain.',
        'Kal ki pesh-goi: jazvi dhoop, mehdood dhulai.',
      ],
      'headlineKal.low': ['Kal bhi dhulai ke halaat kamzor rahenge.', 'Kal ke liye mashwara: sirf zaroori kapre.'],
      'headlineKal.none': ['Kal bhi chhat par kapre na phelane ka mashwara hai.', 'Kal dhulai ka imkaan na hone ke barabar hai.'],
      bringIn: [
        'Kapre {time} se pehle utaar liye jayen. Shaam ko nami mein izafa mutawaqqe hai.',
        'Ahl-e-khana {time} tak kapre andar le aayen.',
      ],
      razaiDay: [
        'Is hafte razai ko dhoop dikhane ke liye {day} ka din mauzoon tareen hai.',
        'Naazireen, razai ke liye {day} ki dhoop sab se behtar rahegi.',
      ],
      'khidki.open': ['Hawa ka mayaar qabil-e-qubool hai; khidkiyan kholi ja sakti hain.', 'Taaza hawa ke liye {time} ka waqt mauzoon hai.'],
      'khidki.short': [
        'Hawa ka mayaar darmiyana hai; khidki {time} baje mukhtasar waqt ke liye kholi jaye.',
        'Mashwara hai ke khidki sirf {time} baje thori der kholi jaye.',
      ],
      'khidki.closed': [
        'Hawa ka mayaar kharab hai. Khidkiyan band rakhi jayen; nisbatan behtar waqt {time} hai.',
        'Smog ki surat-e-haal barqarar hai. Zaroorat ho to {time} baje mukhtasar waqt ke liye.',
      ],
      wind: [
        'Tez hawaon ka imkaan hai. Dupatte aur halke kapre mehfooz kar liye jayen.',
        'Mausmiyat: tez jhakkar. Chimtiyon ka istemal yaqeeni banaya jaye.',
      ],
      rain: [
        'Mausmiyat ke mutabiq baarish mutawaqqe hai. Kapre {time} se pehle andar.',
        'Baarish ka imkaan hai. Ahl-e-khana kapre chhat par na chhorein.',
      ],
      'deadline.ok': [
        'Kapre {start} tak dho kar phela diye jayen; {finish} tak sookhne ka imkaan hai.',
        'Mashwara: {start} tak dhulai, {finish} tak tayyari.',
      ],
      'deadline.impossible': [
        'Afsos, muqarrara waqt tak dhoop mein sookhna mumkin nahi. Mutabadil intezam karein.',
        'Naazireen, is waqt tak kapra sookhne ka imkaan nahi. Istri ka mashwara diya jata hai.',
      ],
      'feedback.wet': [
        'Hum ghalat andaze par maazrat khwah hain. Agli dafa behtar pesh-goi ki jayegi.',
        'Idara maazrat chahta hai. Aap ka feedback darj kar liya gaya hai.',
      ],
      'pakoray.high': ['Mausam pakoron ke liye nihayat mauzoon hai.', 'Naazireen, aaj shaam pakoron ka imkaan roshan hai.'],
      'pakoray.low': ['Aaj pakoron ka imkaan kam hai.', 'Pakoron ke liye mausam ghair mauzoon hai.'],
      dhoop: ['Dhoop sekne ka mauzoon tareen waqt {time} hai.', 'Naazireen, {time} ke dauraan dhoop khushgawar rahegi.'],
      'dhoop.none': ['Aaj dhoop sekne ke imkanaat mehdood hain.', 'Mausmiyat: aaj dhoop ka koi mauzoon waqt mayassar nahi.'],
      'razaiNikalna.high': ['Subah sardi ki shiddat ke baais razai se nikalna dushwar hoga.', 'Naazireen, subah ki thand ghair mamooli hai. Himmat se kaam lein.'],
      'razaiNikalna.low': ['Subah ka darja-e-hararat qabil-e-bardasht hai.', 'Aaj razai se bar-waqt nikalne mein koi rukawat nahi.'],
      'chai.high': ['Aaj chai ki talab mein numayan izafa mutawaqqe hai.', 'Mausam chai ke liye nihayat saazgaar hai.'],
      'chai.low': ['Chai ki talab maamool ke mutabiq rahegi.', 'Aaj chai ka mayaar mamool par hai.'],
    },
    genz: {
      'headline.high': [
        'Bestie, aaj ka drying arc lowkey iconic hai ☀️',
        'Sun said: main character energy. Kapray daal do fr.',
        'Aaj ki dhoop? 10/10, no notes.',
      ],
      'headline.mid': ['Mid day hai, but kurtay toh slay kar lenge.', 'Vibes theek hain — light kapray only, jeans ko rest do.'],
      'headline.low': ['Ngl aaj ka din thora sus hai 👀 sirf zaroori kapray.', 'Drying ka scene weak hai. Uniform andar fan ke neeche.'],
      'headline.none': ['Fog said: not today 💀', 'Aaj line khaali — weather ne ghost kar diya 👻', 'Nope. Aaj indoor drying era.'],
      'headlineKal.high': ['Kal ka forecast? Absolute banger ☀️ machine ready rakho.', "Kal ki dhoop is gonna eat. Kapray abhi se alag kar lo."],
      'headlineKal.mid': ['Kal mid vibes. Light laundry, chill.', 'Kal theek-thaak — kurtay ka din, jeans ka nahi.'],
      'headlineKal.low': ['Kal bhi sus 👀 sirf essentials.', "Kal ka weather giving 'maybe'. Plan B ready."],
      'headlineKal.none': ["Kal bhi no. Weather ne 'seen' kar ke chhod diya 💀", 'Kal = indoor drying era, part 2.'],
      bringIn: ['{time} se pehle kapray andar, warna shaam ki nami ruin kar degi.', 'Reminder: {time} tak laundry rescue mission 🫡'],
      razaiDay: ['{day} = razai ka spa day ☀️', 'Razai ko {day} ko dhoop dikhao, it deserves it.'],
      'khidki.open': ['Air quality actually decent hai, khidki khol do.', '{time} baje khidki kholo, fresh air era.'],
      'khidki.short': ['Khidki {time} baje thori der — quick fresh-air sesh.', 'Air mid hai — {time} baje short break, phir band.'],
      'khidki.closed': ['Smog apne villain era mein hai. Khidki band; best shot {time} baje.', 'Bahar ki hawa? Hard pass. Kholni ho toh {time} baje, briefly.'],
      wind: ['Hawa itni tez ke dupatta padosi ke ghar shift ho jaye 💨 clip lagao.', 'Wind is wilding — har kapre ko chimti ki security do.'],
      rain: ['Rain incoming 🌧️ {time} se pehle sab andar, no cap.', 'Baarish ka plot twist aa raha hai. Kapray save karo.'],
      'deadline.ok': ['{start} tak line pe daalo, {finish} tak dry. Easy W.', 'Plan: {start} tak daalo → {finish} tak ready. Slay.'],
      'deadline.impossible': ['Dhoop se ye nahi hoga 😬 fan + istri combo try karo.', 'Timeline is not timelining. Andar sukhao ya doosra fit pehno.'],
      'feedback.wet': ['Our bad 🙇 andaza miss hua, next time better.', "Okay that's on us. Agli baar accurate, promise."],
      'pakoray.high': ['Pakora weather unlocked 🔓', 'Aaj chai + pakoray = core memory.'],
      'pakoray.low': ['Pakoray? Not today, bestie.', 'Pakora index low. Aaj dhoop ka din hai.'],
      dhoop: ['{time} baje dhoop sesh — vitamin D farming ☀️', 'Sun is serving {time} baje. Chhat pe chill karo.'],
      'dhoop.none': ['Dhoop aaj offline hai. Blanket burrito mode.', 'No sun today. Hoodie era.'],
      'razaiNikalna.high': ['Razai se nikalna = boss level 🥶', 'Subah ki thand chose violence. Stay strong.'],
      'razaiNikalna.low': ['Subah chill hai, literally nahi. Uth jao.', 'Razai se nikalna easy mode today.'],
      'chai.high': ['Chai index maxed ☕ second cup is valid.', 'Aaj chai is a personality trait.'],
      'chai.low': ['Chai normal level. One cup, no drama.', 'Chai? Always. But aaj chill amount.'],
    },
  },
  en: {
    ammi: {
      'headline.high': [
        "Hang the washing now, or you'll be wearing it wet tonight!",
        'Lovely sun today — run every load you have, beta.',
        "Days like this don't come often. Grab the bucket, up to the roof!",
      ],
      'headline.mid': ['Hang the light clothes; save the heavy ones for tomorrow.', "Okay day, but don't trust the jeans. Kurtas first."],
      'headline.low': ["Only what you really need today. The rest tomorrow — listen to me.", 'Tough day, beta. Dry the uniform inside under the fan.'],
      'headline.none': ["Dry indoors today — can't you see the clouds?", "Don't wash today, or the house turns into a wet-clothes fair."],
      'headlineKal.high': ['Tomorrow is a great day — sort the clothes tonight!', 'Remember to run the machine tomorrow morning. Good sun ahead.'],
      'headlineKal.mid': ['Tomorrow is okay — get the light clothes ready.', 'A little sun tomorrow. Wash the kurtas, not the blanket.'],
      'headlineKal.low': ['Tomorrow is tough too. Only the essentials.', "Can't trust tomorrow, beta — iron the uniform today."],
      'headlineKal.none': ['Line stays empty tomorrow too. Plan to dry indoors.', 'No washing tomorrow. Get the fan and the stand ready.'],
      bringIn: ['Bring it in before {time} — the evening damp ruins everything!', "Everything inside by {time} — don't say nobody told you."],
      razaiDay: ['{day} is the day the razai goes in the sun. How many times must I say it!', 'Take the razai up too — {day}’s sun is for it.'],
      'khidki.open': ['Open the windows, let some fresh air in.', 'Open the window at {time}, the room will breathe.'],
      'khidki.short': ['Open the window only around {time}, a little while, then close it.', 'Just a crack, not all the way — the air isn’t clean. {time} is best.'],
      'khidki.closed': ['Keep the windows shut today. If you must, {time} for a bit.', 'Seen the smog outside? Windows shut. Just a couple of minutes at {time}.'],
      wind: ["It's windy — don't let the dupatta fly to the neighbours' roof. Use clips!", "Peg every piece today, or you'll be searching the street."],
      rain: ['Rain is coming — everything inside before {time}!', "Clouds are rumbling, beta. Don't leave clothes on the roof."],
      'deadline.ok': ['Wash and hang by {start} — dry by {finish}.', 'Just have it on the line by {start}, ready by {finish}.'],
      'deadline.impossible': ["The sun can't do it, beta — dry it inside under the fan or iron it.", "It won't dry that fast. Take out another outfit, or plan to iron."],
      'feedback.wet': ['Oh, still wet? A little more patience — I’ll guess better next time.', 'Sorry beta, the next estimate will be right.'],
      'pakoray.high': ['Pakoras today, get the besan out!', 'What’s the point of this weather without chai and pakoras?'],
      'pakoray.low': ['No pakoras today, use the sunshine.', 'Pakoras another day — today the laundry matters.'],
      dhoop: ['Sit on the roof at {time} and enjoy the sun. Phone down!', 'The sun is best at {time} — bring your chai upstairs.'],
      'dhoop.none': ['No sun to sit in today. Wrap a shawl and stay in.', "Don't wait for the sun today, I'll make hot chai."],
      'razaiNikalna.high': ["I know it's cold, but get up, beta — breakfast is getting cold.", "Leaving the razai is hard, but school time won't change."],
      'razaiNikalna.low': ['The morning is not that cold. No excuses today!', "Morning is fine — get up early, it's a sunny day."],
      'chai.high': ["Two cups of chai today, one for your father.", "In weather like this a home isn't a home without chai."],
      'chai.low': ['Chai happens every day; one cup is enough today.', 'Keep the chai light today, the afternoon will be warm.'],
    },
    anchor: {
      'headline.high': [
        'Viewers, the prospects for laundry today are exceptionally bright.',
        'According to the Met office, drying conditions today are excellent.',
        'Households are advised to complete their washing today.',
      ],
      'headline.mid': ['Viewers, conditions today suit lighter garments.', 'Conditions are balanced; heavier garments may wait.'],
      'headline.low': ['Drying conditions are weak today. Essential garments only.', 'Experts expect drying to be difficult today.'],
      'headline.none': ['Viewers, please refrain from spreading clothes on the roof today.', 'There is no prospect of laundry today. Thank you.'],
      'headlineKal.high': ["Tomorrow's forecast: laundry prospects exceptionally bright.", "Viewers, tomorrow's sunshine will be ideal for laundry."],
      'headlineKal.mid': ['Tomorrow will be balanced; light garments may be washed.', "Tomorrow's forecast: partial sun, limited laundry."],
      'headlineKal.low': ['Drying conditions will remain weak tomorrow.', 'Advice for tomorrow: essential garments only.'],
      'headlineKal.none': ['Households are advised against roof drying tomorrow as well.', 'Laundry prospects for tomorrow are negligible.'],
      bringIn: ['Garments should be brought in before {time}. Evening humidity is expected to rise.', 'Households are requested to bring the washing in by {time}.'],
      razaiDay: ['This week, {day} is the most suitable day to sun the quilt.', 'Viewers, {day} will offer the best sunshine for quilts.'],
      'khidki.open': ['Air quality is acceptable; windows may be opened.', '{time} is the suitable time for fresh air.'],
      'khidki.short': ['Air quality is moderate; open the window briefly around {time}.', 'It is advised to open the window only briefly at {time}.'],
      'khidki.closed': ['Air quality is poor. Keep windows closed; the relatively better time is {time}.', 'Smog conditions persist. If necessary, briefly at {time}.'],
      wind: ['Strong winds are likely. Secure dupattas and light garments.', 'Met update: strong gusts. Ensure the use of clothes pegs.'],
      rain: ['Rain is expected. Garments inside before {time}.', 'Rain is likely. Households should not leave clothes on the roof.'],
      'deadline.ok': ['Wash and spread by {start}; drying is likely by {finish}.', 'Advice: wash by {start}, ready by {finish}.'],
      'deadline.impossible': ['Regrettably, sun-drying by the set time is not possible. Make alternative arrangements.', 'Viewers, the garment cannot dry by then. Ironing is advised.'],
      'feedback.wet': ['We regret the inaccurate estimate. A better forecast will follow.', 'The bureau apologises. Your feedback has been recorded.'],
      'pakoray.high': ['The weather is highly suitable for pakoras.', 'Viewers, the prospect of pakoras this evening is bright.'],
      'pakoray.low': ['The likelihood of pakoras today is low.', 'The weather is unsuitable for pakoras.'],
      dhoop: ['The most suitable time for sitting in the sun is {time}.', 'Viewers, the sun will be pleasant during {time}.'],
      'dhoop.none': ['Prospects for sitting in the sun are limited today.', 'Met update: no suitable sunshine window today.'],
      'razaiNikalna.high': ['Due to the morning cold, leaving the quilt will be difficult.', 'Viewers, the morning chill is unusual. Courage is advised.'],
      'razaiNikalna.low': ['Morning temperatures are tolerable.', 'There is no obstacle to leaving the quilt on time today.'],
      'chai.high': ['A notable rise in demand for chai is expected today.', 'The weather is highly favourable for chai.'],
      'chai.low': ['Demand for chai will remain normal.', 'Chai conditions are normal today.'],
    },
    genz: {
      'headline.high': ["Bestie, today's drying arc is lowkey iconic ☀️", 'The sun has main character energy. Hang it all fr.', "Today's sun? 10/10, no notes."],
      'headline.mid': ["Mid day, but the kurtas will still slay.", 'Vibes are okay — light clothes only, let the jeans rest.'],
      'headline.low': ["Ngl today's a bit sus 👀 essentials only.", 'Drying scene is weak. Uniform goes inside under the fan.'],
      'headline.none': ['Fog said: not today 💀', 'Line stays empty — the weather ghosted us 👻', 'Nope. Indoor drying era.'],
      'headlineKal.high': ["Tomorrow's forecast? Absolute banger ☀️ get the machine ready.", "Tomorrow's sun is gonna eat. Sort the clothes now."],
      'headlineKal.mid': ['Tomorrow: mid vibes. Light laundry, chill.', 'Tomorrow is okay — kurta day, not jeans day.'],
      'headlineKal.low': ['Tomorrow is sus too 👀 essentials only.', "Tomorrow's weather is giving 'maybe'. Plan B ready."],
      'headlineKal.none': ["Tomorrow is a no. The weather left us on seen 💀", 'Tomorrow = indoor drying era, part 2.'],
      bringIn: ['Clothes inside before {time} or the evening damp ruins it.', 'Reminder: laundry rescue mission by {time} 🫡'],
      razaiDay: ['{day} = razai spa day ☀️', 'Give the razai some sun on {day}, it deserves it.'],
      'khidki.open': ['Air quality is actually decent, open the window.', 'Open the window at {time}, fresh air era.'],
      'khidki.short': ['Window open around {time} — quick fresh-air sesh.', 'Air is mid — short break at {time}, then close it.'],
      'khidki.closed': ['Smog is in its villain era. Windows shut; best shot {time}.', 'Outside air? Hard pass. If you must, {time}, briefly.'],
      wind: ['Wind so strong the dupatta might move next door 💨 use clips.', 'Wind is wilding — give every piece peg security.'],
      rain: ['Rain incoming 🌧️ everything inside before {time}, no cap.', 'Rain plot twist incoming. Save the laundry.'],
      'deadline.ok': ['On the line by {start}, dry by {finish}. Easy W.', 'Plan: hang by {start} → ready by {finish}. Slay.'],
      'deadline.impossible': ["The sun won't make it 😬 try the fan + iron combo.", 'The timeline is not timelining. Dry inside or pick another fit.'],
      'feedback.wet': ['Our bad 🙇 we missed it, next time better.', "Okay that's on us. More accurate next time, promise."],
      'pakoray.high': ['Pakora weather unlocked 🔓', 'Chai + pakoras today = core memory.'],
      'pakoray.low': ['Pakoras? Not today, bestie.', "Pakora index low. It's a sunshine day."],
      dhoop: ['Sun sesh at {time} — vitamin D farming ☀️', 'The sun is serving at {time}. Chill on the roof.'],
      'dhoop.none': ['The sun is offline today. Blanket burrito mode.', 'No sun today. Hoodie era.'],
      'razaiNikalna.high': ['Leaving the razai = boss level 🥶', 'The morning cold chose violence. Stay strong.'],
      'razaiNikalna.low': ['Morning is chill, not literally. Get up.', 'Leaving the razai is easy mode today.'],
      'chai.high': ['Chai index maxed ☕ second cup is valid.', 'Today chai is a personality trait.'],
      'chai.low': ['Chai at normal levels. One cup, no drama.', 'Chai? Always. But a chill amount today.'],
    },
  },
}

/** Small stable string hash (FNV-1a, 32-bit). */
export function hashString(s) {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/** Which variant to show: changes daily, stable within a day. */
export function variantIndex(count, dateISO, key, persona) {
  if (count <= 1) return 0
  return hashString(`${dateISO}|${key}|${persona}`) % count
}

function fill(str, vars = {}) {
  return str.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m))
}

/**
 * The persona's line for `key` on `dateISO`, with {placeholders} filled.
 * Falls back: unknown persona → Ammi; missing English → Roman Urdu.
 */
export function personaLine(key, { persona = DEFAULT_PERSONA, lang = 'ur', date = '1970-01-01', vars } = {}) {
  const p = PERSONA_IDS.includes(persona) ? persona : DEFAULT_PERSONA
  const list = MESSAGES[lang]?.[p]?.[key] ?? MESSAGES.ur[p]?.[key] ?? MESSAGES.ur[DEFAULT_PERSONA][key]
  if (!list?.length) return key
  return fill(list[variantIndex(list.length, date, key, p)], vars)
}
