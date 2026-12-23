import { define, opt } from '../../utils/command.js';

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const random = (max) => 1 + Math.floor(Math.random() * max);

const ball = define('8ball', 'الكرة السحرية', 'Ask the magic ball', {
  options: (b) => opt.text(b, 'question', 'سؤالك | Question', true, 200),
  run: ({ reply, l }) => reply(`🎱 ${pick(l(
    ['أكيد نعم', 'على الأغلب', 'ربما', 'اسأل لاحقًا', 'لا أظن', 'أكيد لا'],
    ['Definitely', 'Probably', 'Maybe', 'Ask again later', 'I doubt it', 'No way']))}`),
});

const coin = define('coinflip', 'رمي عملة', 'Flip a coin', {
  run: ({ reply, l }) => reply(`🪙 ${pick(l(['وجه', 'كتابة'], ['Heads', 'Tails']))}`),
});

const roll = define('roll', 'رمي نرد', 'Roll a die', {
  options: (b) => opt.int(b, 'sides', 'عدد الأوجه | Sides', 2, 1000),
  run: ({ interaction, reply }) => reply(`🎲 ${random(interaction.options.getInteger('sides') ?? 6)}`),
});

const rps = define('rps', 'حجرة ورقة مقص', 'Rock paper scissors', {
  options: (b) => b.addIntegerOption((o) => o.setName('choice').setDescription('اختيارك | Your choice').setRequired(true)
    .addChoices({ name: '🪨 حجرة | Rock', value: 0 }, { name: '📄 ورقة | Paper', value: 1 }, { name: '✂️ مقص | Scissors', value: 2 })),
  run({ interaction, reply, l }) {
    const mine = interaction.options.getInteger('choice', true);
    const bot = random(3) - 1;
    const icons = ['🪨', '📄', '✂️'];
    const result = [l('تعادل', 'Draw'), l('فزت 🎉', 'You win 🎉'), l('خسرت', 'You lose')][(mine - bot + 3) % 3];
    return reply(`${icons[mine]} vs ${icons[bot]} — ${result}`);
  },
});

const joke = define('joke', 'نكتة', 'Tell a joke', {
  run: ({ reply, l }) => reply(`😂 ${pick(l(
    ['مبرمج دخل محلًا، قالوا له: اشترِ خبزًا، وإن وجدت بيضًا هات عشرة. رجع بعشرة أرغفة.',
      'سألوا الكمبيوتر: لماذا أنت بارد؟ قال: تركوا النوافذ مفتوحة.',
      'قال المبرمج لصديقه: نمت مرتاحًا. لم يكن في الحلم أي خطأ.'],
    ['I would tell you a UDP joke, but you might not get it.',
      'Why was the computer cold? It left its Windows open.',
      'There are 10 kinds of people: those who read binary and those who do not.']))}`),
});

const action = (name, ar, en, emoji, textAr, textEn) => define(name, ar, en, {
  options: (b) => opt.user(b),
  run: ({ interaction, reply, l }) => reply(
    `${emoji} <@${interaction.user.id}> ${l(textAr, textEn)} <@${interaction.options.getUser('user', true).id}>`),
});

const ship = define('ship', 'نسبة التوافق', 'Compatibility meter', {
  options: (b) => { opt.user(b, 'first'); opt.user(b, 'second'); },
  run({ interaction, reply }) {
    const ids = ['first', 'second'].map((n) => interaction.options.getUser(n, true).id).sort();
    const score = Number((BigInt(ids[0]) + BigInt(ids[1])) % 101n); // same pair, same score
    return reply(`💘 <@${ids[0]}> × <@${ids[1]}>: **${score}%**`);
  },
});

export default [ball, coin, roll, rps, joke,
  action('hug', 'حضن', 'Hug someone', '🤗', 'حضن', 'hugged'),
  action('slap', 'كف مزاح', 'Playful slap', '👋', 'أعطى كف مزاح لـ', 'playfully slapped'),
  ship];
